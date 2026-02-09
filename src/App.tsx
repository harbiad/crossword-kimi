// App.tsx - Main application component

import { useState, useEffect, useRef } from 'react';
import { useCrossword } from './hooks/useCrossword';
import { useLocalStorage } from './hooks/useLocalStorage';
import { GridSize, LanguageMode, GameState, Word, CrosswordPuzzle } from './types';
import { generateCrossword } from './utils/crosswordGenerator';
import { getGridSizeOptions } from './utils/helpers';
import './index.css';

// Grid Cell Component
const GridCell = ({
  cell,
  size,
  isSelected,
  isPartOfSelectedWord,
  userAnswer,
  isRevealed,
  isError,
  onClick,
  onChange
}: {
  cell: { row: number; col: number; letter: string; isBlack: boolean; number?: number };
  size: number;
  isSelected: boolean;
  isPartOfSelectedWord: boolean;
  userAnswer: string;
  isRevealed: boolean;
  isError: boolean;
  onClick: () => void;
  onChange: (letter: string) => void;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const letterIndex = userAnswer ? userAnswer.length : 0;
  const displayLetter = userAnswer ? userAnswer[letterIndex - 1] || '' : '';
  const isArabic = /[\u0600-\u06FF]/.test(cell.letter || '');
  
  useEffect(() => {
    if (isSelected && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isSelected]);
  
  if (cell.isBlack) {
    return (
      <div 
        className="grid-cell black"
        style={{ width: size, height: size }}
      />
    );
  }
  
  let className = 'grid-cell';
  if (isSelected) className += ' selected';
  if (isPartOfSelectedWord) className += ' selected';
  if (isError) className += ' error';
  if (isRevealed) className += ' revealed';
  
  return (
    <div 
      className={className}
      style={{ width: size, height: size }}
      onClick={onClick}
    >
      {cell.number && <span className="cell-number">{cell.number}</span>}
      <input
        ref={inputRef}
        type="text"
        maxLength={1}
        value={displayLetter}
        disabled={isRevealed}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        className={isArabic ? 'arabic' : ''}
        onKeyDown={(e) => {
          if (e.key === 'Backspace' && !displayLetter) {
            // Move to previous cell
          }
        }}
      />
    </div>
  );
};

// Crossword Grid Component
const CrosswordGrid = ({
  puzzle,
  userAnswers,
  revealedWords,
  selectedWordId,
  gridSize,
  onCellClick,
  onCellChange
}: {
  puzzle: CrosswordPuzzle;
  userAnswers: Record<string, string>;
  revealedWords: Set<string>;
  selectedWordId: string | null;
  gridSize: number;
  onCellClick: (row: number, col: number) => void;
  onCellChange: (row: number, col: number, letter: string) => void;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [cellSize, setCellSize] = useState(40);
  
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const containerWidth = containerRef.current.clientWidth - 40;
        const maxCell = Math.floor(containerWidth / puzzle.gridSize);
        setCellSize(Math.min(Math.max(maxCell, 25), 60));
      }
    };
    
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [puzzle.gridSize]);
  
  // Find selected word cells
  const selectedWord = puzzle.words.find(w => w.id === selectedWordId);
  const selectedWordCells = new Set<string>();
  if (selectedWord) {
    for (let i = 0; i < selectedWord.length; i++) {
      const row = selectedWord.direction === 'across' ? selectedWord.startRow : selectedWord.startRow + i;
      const col = selectedWord.direction === 'across' ? selectedWord.startCol + i : selectedWord.startCol;
      selectedWordCells.add(`${row},${col}`);
    }
  }
  
  return (
    <div className="crossword-container" ref={containerRef}>
      <div 
        className="crossword-grid"
        style={{
          gridTemplateColumns: `repeat(${puzzle.gridSize}, ${cellSize}px)`,
          gridTemplateRows: `repeat(${puzzle.gridSize}, ${cellSize}px)`
        }}
      >
        {puzzle.cells.map((row, rowIndex) => (
          row.map((cell, colIndex) => {
            const wordId = selectedWordId || '';
            const userAnswer = userAnswers[wordId] || '';
            const isSelected = false; // Will be handled by parent
            const isRevealed = revealedWords.has(wordId);
            const isError = false;
            
            return (
              <GridCell
                key={`${rowIndex}-${colIndex}`}
                cell={cell}
                size={cellSize}
                isSelected={selectedWordCells.has(`${rowIndex},${colIndex}`)}
                isPartOfSelectedWord={selectedWordCells.has(`${rowIndex},${colIndex}`)}
                userAnswer={userAnswer}
                isRevealed={isRevealed}
                isError={isError}
                onClick={() => onCellClick(rowIndex, colIndex)}
                onChange={(letter) => onCellChange(rowIndex, colIndex, letter)}
              />
            );
          })
        ))}
      </div>
    </div>
  );
};

