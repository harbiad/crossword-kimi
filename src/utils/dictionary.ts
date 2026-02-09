// utils/dictionary.ts

import { DICT_COMMON_3000 } from '../data/dict_common_3000';
import { DictionaryEntry } from '../types';

type DictionaryMeaning = {
  answer: string;
  clue: string;
};

// Convert dict to array format for easier filtering
export const getAllWords = (): DictionaryEntry[] => {
  const entries: DictionaryEntry[] = [];
  for (const [word, meanings] of Object.entries(DICT_COMMON_3000)) {
    for (const meaning of meanings as DictionaryMeaning[]) {
      entries.push({
        word: word.toUpperCase(),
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
export const getRandomWords = (
  count: number,
  minLength: number,
  maxLength: number,
): DictionaryEntry[] => {
  // Improved regex to include more Arabic letters including extended Unicode ranges
  const filtered = getAllWords().filter(
    (entry) =>
      entry.answer.length >= minLength &&
      entry.answer.length <= maxLength &&
      /^[ء-يٱ-݈]+$/.test(entry.answer),
  );

  // Shuffle and take needed count
  const shuffled = filtered.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, filtered.length));
};;

// Get words suitable for the grid size
export const getWordsForGridSize = (gridSize: number): DictionaryEntry[] => {
  // Get more candidate words to increase chances of finding crossings
  return getRandomWords(
    Math.floor((gridSize * gridSize) / 2), // More candidates
    3,
    gridSize - 1,
  );
};;
