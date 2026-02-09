# Crossword Kimi - NYT-Style Crossword Game

## Project Overview
An interactive crossword puzzle game with English-Arabic word translations, supporting multiple grid sizes and game modes.

## Technology Stack
- **Framework**: React 18+ with TypeScript
- **Build Tool**: Vite (for fast development)
- **Styling**: CSS Modules or styled-components
- **State Management**: React Context + useReducer
- **Storage**: localStorage for save/load functionality

## Core Features
1. Selectable grid sizes: 7x7, 9x9, 11x11, 13x13
2. Language modes: EN→AR and AR→EN
3. Clue display with cross/down sections (two columns if needed)
4. Inverted word support (e.g., "school(inverted)")
5. Game controls: Solve All, Reveal Word, Check, Clear
6. Save/load puzzle progress

## Project Structure

```
crossword-kimi/
├── src/
│   ├── components/
│   │   ├── CrosswordGrid/
│   │   │   ├── CrosswordGrid.tsx
│   │   │   ├── GridCell.tsx
│   │   │   └── GridCell.module.css
│   │   ├── CluesContainer/
│   │   │   ├── CluesContainer.tsx
│   │   │   ├── ClueItem.tsx
│   │   │   └── CluesContainer.module.css
│   │   ├── GameControls/
│   │   │   ├── GameControls.tsx
│   │   │   └── GameControls.module.css
│   │   ├── Header/
│   │   │   ├── Header.tsx
│   │   │   └── Header.module.css
│   │   └── Settings/
│   │       ├── Settings.tsx
│   │       └── Settings.module.css
│   ├── hooks/
│   │   ├── useCrossword.ts
│   │   ├── useGameControls.ts
│   │   └── useLocalStorage.ts
│   ├── utils/
│   │   ├── dictionary.ts
│   │   ├── crosswordGenerator.ts
│   │   └── helpers.ts
│   ├── types/
│   │   └── index.ts
│   ├── context/
│   │   └── GameContext.tsx
│   ├── data/
│   │   └── dict_common_3000.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── public/
│   └── vite-env.d.ts
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Data Types

```typescript
// types/index.ts

export type LanguageMode = 'EN_TO_AR' | 'AR_TO_EN';

export type GridSize = 7 | 9 | 11 | 13;

export interface Word {
  id: string;
  word: string;
  answer: string;
  clue: string;
  startRow: number;
  startCol: number;
  direction: 'across' | 'down';
  length: number;
  isInverted?: boolean;
}

export interface Cell {
  row: number;
  col: number;
  letter: string;
  isBlack: boolean;
  number?: number;
  wordIdsAcross?: string[];
  wordIdsDown?: string[];
  revealed?: boolean;
  userEntry?: string;
}

export interface CrosswordPuzzle {
  id: string;
  gridSize: GridSize;
  words: Word[];
  cells: Cell[][];
  createdAt: number;
}

export interface GameState {
  puzzle: CrosswordPuzzle | null;
  userAnswers: Record<string, string>;
  revealedWords: Set<string>;
  selectedWordId: string | null;
  languageMode: LanguageMode;
  gridSize: GridSize;
  isComplete: boolean;
}
```

## Dictionary Utilities

```typescript
// utils/dictionary.ts

import { DICT_COMMON_3000 } from '../data/dict_common_3000';

export interface DictionaryEntry {
  word: string;
  answer: string;
  clue: string;
}

// Convert dict to array format for easier filtering
export const getAllWords = (): DictionaryEntry[] => {
  const entries: DictionaryEntry[] = [];
  for (const [word, meanings] of Object.entries(DICT_COMMON_3000)) {
    for (const meaning of meanings) {
      entries.push({
        word,
        answer: meaning.answer,
        clue: meaning.clue
      });
    }
  }
  return entries;
};

// Filter words by length for crossword generation
export const getWordsByLength = (length: number): DictionaryEntry[] => {
  return getAllWords().filter(entry => entry.answer.length === length);
};

// Get random words for crossword generation
export const getRandomWords = (count: number, minLength: number, maxLength: number): DictionaryEntry[] => {
  const filtered = getAllWords().filter(
    entry => entry.answer.length >= minLength && entry.answer.length <= maxLength
  );
  
  // Shuffle and take needed count
  const shuffled = filtered.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
};
```

## Crossword Generation Algorithm

```typescript
// utils/crosswordGenerator.ts

import { Word, Cell, CrosswordPuzzle, GridSize } from '../types';
import { getRandomWords, DictionaryEntry } from './dictionary';

interface Placement {
  word: Word;
  row: number;
  col: number;
}

export class CrosswordGenerator {
  private gridSize: GridSize;
  private grid: Cell[][];
  private placedWords: Word[];
  private attempts: number;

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
    const maxAttempts = 100;
    
