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
  selectedCell: { row: number; col: number } | null;
  languageMode: LanguageMode;
  gridSize: GridSize;
  isComplete: boolean;
}

export interface DictionaryEntry {
  word: string;
  answer: string;
  clue: string;
}
