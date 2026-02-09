// utils/helpers.ts

import { GridSize } from '../types';

// Generate a unique ID
export const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Check if a character is Arabic
export const isArabic = (char: string): boolean => {
  const arabicRegex = /[\u0600-\u06FF]/;
  return arabicRegex.test(char);
};

// Check if text contains Arabic
export const containsArabic = (text: string): boolean => {
  const arabicRegex = /[\u0600-\u06FF]/;
  return arabicRegex.test(text);
};

// Get the appropriate text direction based on language
export const getTextDirection = (text: string): 'rtl' | 'ltr' => {
  return containsArabic(text) ? 'rtl' : 'ltr';
};

// Format grid size for display
export const formatGridSize = (size: GridSize): string => {
  return `${size}x${size}`;
};

// Get grid size options
export const getGridSizeOptions = (): { value: GridSize; label: string }[] => {
  return [
    { value: 7, label: '7x7 (Easy)' },
    { value: 9, label: '9x9 (Medium)' },
    { value: 11, label: '11x11 (Hard)' },
    { value: 13, label: '13x13 (Expert)' }
  ];
};

// Calculate cell size based on grid size
export const calculateCellSize = (gridSize: GridSize, containerWidth: number): number => {
  const maxCellSize = 60;
  const minCellSize = 25;
  const padding = 20;
  const availableWidth = containerWidth - padding;
  const cellSize = Math.floor(availableWidth / gridSize);
  return Math.min(Math.max(cellSize, minCellSize), maxCellSize);
};

// Debounce function
export const debounce = <T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

// Shuffle array
export const shuffleArray = <T>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};
