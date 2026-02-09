// utils/crosswordGenerator.ts

import { Word, Cell, CrosswordPuzzle, GridSize, DictionaryEntry } from '../types';
import { getWordsForGridSize } from './dictionary';

interface Placement {
  word: Word;
  row: number;
  col: number;
  direction: 'across' | 'down';
}

export class CrosswordGenerator {
  private gridSize: number;
  private grid: Cell[][];
  private placedWords: Word[];
  private attempts: number;
  private readonly MAX_ATTEMPTS = 50;
  private readonly MIN_WORD_COUNT_MULTIPLIER = 0.3;

  constructor(gridSize: GridSize) {
    this.gridSize = gridSize;
    this.grid = this.createEmptyGrid();
    this.placedWords = [];
    this.attempts = 0;
  }

  private createEmptyGrid(): Cell[][] {
    return Array(this.gridSize).fill(null).map((_, row) =>
      Array(this.gridSize).fill(null).map((_, col) => ({
        row,
        col,
        letter: '',
        isBlack: true,
        number: undefined,
        wordIdsAcross: [],
        wordIdsDown: []
      }))
    );
  }

  generate(): CrosswordPuzzle {
    while (this.attempts < this.MAX_ATTEMPTS) {
      this.grid = this.createEmptyGrid();
      this.placedWords = [];
      
      // Get words suitable for grid size
      const words = getWordsForGridSize(this.gridSize);
      
      // Sort by length (longest first) for better placement
      const sortedWords = [...words].sort((a, b) => b.answer.length - a.answer.length);
      
      // Try to place all words using backtracking
      const success = this.placeAllWords(sortedWords, 0);
      
      const minWordCount = Math.floor(this.gridSize * this.gridSize * this.MIN_WORD_COUNT_MULTIPLIER);
      
      if (success && this.placedWords.length >= minWordCount) {
        // Add cell numbers
        this.assignCellNumbers();
        
        return {
          id: `${Date.now()}-${this.gridSize}x${this.gridSize}`,
          gridSize: this.gridSize as GridSize,
          words: this.placedWords,
          cells: this.grid,
          createdAt: Date.now()
        };
      }
      
      this.attempts++;
    }
    
    throw new Error(`Failed to generate crossword after ${this.MAX_ATTEMPTS} attempts`);
  }

  private placeAllWords(words: DictionaryEntry[], index: number): boolean {
    if (index >= words.length) {
      return true;
    }

    const entry = words[index];
    
    // Try to place the word
    const placements = this.findValidPlacements(entry);
    
    if (placements.length === 0) {
      // Skip this word and try the next one
      return this.placeAllWords(words, index + 1);
    }
    
    // Shuffle placements for randomness
    const shuffledPlacements = placements.sort(() => Math.random() - 0.5);
    
    for (const placement of shuffledPlacements) {
      // Save current grid state
      const savedGrid = this.grid.map(row => row.map(cell => ({ ...cell })));
      const savedPlacedWords = [...this.placedWords];
      
      // Place the word
      this.placeWordAt(entry, placement.row, placement.col, placement.direction);
      
      // Recursively try to place remaining words
      if (this.placeAllWords(words, index + 1)) {
        return true;
      }
      
      // Backtrack: restore grid state
      this.grid = savedGrid;
      this.placedWords = savedPlacedWords;
    }
    
    // Skip this word and try the next one
    return this.placeAllWords(words, index + 1);
  }

  private findValidPlacements(entry: DictionaryEntry): Placement[] {
    const placements: Placement[] = [];
    
    // If this is the first word, place it in the center
    if (this.placedWords.length === 0) {
      const startRow = Math.floor(this.gridSize / 2);
      const startCol = Math.floor((this.gridSize - entry.answer.length) / 2);
      
      // Try horizontal placement
      if (startCol >= 0 && startCol + entry.answer.length <= this.gridSize) {
        if (this.canPlaceWord(entry.answer, startRow, startCol, 'across')) {
          placements.push({
            word: {
              id: `${entry.word}-across`,
              word: entry.word,
              answer: entry.answer,
              clue: entry.clue,
              startRow,
              startCol,
              direction: 'across',
              length: entry.answer.length
            },
            row: startRow,
            col: startCol,
            direction: 'across'
          });
        }
      }
      
      // Try vertical placement
      if (startRow >= 0 && startRow + entry.answer.length <= this.gridSize) {
        if (this.canPlaceWord(entry.answer, startRow, startCol, 'down')) {
          placements.push({
            word: {
              id: `${entry.word}-down`,
              word: entry.word,
              answer: entry.answer,
              clue: entry.clue,
              startRow,
              startCol,
              direction: 'down',
              length: entry.answer.length
            },
            row: startRow,
            col: startCol,
            direction: 'down'
          });
        }
      }
      
      return placements;
    }
    
    // Find placements that intersect with existing words
    for (let row = 0; row < this.gridSize; row++) {
      for (let col = 0; col < this.gridSize; col++) {
        const cell = this.grid[row][col];
        
        // Check if this cell contains a letter from an existing word
        if (!cell.isBlack && cell.letter) {
          // Find the letter position in the new word
          const letterIndex = entry.answer.indexOf(cell.letter);
          
          if (letterIndex !== -1) {
            // Try placing the word horizontally crossing at this cell
            const wordStartCol = col - letterIndex;
            if (this.canPlaceWord(entry.answer, row, wordStartCol, 'across')) {
              placements.push({
                word: {
                  id: `${entry.word}-across`,
                  word: entry.word,
                  answer: entry.answer,
                  clue: entry.clue,
                  startRow: row,
                  startCol: wordStartCol,
                  direction: 'across',
                  length: entry.answer.length
                },
                row,
                col,
                direction: 'across'
              });
            }
            
            // Try placing the word vertically crossing at this cell
            const wordStartRow = row - letterIndex;
            if (this.canPlaceWord(entry.answer, wordStartRow, col, 'down')) {
              placements.push({
                word: {
                  id: `${entry.word}-down`,
                  word: entry.word,
                  answer: entry.answer,
                  clue: entry.clue,
                  startRow: wordStartRow,
                  startCol: col,
                  direction: 'down',
                  length: entry.answer.length
                },
                row,
                col,
                direction: 'down'
              });
            }
          }
        }
      }
    }
    
    return placements;
  }