    while (this.attempts < maxAttempts) {
      this.grid = this.createEmptyGrid();
      this.placedWords = [];
      
      // Get words suitable for grid size
      const avgWordLength = Math.floor(this.gridSize * 0.8);
      const words = this.selectWordsForPuzzle();
      
      // Try to place all words
      const success = this.placeAllWords(words);
      
      if (success && this.placedWords.length >= Math.floor(this.gridSize * 0.5)) {
        // Add cell numbers
        this.assignCellNumbers();
        
        return {
          id: Date.now().toString(),
          gridSize: this.gridSize,
          words: this.placedWords,
          cells: this.grid,
          createdAt: Date.now()
        };
      }
      
      this.attempts++;
    }
    
    throw new Error('Failed to generate crossword');
  }

  private selectWordsForPuzzle(): DictionaryEntry[] {
    const targetCount = Math.floor((this.gridSize * this.gridSize) / 6);
    return getRandomWords(targetCount, 3, this.gridSize - 1);
  }

  private placeAllWords(words: DictionaryEntry[]): boolean {
    // Sort by length (longest first) for better placement
    const sortedWords = [...words].sort((a, b) => b.answer.length - a.answer.length);
    
    for (const entry of sortedWords) {
      const placed = this.placeWord(entry, 'across') || this.placeWord(entry, 'down');
      if (!placed) continue;
    }
    
    return this.placedWords.length > 0;
  }

  private placeWord(entry: DictionaryEntry, direction: 'across' | 'down'): boolean {
    const placements = this.findValidPlacements(entry, direction);
    
    if (placements.length === 0) return false;
    
    // Randomly select a placement
    const placement = placements[Math.floor(Math.random() * placements.length)];
    
    // Place the word
    this.placeWordAt(entry, placement, direction);
    return true;
  }

  private findValidPlacements(entry: DictionaryEntry, direction: 'across' | 'down'): Placement[] {
    const placements: Placement[] = [];
    
    for (let row = 0; row < this.gridSize; row++) {
      for (let col = 0; col < this.gridSize; col++) {
        if (this.canPlaceWord(entry.answer, row, col, direction)) {
          placements.push({ word: {
            id: `${entry.word}-${direction}`,
            word: entry.word,
            answer: entry.answer,
            clue: entry.clue,
            startRow: row,
            startCol: col,
            direction,
            length: entry.answer.length
          }, row, col });
        }
      }
    }
    
    return placements;
  }

  private canPlaceWord(word: string, row: number, col: number, direction: 'across' | 'down'): boolean {
    // Check bounds
    if (direction === 'across') {
      if (col + word.length > this.gridSize) return false;
    } else {
      if (row + word.length > this.gridSize) return false;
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
    
    return true;
  }

  private placeWordAt(entry: DictionaryEntry, placement: Placement, direction: 'across' | 'down') {
    const word = entry.answer;
    const { row, col } = placement;
    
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
    const numberMap: Record<string, number> = {};
    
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
            
            // Update word references
            if (hasAcross && cell.wordIdsAcross) {
              cell.wordIdsAcross.forEach(id => {
                numberMap[id] = currentNumber;
              });
            }
            if (hasDown && cell.wordIdsDown) {
              cell.wordIdsDown.forEach(id => {
                numberMap[id] = currentNumber;
              });
            }
            
            currentNumber++;
          }
        }
      }
    }
    
    // Update words with their starting numbers
    this.placedWords.forEach(word => {
      const cell = this.grid[word.startRow][word.startCol];
      if (cell.number) {
        // Word number is already assigned
      }
    });
  }
}

export const generateCrossword = (gridSize: GridSize): CrosswordPuzzle => {
  const generator = new CrosswordGenerator(gridSize);
  return generator.generate();
};
```

## Component Architecture

### CrosswordGrid Component
- Renders the grid using CSS Grid
- Each cell shows: number (if applicable), input field for user entry
- Highlights selected word and intersecting cells
- Handles keyboard navigation (arrow keys)
- Supports Arabic RTL display

### CluesContainer Component
- Two-column layout for ACROSS and DOWN clues
- Each clue shows: number + clue text
- Highlights active clue based on grid selection
- Supports inverted clue notation (e.g., "school(inverted)")

### GameControls Component
- **Solve All**: Fills all cells with correct answers
- **Reveal Word**: Shows answer for selected word
- **Check**: Validates user entries and highlights errors
- **Clear**: Resets the grid

### Settings Component
- Grid size selector (7x7, 9x9, 11x11, 13x13)
- Language mode toggle (EN→AR / AR→EN)

## Game Logic

```typescript
// hooks/useCrossword.ts

import { useState, useCallback } from 'react';
import { GameState, CrosswordPuzzle, LanguageMode, GridSize } from '../types';
import { generateCrossword } from '../utils/crosswordGenerator';
import { useLocalStorage } from './useLocalStorage';

