import { useState, useCallback, useEffect, useRef } from 'react';
import SudokuGrid from './components/SudokuGrid';
import Controls from './components/Controls';
import DarkModeToggle from './components/DarkModeToggle';
import { ToastContainer } from './components/Toast';
import Numpad from './components/Numpad';
import WinModal from './components/WinScreen';
import Leaderboard from './components/Leaderboard';
import { useTimer, formatTime } from './hooks/useTimer';
import { useUndo } from './hooks/useUndo';
import { useNotes } from './hooks/useNotes';
import { calculateScore } from './utils/scoring';
import {
  solveSudokuWithSteps,
  validateGrid,
  hasCellConflict,
  isPuzzleComplete,
  createEmptyGrid,
  getPuzzleFromBackend,
  checkBackendHealth
} from './utils/backendIntegration';
import { saveLeaderboardEntry } from './utils/storage';
import './index.css';

// Difficulty levels configuration
const DIFFICULTIES = [
  { id: 'easy', label: 'Easy', color: 'text-green-500', bgColor: 'bg-green-500' },
  { id: 'medium', label: 'Medium', color: 'text-yellow-500', bgColor: 'bg-yellow-500' },
  { id: 'hard', label: 'Hard', color: 'text-orange-500', bgColor: 'bg-orange-500' },
  { id: 'extreme', label: 'Extreme', color: 'text-red-500', bgColor: 'bg-red-500' }
];

/**
 * Main Sudoku App Component
 * 
 * Manages the overall game state including:
 * - Grid state and cell values
 * - Dark mode preference
 * - Solving animation
 * - Toast notifications
 * - Difficulty selection
 */