  private canPlaceWord(word: string, row: number, col: number, direction: 'across' | 'down'): boolean {
    // Check bounds
    if (direction === 'across') {
      if (col < 0 || col + word.length > this.gridSize) return false;
      if (row < 0 || row >= this.gridSize) return false;
    } else {
      if (row < 0 || row + word.length > this.gridSize) return false;
      if (col < 0 || col >= this.gridSize) return false;
    }
    
    // Check for conflicts
    for (let i = 0; i < word.length; i++) {
      const r = direction === 'across' ? row : row + i;
      const c = direction === 'across' ? col + i : col;
      const cell = this.grid[r][c];
      
      // Check if cell is black
      if (cell.isBlack && word[i] !== cell.letter) return false;
      
      // Check for letter conflicts
      if (!cell.isBlack && word[i] !== cell.letter) return false;
    }
    
    // Check for adjacent letters (prevent forming invalid words)
    for (let i = 0; i < word.length; i++) {
      const r = direction === 'across' ? row : row + i;
      const c = direction === 'across' ? col + i : col;
      const cell = this.grid[r][c];
      
      // Check left neighbor (for across)
      if (direction === 'across' && col > 0) {
        const leftCell = this.grid[r][c - 1];
        if (!leftCell.isBlack && leftCell.letter && !cell.wordIdsAcross?.includes(this.grid[r][c]?.wordIdsAcross?.[0] || '')) {
          // There's a letter to the left, this would create an invalid word
          return false;
        }
      }
      
      // Check right neighbor (for across)
      if (direction === 'across' && c < this.gridSize - 1) {
        const rightCell = this.grid[r][c + 1];
        if (!rightCell.isBlack && rightCell.letter) {
          // There's a letter to the right, this would create an invalid word
          return false;
        }
      }
      
      // Check top neighbor (for down)
      if (direction === 'down' && row > 0) {
        const topCell = this.grid[r - 1][c];
        if (!topCell.isBlack && topCell.letter) {
          // There's a letter above, this would create an invalid word
          return false;
        }
      }
      
      // Check bottom neighbor (for down)
      if (direction === 'down' && r < this.gridSize - 1) {
        const bottomCell = this.grid[r + 1][c];
        if (!bottomCell.isBlack && bottomCell.letter) {
          // There's a letter below, this would create an invalid word
          return false;
        }
      }
    }
    
    return true;
  }

  private placeWordAt(entry: DictionaryEntry, row: number, col: number, direction: 'across' | 'down') {
    const word = entry.answer;
    
    for (let i = 0; i < word.length; i++) {
      const r = direction === 'across' ? row : row + i;
      const c = direction === 'across' ? col + i : col;
      
      const cell = this.grid[r][c];
      
      // Update cell
      cell.isBlack = false;
      cell.letter = word[i];
      
      // Add word IDs
      if (direction === 'across') {
        cell.wordIdsAcross = cell.wordIdsAcross || [];
        cell.wordIdsAcross.push(`${entry.word}-across`);
      } else {
        cell.wordIdsDown = cell.wordIdsDown || [];
        cell.wordIdsDown.push(`${entry.word}-down`);
      }
    }
    
    // Add word to placed words
    const newWord: Word = {
      id: `${entry.word}-${direction}`,
      word: entry.word,
      answer: entry.answer,
      clue: entry.clue,
      startRow: row,
      startCol: col,
      direction,
      length: word.length
    };
    
    this.placedWords.push(newWord);
  }

  private assignCellNumbers() {
    let currentNumber = 1;
    
    for (let row = 0; row < this.gridSize; row++) {
      for (let col = 0; col < this.gridSize; col++) {
        const cell = this.grid[row][col];
        
        // Check if this cell should have a number
        if (!cell.isBlack) {
          const hasAcross = cell.wordIdsAcross && cell.wordIdsAcross.length > 0 && 
                           (row === 0 || this.grid[row - 1][col].isBlack);
          const hasDown = cell.wordIdsDown && cell.wordIdsDown.length > 0 && 
                          (col === 0 || this.grid[row][col - 1].isBlack);
          
          if (hasAcross || hasDown) {
            cell.number = currentNumber;
            currentNumber++;
          }
        }
      }
    }
  }
}

export const generateCrossword = (gridSize: GridSize): CrosswordPuzzle => {
  const generator = new CrosswordGenerator(gridSize);
  return generator.generate();
};