export const useCrossword = () => {
  const [gameState, setGameState] = useState<GameState>({
    puzzle: null,
    userAnswers: {},
    revealedWords: new Set(),
    selectedWordId: null,
    languageMode: 'EN_TO_AR',
    gridSize: 9,
    isComplete: false
  });
  
  const [savedGames, setSavedGames] = useLocalStorage<GameState[]>('crossword-saves', []);
  
  const newGame = useCallback((gridSize: GridSize, languageMode: LanguageMode) => {
    const puzzle = generateCrossword(gridSize);
    
    setGameState({
      puzzle,
      userAnswers: {},
      revealedWords: new Set(),
      selectedWordId: null,
      languageMode,
      gridSize,
      isComplete: false
    });
  }, []);
  
  const selectWord = useCallback((wordId: string | null) => {
    setGameState(prev => ({ ...prev, selectedWordId: wordId }));
  }, []);
  
  const setUserAnswer = useCallback((wordId: string, answer: string) => {
    setGameState(prev => ({
      ...prev,
      userAnswers: { ...prev.userAnswers, [wordId]: answer }
    }));
  }, []);
  
  const revealWord = useCallback((wordId: string) => {
    setGameState(prev => ({
      ...prev,
      revealedWords: new Set([...prev.revealedWords, wordId]),
      userAnswers: {
        ...prev.userAnswers,
        [wordId]: prev.puzzle?.words.find(w => w.id === wordId)?.answer || ''
      }
    }));
  }, []);
  
  const solveAll = useCallback(() => {
    if (!gameState.puzzle) return;
    
    const allAnswers: Record<string, string> = {};
    gameState.puzzle.words.forEach(word => {
      allAnswers[word.id] = word.answer;
    });
    
    setGameState(prev => ({
      ...prev,
      userAnswers: allAnswers,
      revealedWords: new Set(prev.puzzle?.words.map(w => w.id) || []),
      isComplete: true
    }));
  }, [gameState.puzzle]);
  
  const checkAnswers = useCallback(() => {
    if (!gameState.puzzle) return false;
    
    let correct = true;
    const errors: string[] = [];
    
    gameState.puzzle.words.forEach(word => {
      const userAnswer = gameState.userAnswers[word.id];
      if (userAnswer && userAnswer !== word.answer) {
        correct = false;
        errors.push(word.id);
      }
    });
    
    return { correct, errors };
  }, [gameState.puzzle, gameState.userAnswers]);
  
  const clearGrid = useCallback(() => {
    setGameState(prev => ({
      ...prev,
      userAnswers: {},
      revealedWords: new Set()
    }));
  }, []);
  
  const saveGame = useCallback(() => {
    setSavedGames(prev => [gameState, ...prev.filter(g => g.puzzle?.id !== gameState.puzzle?.id)]);
  }, [gameState, setSavedGames]);
  
  const loadGame = useCallback((gameToLoad: GameState) => {
    setGameState(gameToLoad);
  }, []);
  
  return {
    gameState,
    newGame,
    selectWord,
    setUserAnswer,
    revealWord,
    solveAll,
    checkAnswers,
    clearGrid,
    saveGame,
    loadGame
  };
};
```

## Styling Guidelines

### Color Scheme
- Primary: #2563eb (blue)
- Secondary: #64748b (slate)
- Success: #22c55e (green)
- Error: #ef4444 (red)
- Warning: #f59e0b (amber)
- Grid background: #ffffff
- Cell background: #f8fafc
- Black cell: #1e293b

### Typography
- English text: Inter or system-ui
- Arabic text: Cairo or Noto Sans Arabic
- Font sizes scaled for readability

### Responsive Design
- Mobile: Single column layout
- Tablet: Side-by-side with reduced spacing
- Desktop: Full layout with sidebar

## GitHub Repository Setup

```bash
# Initialize git repository
git init

# Create .gitignore
node_modules/
dist/
.env
*.local

# Add remote
git remote add origin git@github.com:harbiad/crossword-kimi.git

# Initial commit
git add .
git commit -m "Initial commit: NYT-style crossword game setup"

# Push to GitHub
git push -u origin main
```

## Implementation Priority

1. **Phase 1 - Core**: Dictionary utilities, crossword generator, basic grid rendering
2. **Phase 2 - Interaction**: Cell selection, keyboard input, clue highlighting
3. **Phase 3 - Features**: Game controls, save/load, settings
4. **Phase 4 - Polish**: Styling, RTL support, inverted words, responsive design

## Testing Plan

- Unit tests for dictionary utilities
- Unit tests for crossword generation algorithm
- Integration tests for game state management
- Manual testing for RTL support and Arabic text display
- Cross-browser testing (Chrome, Firefox, Safari, Edge)
- Mobile device testing

## Future Enhancements

- Puzzle sharing via URL
- Daily puzzles with difficulty levels
- Achievement system
- Hint system with letter reveals
- Multiple dictionary support
- Puzzle timer and statistics