function App() {
  // Difficulty state
  const [difficulty, setDifficulty] = useState('easy');
  
  // Backend status
  const [backendReady, setBackendReady] = useState(false);
  
  // Initialize with empty grid, will load puzzle on mount
  const [initialGrid, setInitialGrid] = useState(() => createEmptyGrid());
  const [grid, setGrid] = useState(() => createEmptyGrid());
  

  // Track which cells were solved by the algorithm
  const [solvedCells, setSolvedCells] = useState(new Set());

  // Selected cell state
  const [selectedCell, setSelectedCell] = useState(null);

  // Conflict tracking
  const [conflicts, setConflicts] = useState([]);

  // Animation state
  const [isSolving, setIsSolving] = useState(false);
  const [animatingCell, setAnimatingCell] = useState(null);
  const solveAbortRef = useRef(false);

  // Toast notifications
  const [toasts, setToasts] = useState([]);

  // Dark mode state (persist to localStorage)
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sudoku-dark-mode');
      if (saved !== null) return JSON.parse(saved);
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  // --- New state for step 10 ---
  const { seconds, start: startTimer, pause: pauseTimer, reset: resetTimer } = useTimer();
  const [hintsLeft, setHintsLeft] = useState(3);
  const [mistakes, setMistakes] = useState(0);
  const [notesMode, setNotesMode] = useState(false);
  const [score, setScore] = useState(null);
  const [showWinModal, setShowWinModal] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [isSolved, setIsSolved] = useState(false);
  const undo = useUndo({ grid, notes: {} });
  const notes = useNotes();

  // Check backend on mount and load initial puzzle
  useEffect(() => {
    const initBackend = async () => {
      const isHealthy = await checkBackendHealth();
      setBackendReady(isHealthy);
      
      if (isHealthy) {
        // Load initial puzzle from backend
        const puzzle = await getPuzzleFromBackend('easy');
        setInitialGrid(puzzle);
        setGrid(puzzle.map(row => [...row]));
      }
    };
    
    initBackend();
  }, []);

  // Apply dark mode class to document
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    localStorage.setItem('sudoku-dark-mode', JSON.stringify(isDarkMode));
  }, [isDarkMode]);

  // Add toast notification
  const addToast = useCallback((message, type = 'info', duration = 3000) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type, duration }]);
  }, []);

  // Remove toast notification
  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  }, []);

  // Handle cell selection
  const handleCellSelect = useCallback((row, col) => {
    setSelectedCell({ row, col });
  }, []);

  // Handle cell value change (with mistake/hint/undo/notes logic)
  const handleCellValueChange = useCallback((row, col, value) => {
    if (initialGrid[row][col] !== 0) return;
    setGrid(prev => {
      const newGrid = prev.map(r => [...r]);
      newGrid[row][col] = value;
      // Mistake logic: check if value is correct (if solution known)
      // For now, just check for conflicts
      setTimeout(() => {
        const hasConflict = hasCellConflict(newGrid, row, col);
        if (hasConflict) {
          setConflicts([{ row, col }]);
          setMistakes(m => m + 1);
          setTimeout(() => setConflicts([]), 500);
        }
        // Check if puzzle is complete
        if (value !== 0 && isPuzzleComplete(newGrid)) {
          setIsSolved(true);
          pauseTimer();
          const finalScore = calculateScore(difficulty, seconds, 3 - hintsLeft, mistakes);
          setScore(finalScore);
          saveLeaderboardEntry(difficulty, seconds);
          setShowWinModal(true);
        }
      }, 0);
      return newGrid;
    });
    setSolvedCells(prev => {
      const newSet = new Set(prev);
      newSet.delete(`${row}-${col}`);
      return newSet;
    });
    // Undo/redo snapshot
    undo.push({ grid, notes: notes.notes });
  }, [initialGrid, addToast, difficulty, seconds, hintsLeft, mistakes, pauseTimer, undo, notes.notes]);

  // Handle solve button
  const handleSolve = useCallback(async () => {
    setIsSolving(true);
    solveAbortRef.current = false;
    
    const { steps, solution } = await solveSudokuWithSteps(grid);
    
    if (!solution) {
      addToast('No solution found for this puzzle', 'error');
      setIsSolving(false);
      return;
    }
    
    // Animate each step
    const delay = 10; // Always fast
    const newSolvedCells = new Set();
    
    for (let i = 0; i < steps.length; i++) {
      if (solveAbortRef.current) {
        setIsSolving(false);
        return;
      }
      
      const { row, col, value } = steps[i];
      
      // Skip if this cell was already filled
      if (grid[row][col] !== 0) continue;
      
      setAnimatingCell({ row, col });
      newSolvedCells.add(`${row}-${col}`);
      
      setGrid(prev => {
        const newGrid = prev.map(r => [...r]);
        newGrid[row][col] = value;
        return newGrid;
      });
      
      setSolvedCells(new Set(newSolvedCells));
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
    
    setAnimatingCell(null);
    setIsSolving(false);
    addToast('Puzzle solved successfully!', 'success');
  }, [grid, addToast]);

  // Handle validate button
  const handleValidate = useCallback(async () => {
    const { isValid, conflicts: foundConflicts } = await validateGrid(grid);
    
    if (isValid) {
      // Check if puzzle is complete
      const hasEmptyCells = grid.some(row => row.some(cell => cell === 0));
      if (hasEmptyCells) {
        addToast('No conflicts found! Keep going.', 'info');
      } else {
        addToast('🎉 Perfect! The solution is correct!', 'success');
      }
    } else {
      setConflicts(foundConflicts);
      addToast(`Found ${foundConflicts.length} conflict(s)`, 'error');
      setTimeout(() => setConflicts([]), 2000);
    }
  }, [grid, addToast]);

  // Handle clear button
  const handleClear = useCallback(() => {
    // Abort any ongoing solve
    solveAbortRef.current = true;
    
    setGrid(initialGrid.map(row => [...row]));
    setSolvedCells(new Set());
    setConflicts([]);
    setAnimatingCell(null);
    addToast('Board cleared', 'info');
  }, [initialGrid, addToast]);

  // Handle new puzzle (reset all state)
  const handleNewPuzzle = useCallback(async () => {
    solveAbortRef.current = true;
    try {
      const newPuzzle = await getPuzzleFromBackend(difficulty);
      setInitialGrid(newPuzzle);
      setGrid(newPuzzle.map(row => [...row]));
      setSolvedCells(new Set());
      setConflicts([]);
      setAnimatingCell(null);
      setSelectedCell(null);
      setHintsLeft(3);
      setMistakes(0);
      setScore(null);
      setIsSolved(false);
      setShowWinModal(false);
      setNotesMode(false);
      notes.setAllNotes({});
      undo.push({ grid: newPuzzle, notes: {} });
      resetTimer();
      startTimer();
      addToast(`New ${difficulty} puzzle loaded!`, 'success');
    } catch (error) {
      addToast('Failed to load new puzzle', 'error');
    }
  }, [difficulty, addToast, notes, undo, resetTimer, startTimer]);

  // Handle difficulty change
  const handleDifficultyChange = useCallback(async (newDifficulty) => {
    // Abort any ongoing solve
    solveAbortRef.current = true;
    
    setDifficulty(newDifficulty);
    
    try {
      // Load a random puzzle from the new difficulty from backend
      const newPuzzle = await getPuzzleFromBackend(newDifficulty);
      
      setInitialGrid(newPuzzle);
      setGrid(newPuzzle.map(row => [...row]));
      setSolvedCells(new Set());
      setConflicts([]);
      setAnimatingCell(null);
      setSelectedCell(null);
      setIsSolving(false);
      
      addToast(`Difficulty set to ${newDifficulty}`, 'info');
    } catch (error) {
      addToast('Failed to load puzzle', 'error');
    }
  }, [addToast]);

  // Toggle dark mode
  const handleToggleDarkMode = useCallback(() => {
    setIsDarkMode(prev => !prev);
  }, []);

  return (
    <div className="min-h-screen w-full bg-[var(--bg-primary)] flex flex-col items-center px-4 py-6 sm:py-8 transition-colors duration-300">
      {/* Header */}
      <header className="w-full max-w-[500px] flex items-center justify-between mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-purple-500 bg-clip-text">Sudoku Solver</h1>
        <DarkModeToggle isDark={isDarkMode} onToggle={handleToggleDarkMode} />
      </header>

      {/* Difficulty Selector */}
      <div className="w-full max-w-[500px] flex flex-wrap items-center justify-center gap-2 mb-6">
        {DIFFICULTIES.map((diff) => (
          <button
            key={diff.id}
            onClick={() => handleDifficultyChange(diff.id)}
            disabled={isSolving}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 ease-out transform hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 ${difficulty === diff.id ? `${diff.bgColor} text-white shadow-md` : 'bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-light)] hover:border-[var(--accent-primary)]'}`}
            aria-pressed={difficulty === diff.id}
            aria-label={`Select ${diff.label} difficulty`}
          >
            {diff.label}
          </button>
        ))}
      </div>

      {/* Main content */}
      <main className="flex flex-col items-center gap-6 sm:gap-8 w-full">
        {/* Sudoku Grid */}
        <SudokuGrid
          grid={grid}
          initialGrid={initialGrid}
          solvedCells={solvedCells}
          selectedCell={selectedCell}
          onCellSelect={handleCellSelect}
          onCellValueChange={handleCellValueChange}
          conflicts={conflicts}
          animatingCell={animatingCell}
        />

        {/* Controls */}
        <Controls
          onSolve={handleSolve}
          onValidate={handleValidate}
          onClear={handleClear}
          onNewPuzzle={handleNewPuzzle}
          isSolving={isSolving}
          disabled={false}
          speed={1}
          onSpeedChange={() => {}}
        />

        {/* Numpad (mobile) */}
        <Numpad
          onNumber={(n) => {
            if (selectedCell) handleCellValueChange(selectedCell.row, selectedCell.col, n);
          }}
          onErase={() => {
            if (selectedCell) handleCellValueChange(selectedCell.row, selectedCell.col, 0);
          }}
          onToggleNotes={() => setNotesMode((v) => !v)}
          notesMode={notesMode}
          onHint={() => {
            if (hintsLeft > 0) setHintsLeft(h => h - 1);
          }}
          hintsLeft={hintsLeft}
        />

        {/* Instructions */}
        <div className="text-center text-sm text-[var(--text-secondary)] max-w-[500px] px-4">
          <p className="mb-1">
            <span className="font-semibold">Keyboard:</span> Use arrow keys to navigate, 1-9 to enter numbers, Backspace to clear
          </p>
          <p>
            <span className="font-semibold">Click</span> a cell to select it, then type a number
          </p>
        </div>
      </main>

      {/* Win Modal */}
      <WinModal
        isOpen={showWinModal}
        onClose={() => setShowWinModal(false)}
        onNewGame={handleNewPuzzle}
        stats={{
          time: seconds,
          difficulty,
          hints: 3 - hintsLeft,
          mistakes,
          score: score || 0,
        }}
      />

      {/* Leaderboard Modal */}
      <Leaderboard isOpen={showLeaderboard} onClose={() => setShowLeaderboard(false)} />

      {/* Toast notifications */}
      {toasts.length > 0 && (
        <ToastContainer toasts={toasts} onRemoveToast={removeToast} />
      )}

      {/* Footer */}
      <footer className="mt-auto pt-6 text-xs text-[var(--text-secondary)]">
        Built with React & Tailwind CSS
      </footer>
    </div>
  );
}

export default App;

