// hooks/useLocalStorage.ts

import { useState, useCallback } from 'react';

// Generic hook for localStorage
export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void] {
  // Get from localStorage
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error('Error reading from localStorage:', error);
      return initialValue;
    }
  });

  // Set to localStorage
  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      try {
        const valueToStore = value instanceof Function ? value(storedValue) : value;
        setStoredValue(valueToStore);
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      } catch (error) {
        console.error('Error writing to localStorage:', error);
      }
    },
    [key, storedValue]
  );

  return [storedValue, setValue];
}

// Hook for saved games
export function useSavedGames() {
  const [savedGames, setSavedGames] = useLocalStorage<unknown[]>('crossword-saves', []);
  const [lastSaved, setLastSaved] = useState<number | null>(null);

  const saveGame = useCallback((game: unknown) => {
    setSavedGames((prev: unknown[]) => {
      // Remove any existing game with the same ID
      const filtered = prev.filter(g => (g as { puzzle?: { id?: string } }).puzzle?.id !== (game as { puzzle?: { id?: string } }).puzzle?.id);
      return [game, ...filtered];
    });
    setLastSaved(Date.now());
  }, [setSavedGames]);

  const loadGame = useCallback((index: number) => {
    const games = savedGames as unknown[];
    if (index >= 0 && index < games.length) {
      return games[index];
    }
    return null;
  }, [savedGames]);

  const deleteGame = useCallback((index: number) => {
    setSavedGames((prev: unknown[]) => prev.filter((_, i) => i !== index));
  }, [setSavedGames]);

  const clearAll = useCallback(() => {
    setSavedGames([]);
  }, [setSavedGames]);

  return {
    savedGames,
    saveGame,
    loadGame,
    deleteGame,
    clearAll,
    lastSaved
  };
}
