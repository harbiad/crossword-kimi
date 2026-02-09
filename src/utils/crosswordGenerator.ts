// Crossword generator with proper crossing logic

import { Word, Cell, CrosswordPuzzle, GridSize } from "../types";
import { DICT_COMMON_3000 } from "../data/dict_common_3000";

interface WordEntry {
  word: string;
  answer: string;
  clue: string;
}

export function generateSimpleCrossword(gridSize: GridSize): CrosswordPuzzle {
  // Collect Arabic words
  const allWords: WordEntry[] = [];
  const seenAnswers = new Set<string>();

  for (const [word, meanings] of Object.entries(DICT_COMMON_3000)) {
    if (allWords.length >= 3000) break;

    for (const meaning of meanings as { answer: string; clue: string }[]) {
      const arabicRegex = /^[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+$/;
      if (
        arabicRegex.test(meaning.answer) &&
        meaning.answer.length >= 3 &&
        meaning.answer.length <= gridSize - 2 &&
        !seenAnswers.has(meaning.answer)
      ) {
        seenAnswers.add(meaning.answer);
        allWords.push({
          word: word.toUpperCase(),
          answer: meaning.answer,
          clue: meaning.clue,
        });
        if (allWords.length >= 3000) break;
      }
    }
  }

  console.log(`Loaded ${allWords.length} Arabic words`);

  // Create EMPTY grid
  const grid: Cell[][] = Array(gridSize)
    .fill(null)
    .map((_, row) =>
      Array(gridSize)
        .fill(null)
        .map((_, col) => ({
          row,
          col,
          letter: "",
          isBlack: false,
          number: 0, // Initialize with 0 instead of undefined
          wordIdsAcross: [],
          wordIdsDown: [],
        })),
    );

  // Helper: Place word on grid
  const placeWord = (
    word: WordEntry,
    startRow: number,
    startCol: number,
    direction: "across" | "down",
    wordId: string,
  ) => {
    for (let i = 0; i < word.answer.length; i++) {
      const r = direction === "across" ? startRow : startRow + i;
      const c = direction === "across" ? startCol + i : startCol;
      const cell = grid[r][c];

      cell.isBlack = false;
      if (!cell.letter) {
        cell.letter = word.answer[i];
      }

      if (direction === "across") {
        cell.wordIdsAcross = cell.wordIdsAcross || [];
        if (!cell.wordIdsAcross.includes(wordId)) {
          cell.wordIdsAcross.push(wordId);
        }
      } else {
        cell.wordIdsDown = cell.wordIdsDown || [];
        if (!cell.wordIdsDown.includes(wordId)) {
          cell.wordIdsDown.push(wordId);
        }
      }
    }
  };

  // Helper: Create black cells at word boundaries
  const createWordBoundaries = (
    startRow: number,
    startCol: number,
    length: number,
    direction: "across" | "down",
  ) => {
    if (direction === "across") {
      if (startCol > 0) {
        grid[startRow][startCol - 1].isBlack = true;
      }
      if (startCol + length < gridSize) {
        grid[startRow][startCol + length].isBlack = true;
      }
    } else {
      if (startRow > 0) {
        grid[startRow - 1][startCol].isBlack = true;
      }
      if (startRow + length < gridSize) {
        grid[startRow + length][startCol].isBlack = true;
      }
    }
  };

  // Helper: Check if word can be placed
  const canPlaceWord = (
    word: string,
    startRow: number,
    startCol: number,
    direction: "across" | "down",
  ): boolean => {
    if (direction === "across") {
      if (startCol < 0 || startCol + word.length > gridSize) return false;
    } else {
      if (startRow < 0 || startRow + word.length > gridSize) return false;
    }

    for (let i = 0; i < word.length; i++) {
      const r = direction === "across" ? startRow : startRow + i;
      const c = direction === "across" ? startCol + i : startCol;
      const cell = grid[r][c];

      if (cell.letter && cell.letter !== word[i]) {
        return false;
      }
    }

    return true;
  };

  // Place initial word horizontally in center
  const initialWord = allWords[Math.floor(Math.random() * allWords.length)];
  const initialStartCol = Math.floor(
    (gridSize - initialWord.answer.length) / 2,
  );
  const midRow = Math.floor(gridSize / 2);

  console.log(
    `Initial word: "${initialWord.word}" = "${initialWord.answer}" at (${midRow}, ${initialStartCol})`,
  );

  const wordId = `${initialWord.word}-across`;
  placeWord(initialWord, midRow, initialStartCol, "across", wordId);
  createWordBoundaries(
    midRow,
    initialStartCol,
    initialWord.answer.length,
    "across",
  );

  const placedWords: Word[] = [];
  const usedAnswers = new Set<string>();
  usedAnswers.add(initialWord.answer);

  placedWords.push({
    id: wordId,
    word: initialWord.word,
    answer: initialWord.answer,
    clue: initialWord.clue,
    startRow: midRow,
    startCol: initialStartCol,
    direction: "across",
    length: initialWord.answer.length,
  });

  // Log the grid state
  const logGrid = () => {
    for (let r = 0; r < gridSize; r++) {
      let rowStr = "";
      for (let c = 0; c < gridSize; c++) {
        rowStr += grid[r][c].isBlack ? "■" : grid[r][c].letter || "_";
      }
      console.log(`  Row ${r}: ${rowStr}`);
    }
  };

  console.log("Grid after initial word:");
  logGrid();

  // Find all potential crossing positions
  const findCrossingPositions = (): Array<{
    row: number;
    col: number;
    letter: string;
  }> => {
    const positions: Array<{
      row: number;
      col: number;
      letter: string;
    }> = [];

    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        if (grid[row][col].letter && !grid[row][col].isBlack) {
          positions.push({
            row,
            col,
            letter: grid[row][col].letter,
          });
        }
      }
    }

    return positions;
  };

  // Try to add crossing words
  let attempts = 0;
  const maxAttempts = 500;
  let consecutiveFailures = 0;

  while (
    attempts < maxAttempts &&
    placedWords.length < 20 &&
    consecutiveFailures < 50
  ) {
    attempts++;
    consecutiveFailures++;

    const crossings = findCrossingPositions();

    if (attempts <= 3 || attempts % 20 === 0) {
      console.log(
        `\n=== Attempt ${attempts}: ${crossings.length} crossings, ${placedWords.length} words ===`,
      );
    }

    if (crossings.length === 0) {
      console.log("No crossing positions found");
      break;
    }

    let addedWord = false;
    const shuffledCrossings = crossings.sort(() => Math.random() - 0.5);

    for (const crossing of shuffledCrossings) {
      const candidateWords = allWords.filter(
        (w) => !usedAnswers.has(w.answer) && w.answer.includes(crossing.letter),
      );

      if (candidateWords.length === 0) {
        continue;
      }

      const shuffledCandidates = candidateWords.sort(() => Math.random() - 0.5);

      let triedCount = 0;
      for (const wordEntry of shuffledCandidates) {
        triedCount++;
        if (triedCount > 100) break;

        const letterPositions: number[] = [];
        for (let i = 0; i < wordEntry.answer.length; i++) {
          if (wordEntry.answer[i] === crossing.letter) {
            letterPositions.push(i);
          }
        }

        for (const letterPos of letterPositions) {
          // Try DOWN direction
          const startRow = crossing.row - letterPos;

          if (startRow >= 0 && startRow + wordEntry.answer.length <= gridSize) {
            if (
              canPlaceWord(wordEntry.answer, startRow, crossing.col, "down")
            ) {
              const newWordId = `${wordEntry.word}-down`;

              // Check if this starting position is already used
              const existingWord = placedWords.find(
                (w) =>
                  w.startRow === startRow &&
                  w.startCol === crossing.col &&
                  w.direction === "down",
              );

              if (!existingWord) {
                placeWord(wordEntry, startRow, crossing.col, "down", newWordId);
                createWordBoundaries(
                  startRow,
                  crossing.col,
                  wordEntry.answer.length,
                  "down",
                );

                usedAnswers.add(wordEntry.answer);
                placedWords.push({
                  id: newWordId,
                  word: wordEntry.word,
                  answer: wordEntry.answer,
                  clue: wordEntry.clue,
                  startRow,
                  startCol: crossing.col,
                  direction: "down",
                  length: wordEntry.answer.length,
                });

                console.log(
                  `✓ Added DOWN: "${wordEntry.word}" = "${wordEntry.answer}" at (${startRow}, ${crossing.col}), total: ${placedWords.length}`,
                );
                addedWord = true;
                consecutiveFailures = 0;
                break;
              }
            }
          }

          // Try ACROSS direction
          const startCol = crossing.col - letterPos;

          if (startCol >= 0 && startCol + wordEntry.answer.length <= gridSize) {
            if (
              canPlaceWord(wordEntry.answer, crossing.row, startCol, "across")
            ) {
              const newWordId = `${wordEntry.word}-across`;

              // Check if this starting position is already used
              const existingWord = placedWords.find(
                (w) =>
                  w.startRow === crossing.row &&
                  w.startCol === startCol &&
                  w.direction === "across",
              );

              if (!existingWord) {
                placeWord(
                  wordEntry,
                  crossing.row,
                  startCol,
                  "across",
                  newWordId,
                );
                createWordBoundaries(
                  crossing.row,
                  startCol,
                  wordEntry.answer.length,
                  "across",
                );

                usedAnswers.add(wordEntry.answer);
                placedWords.push({
                  id: newWordId,
                  word: wordEntry.word,
                  answer: wordEntry.answer,
                  clue: wordEntry.clue,
                  startRow: crossing.row,
                  startCol,
                  direction: "across",
                  length: wordEntry.answer.length,
                });

                console.log(
                  `✓ Added ACROSS: "${wordEntry.word}" = "${wordEntry.answer}" at (${crossing.row}, ${startCol}), total: ${placedWords.length}`,
                );
                addedWord = true;
                consecutiveFailures = 0;
                break;
              }
            }
          }
        }

        if (addedWord) break;
      }
    }
  }

  // Assign cell numbers - start at 1, ensure unique positive numbers
  let currentNumber = 1;

  // First pass: assign numbers to cells that are word starts
  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const cell = grid[row][col];
      if (!cell.isBlack) {
        const hasAcross =
          (cell.wordIdsAcross || []).length > 0 &&
          (col === 0 || grid[row][col - 1].isBlack);
        const hasDown =
          (cell.wordIdsDown || []).length > 0 &&
          (row === 0 || grid[row - 1][col].isBlack);

        if (hasAcross || hasDown) {
          cell.number = currentNumber;
          currentNumber++;
        }
      }
    }
  }

  console.log(
    `\n=== Final: Generated crossword with ${placedWords.length} words ===`,
  );
  logGrid();

  return {
    id: Date.now().toString(),
    gridSize,
    words: placedWords,
    cells: grid,
    createdAt: Date.now(),
  };
}

export const generateCrossword = (gridSize: GridSize): CrosswordPuzzle => {
  return generateSimpleCrossword(gridSize);
};
