// hooks/useCrossword.ts

import { useState, useCallback, useEffect } from 'react';
import { GameState, LanguageMode, GridSize } from "../types";
import { generateCrossword } from '../utils/crosswordGenerator';
import { useLocalStorage } from './useLocalStorage';

export const useCrossword = () => {
  const [gameState, setGameState] = useState<GameState>({
    puzzle: null,
    userAnswers: {},
    revealedWords: new Set(),
    selectedWordId: null,
    selectedCell: null,
    languageMode: 'EN_TO_AR',
    gridSize: 9,
    isComplete: false
  });
  
  const [savedGames, setSavedGames] = useLocalStorage<GameState[]>('crossword-saves', []);
  
  const newGame = useCallback((gridSize: GridSize, languageMode: LanguageMode) => {
    try {
      const puzzle = generateCrossword(gridSize);
      
      setGameState({
        puzzle,
        userAnswers: {},
        revealedWords: new Set(),
        selectedWordId: null,
        selectedCell: null,
        languageMode,
        gridSize,
        isComplete: false
      });
    } catch (error) {
      console.error('Failed to generate crossword:', error);
    }
  }, []);
  
  const selectWord = useCallback((wordId: string | null) => {
    setGameState(prev => ({ ...prev, selectedWordId: wordId }));
  }, []);
  
  const selectCell = useCallback((row: number, col: number) => {
    setGameState(prev => {
      if (!prev.puzzle) return prev;

      // Find which word to select based on cell
      if (prev.selectedWordId) {
        const currentWord = prev.puzzle.words.find(
          (w) => w.id === prev.selectedWordId,
        );
        if (currentWord) {
          // Toggle direction if same cell
          const newDirection =
            currentWord.direction === "across" ? "down" : "across";
          const newWord = prev.puzzle.words.find(
            (w) =>
              w.direction === newDirection &&
              w.startRow <= row &&
              w.startRow + w.length > row &&
              w.startCol <= col &&
              w.startCol + w.length > col,
          );
          if (newWord) {
            return {
              ...prev,
              selectedWordId: newWord.id,
              selectedCell: { row, col },
            };
          }
        }
      }

      // Find intersecting word
      const acrossWord = prev.puzzle.words.find(
        (w) =>
          w.direction === "across" &&
          w.startRow <= row &&
          w.startRow + w.length > row &&
          w.startCol <= col &&
          w.startCol + w.length > col,
      );

      const downWord = prev.puzzle.words.find(
        (w) =>
          w.direction === "down" &&
          w.startRow <= row &&
          w.startRow + w.length > row &&
          w.startCol <= col &&
          w.startCol + w.length > col,
      );

      // Prefer the word that's already selected, otherwise prefer across
      if (prev.selectedWordId === acrossWord?.id) {
        return { ...prev, selectedCell: { row, col } };
      }
      if (prev.selectedWordId === downWord?.id) {
        return { ...prev, selectedCell: { row, col } };
      }

      return {
        ...prev,
        selectedWordId: acrossWord?.id || downWord?.id || null,
        selectedCell: { row, col },
      };
    });
  }, []);
  
  const setUserAnswer = useCallback((wordId: string, answer: string) => {
    setGameState(prev => ({
      ...prev,
      userAnswers: { ...prev.userAnswers, [wordId]: answer }
    }));
  }, []);
  
  const setCellLetter = useCallback((row: number, col: number, letter: string) => {
    setGameState(prev => {
      if (!prev.puzzle || !prev.selectedWordId) return prev;
      
      const word = prev.puzzle.words.find(w => w.id === prev.selectedWordId);
      if (!word) return prev;
      
      // Calculate letter position in word
      let letterIndex: number;
      if (word.direction === 'across') {
        letterIndex = col - word.startCol;
      } else {
        letterIndex = row - word.startRow;
      }
      
      if (letterIndex < 0 || letterIndex >= word.length) return prev;
      
      const newAnswers = { ...prev.userAnswers };
      const currentAnswer = newAnswers[prev.selectedWordId] || '';
      const newAnswer = currentAnswer.slice(0, letterIndex) + letter + currentAnswer.slice(letterIndex + 1);
      newAnswers[prev.selectedWordId] = newAnswer;
      
      return { ...prev, userAnswers: newAnswers };
    });
  }, []);
  
  const revealWord = useCallback((wordId: string) => {
    setGameState(prev => {
      if (!prev.puzzle) return prev;
      
      const word = prev.puzzle.words.find(w => w.id === wordId);
      if (!word) return prev;
      
      return {
        ...prev,
        revealedWords: new Set([...prev.revealedWords, wordId]),
        userAnswers: {
          ...prev.userAnswers,
          [wordId]: word.answer
        }
      };
    });
  }, []);
  
  const solveAll = useCallback(() => {
    setGameState((prev) => {
      if (!prev.puzzle) return prev;

      const allAnswers: Record<string, string> = {};
      prev.puzzle.words.forEach((word) => {
        allAnswers[word.id] = word.answer;
      });

      return {
        ...prev,
        userAnswers: allAnswers,
        revealedWords: new Set(prev.puzzle.words.map((w) => w.id)),
        isComplete: true,
      };
    });
  }, []);
  
  const checkAnswers = useCallback(() => {
    if (!gameState.puzzle) return { correct: false, errors: [] };
    
    const errors: string[] = [];
    
    gameState.puzzle.words.forEach(word => {
      const userAnswer = gameState.userAnswers[word.id];
      if (userAnswer && userAnswer !== word.answer) {
        errors.push(word.id);
      }
    });
    
    return { correct: errors.length === 0, errors };
  }, [gameState.puzzle, gameState.userAnswers]);
  
  const clearGrid = useCallback(() => {
    setGameState(prev => ({
      ...prev,
      userAnswers: {},
      revealedWords: new Set()
    }));
  }, []);
  
  const saveGame = useCallback(() => {
    if (!gameState.puzzle) return;
    setSavedGames(prev => {
      // Remove old version of this puzzle
      const filtered = prev.filter(g => g.puzzle?.id !== gameState.puzzle?.id);
      return [gameState, ...filtered];
    });
  }, [gameState, setSavedGames]);
  
  const loadGame = useCallback((gameToLoad: GameState) => {
    setGameState(gameToLoad);
  }, []);
  
  // Check for completion
  useEffect(() => {
    if (!gameState.puzzle) return;
    
    const allCorrect = gameState.puzzle.words.every(word => {
      const userAnswer = gameState.userAnswers[word.id];
      return userAnswer === word.answer;
    });
    
    if (allCorrect && !gameState.isComplete) {
      setGameState(prev => ({ ...prev, isComplete: true }));
    }
  }, [gameState.puzzle, gameState.userAnswers, gameState.isComplete]);
  
  return {
    gameState,
    newGame,
    selectWord,
    selectCell,
    setUserAnswer,
    setCellLetter,
    revealWord,
    solveAll,
    checkAnswers,
    clearGrid,
    saveGame,
    loadGame,
    savedGames
  };
};