// Clues Container Component
const CluesContainer = ({
  puzzle,
  userAnswers,
  revealedWords,
  selectedWordId,
  languageMode,
  onSelectWord
}: {
  puzzle: CrosswordPuzzle;
  userAnswers: Record<string, string>;
  revealedWords: Set<string>;
  selectedWordId: string | null;
  languageMode: LanguageMode;
  onSelectWord: (wordId: string) => void;
}) => {
  const acrossWords = puzzle.words.filter(w => w.direction === 'across');
  const downWords = puzzle.words.filter(w => w.direction === 'down');
  
  const isWordCompleted = (wordId: string) => {
    const answer = userAnswers[wordId];
    const word = puzzle.words.find(w => w.id === wordId);
    return answer === word?.answer;
  };
  
  const formatClue = (word: Word) => {
    if (languageMode === 'EN_TO_AR') {
      return word.word;
    } else {
      return word.clue;
    }
  };
  
  return (
    <div className="clues-container">
      <h2>Clues</h2>
      <div className="clues-columns">
        <div className="clue-section">
          <h3>ACROSS</h3>
          <ul className="clue-list">
            {acrossWords.map(word => (
              <li 
                key={word.id}
                className={`clue-item ${selectedWordId === word.id ? 'selected' : ''} ${isWordCompleted(word.id) ? 'completed' : ''}`}
                onClick={() => onSelectWord(word.id)}
              >
                <span className="clue-number">{puzzle.cells[word.startRow][word.startCol].number}</span>
                <span className="clue-text">{formatClue(word)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="clue-section">
          <h3>DOWN</h3>
          <ul className="clue-list">
            {downWords.map(word => (
              <li 
                key={word.id}
                className={`clue-item ${selectedWordId === word.id ? 'selected' : ''} ${isWordCompleted(word.id) ? 'completed' : ''}`}
                onClick={() => onSelectWord(word.id)}
              >
                <span className="clue-number">{puzzle.cells[word.startRow][word.startCol].number}</span>
                <span className="clue-text">{formatClue(word)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

// Game Controls Component
const GameControls = ({
  onNewGame,
  onSolveAll,
  onRevealWord,
  onCheck,
  onClear,
  onSave,
  selectedWordId,
  isComplete
}: {
  onNewGame: () => void;
  onSolveAll: () => void;
  onRevealWord: () => void;
  onCheck: () => void;
  onClear: () => void;
  onSave: () => void;
  selectedWordId: string | null;
  isComplete: boolean;
}) => {
  return (
    <div className="game-controls">
      <button className="control-btn primary" onClick={onNewGame}>
        New Game
      </button>
      <button 
        className="control-btn secondary" 
        onClick={onSolveAll}
        title="Solve all answers"
      >
        Solve All
      </button>
      <button 
        className="control-btn warning" 
        onClick={onRevealWord}
        disabled={!selectedWordId}
        title="Reveal selected word"
      >
        Reveal Word
      </button>
      <button 
        className="control-btn success" 
        onClick={onCheck}
        title="Check your answers"
      >
        Check
      </button>
      <button 
        className="control-btn danger" 
        onClick={onClear}
        title="Clear all answers"
      >
        Clear
      </button>
      <button 
        className="control-btn secondary" 
        onClick={onSave}
        title="Save your progress"
      >
        Save
      </button>
    </div>
  );
};

// Settings Component
const Settings = ({
  gridSize,
  languageMode,
  onGridSizeChange,
  onLanguageModeChange
}: {
  gridSize: GridSize;
  languageMode: LanguageMode;
  onGridSizeChange: (size: GridSize) => void;
  onLanguageModeChange: (mode: LanguageMode) => void;
}) => {
  const options = getGridSizeOptions();
  
  return (
    <div className="settings">
      <h2>Settings</h2>
      <div className="setting-group">
        <label htmlFor="grid-size">Grid Size</label>
        <select
          id="grid-size"
          value={gridSize}
          onChange={(e) => onGridSizeChange(Number(e.target.value) as GridSize)}
        >
          {options.map(opt => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
      <div className="setting-group">
        <label htmlFor="language-mode">Mode</label>
        <select
          id="language-mode"
          value={languageMode}
          onChange={(e) => onLanguageModeChange(e.target.value as LanguageMode)}
        >
          <option value="EN_TO_AR">English → Arabic</option>
          <option value="AR_TO_EN">Arabic → English</option>
        </select>
      </div>
    </div>
  );
};

// Saved Games Component
const SavedGames = ({
  savedGames,
  onLoadGame,
  onDeleteGame
}: {
  savedGames: GameState[];
  onLoadGame: (game: GameState) => void;
  onDeleteGame: (index: number) => void;
}) => {
  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  if (savedGames.length === 0) {
    return (
      <div className="saved-games">
        <h3>Saved Games</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          No saved games yet
        </p>
      </div>
    );
  }
  
  return (
    <div className="saved-games">
      <h3>Saved Games ({savedGames.length})</h3>
      {savedGames.map((game, index) => (
        <div key={game.puzzle?.id || index} className="saved-game-item">
          <div className="saved-game-info">
            <div>{game.puzzle?.gridSize}x{game.puzzle?.gridSize} Grid</div>
            <div className="saved-game-date">{formatDate(game.puzzle?.createdAt || Date.now())}</div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="load-btn" onClick={() => onLoadGame(game)}>
              Load
            </button>
            <button className="delete-btn" onClick={() => onDeleteGame(index)}>
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

// Main App Component
function App() {
  const {
    gameState,
    newGame,
    selectWord,
    selectCell,
    revealWord,
    solveAll,
    checkAnswers,
    clearGrid,
    saveGame,
    loadGame,
    savedGames
  } = useCrossword();
  
  const [gridSize, setGridSize] = useState<GridSize>(9);
  const [languageMode, setLanguageMode] = useState<LanguageMode>('EN_TO_AR');
  
  // Generate new puzzle when game starts
  useEffect(() => {
    if (!gameState.puzzle) {
      newGame(gridSize, languageMode);
    }
  }, []);
  
  const handleNewGame = () => {
    newGame(gridSize, languageMode);
  };
  
  const handleCellClick = (row: number, col: number) => {
    selectCell(row, col);
  };
  
  const handleCellChange = (row: number, col: number, letter: string) => {
    // This would need to be implemented in the hook
  };
  
  const handleRevealWord = () => {
    if (gameState.selectedWordId) {
      revealWord(gameState.selectedWordId);
    }
  };
  
  const handleCheck = () => {
    const result = checkAnswers();
    if (result.correct) {
      alert('Congratulations! All answers are correct!');
    } else {
      alert(`You have ${result.errors.length} incorrect answer(s).`);
    }
  };
  
  return (
    <div className="app">
      <header className="header">
        <h1>Crossword Kimi</h1>
      </header>
      
      <main className="main">
        <Settings 
          gridSize={gridSize}
          languageMode={languageMode}
          onGridSizeChange={setGridSize}
          onLanguageModeChange={setLanguageMode}
        />
        
        <div className="game-area">
          {gameState.puzzle && (
            <>
              <CrosswordGrid
                puzzle={gameState.puzzle}
                userAnswers={gameState.userAnswers}
                revealedWords={gameState.revealedWords}
                selectedWordId={gameState.selectedWordId}
                gridSize={gridSize}
                onCellClick={handleCellClick}
                onCellChange={handleCellChange}
              />
              
              <CluesContainer
                puzzle={gameState.puzzle}
                userAnswers={gameState.userAnswers}
                revealedWords={gameState.revealedWords}
                selectedWordId={gameState.selectedWordId}
                languageMode={languageMode}
                onSelectWord={selectWord}
              />
              
              <GameControls
                onNewGame={handleNewGame}
                onSolveAll={solveAll}
                onRevealWord={handleRevealWord}
                onCheck={handleCheck}
                onClear={clearGrid}
                onSave={saveGame}
                selectedWordId={gameState.selectedWordId}
                isComplete={gameState.isComplete}
              />
              
              {gameState.isComplete && (
                <div className="completion-message">
                  Congratulations! You completed the puzzle!
                </div>
              )}
            </>
          )}
          
          <SavedGames
            savedGames={savedGames}
            onLoadGame={loadGame}
            onDeleteGame={(index) => {
              const games = [...savedGames];
              games.splice(index, 1);
              // This would need to be implemented
            }}
          />
        </div>
      </main>
    </div>
  );
}

export default App;
