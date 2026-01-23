import { useState, useCallback, useEffect, useRef } from 'react';
import SudokuGrid from './components/SudokuGrid';
import Controls from './components/Controls';
import DarkModeToggle from './components/DarkModeToggle';
import { ToastContainer } from './components/Toast';
import {
  solveSudokuWithSteps,
  validateGrid,
  hasCellConflict,
  isPuzzleComplete,
  createEmptyGrid,
  getPuzzleFromBackend,
  checkBackendHealth
} from './utils/backendIntegration';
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
  const [animationSpeed, setAnimationSpeed] = useState(50);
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

  // Handle cell value change
  const handleCellValueChange = useCallback((row, col, value) => {
    // Don't allow changes to initial clues
    if (initialGrid[row][col] !== 0) return;
    
    setGrid(prev => {
      const newGrid = prev.map(r => [...r]);
      newGrid[row][col] = value;
      
      // Check for conflicts after change
      setTimeout(() => {
        const hasConflict = hasCellConflict(newGrid, row, col);
        if (hasConflict) {
          setConflicts([{ row, col }]);
          setTimeout(() => setConflicts([]), 500);
        }
        
        // Check if puzzle is complete
        if (value !== 0 && isPuzzleComplete(newGrid)) {
          addToast('🎉 Congratulations! Puzzle solved!', 'success', 5000);
        }
      }, 0);
      
      return newGrid;
    });
    
    // Remove from solved cells if user is editing
    setSolvedCells(prev => {
      const newSet = new Set(prev);
      newSet.delete(`${row}-${col}`);
      return newSet;
    });
  }, [initialGrid, addToast]);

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
    const delay = Math.max(10, 200 - (animationSpeed * 2));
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
  }, [grid, animationSpeed, addToast]);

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

  // Handle new puzzle (loads a random puzzle from backend at current difficulty)
  const handleNewPuzzle = useCallback(async () => {
    // Abort any ongoing solve
    solveAbortRef.current = true;
    
    try {
      const newPuzzle = await getPuzzleFromBackend(difficulty);
      setInitialGrid(newPuzzle);
      setGrid(newPuzzle.map(row => [...row]));
      setSolvedCells(new Set());
      setConflicts([]);
      setAnimatingCell(null);
      setSelectedCell(null);
      addToast(`New ${difficulty} puzzle loaded!`, 'success');
    } catch (error) {
      addToast('Failed to load new puzzle', 'error');
    }
  }, [difficulty, addToast]);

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
    <div className="
      min-h-screen w-full
      bg-[var(--bg-primary)]
      flex flex-col items-center
      px-4 py-6 sm:py-8
      transition-colors duration-300
    ">
      {/* Header */}
      <header className="
        w-full max-w-[500px]
        flex items-center justify-between
        mb-6 sm:mb-8
      ">
        <h1 className="
          text-2xl sm:text-3xl font-bold
          bg-gradient-to-r from-indigo-500 to-purple-500
          bg-clip-text text-transparent
        ">
          Sudoku Solver
        </h1>
        <DarkModeToggle 
          isDark={isDarkMode} 
          onToggle={handleToggleDarkMode} 
        />
      </header>

      {/* Difficulty Selector */}
      <div className="
        w-full max-w-[500px]
        flex flex-wrap items-center justify-center gap-2
        mb-6
      ">
        {DIFFICULTIES.map((diff) => (
          <button
            key={diff.id}
            onClick={() => handleDifficultyChange(diff.id)}
            disabled={isSolving}
            className={`
              px-4 py-2 rounded-lg font-medium text-sm
              transition-all duration-200 ease-out
              transform hover:scale-105 active:scale-95
              disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100
              ${difficulty === diff.id
                ? `${diff.bgColor} text-white shadow-md`
                : 'bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-light)] hover:border-[var(--accent-primary)]'
              }
            `}
            aria-pressed={difficulty === diff.id}
            aria-label={`Select ${diff.label} difficulty`}
          >
            {diff.label}
          </button>
        ))}
      </div>

      {/* Main content */}
      <main className="
        flex flex-col items-center gap-6 sm:gap-8
        w-full
      ">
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
          speed={animationSpeed}
          onSpeedChange={setAnimationSpeed}
          disabled={false}
        />

        {/* Instructions */}
        <div className="
          text-center text-sm text-[var(--text-secondary)]
          max-w-[500px] px-4
        ">
          <p className="mb-1">
            <span className="font-semibold">Keyboard:</span> Use arrow keys to navigate, 1-9 to enter numbers, Backspace to clear
          </p>
          <p>
            <span className="font-semibold">Click</span> a cell to select it, then type a number
          </p>
        </div>
      </main>

      {/* Toast notifications */}
      {toasts.length > 0 && (
        <ToastContainer toasts={toasts} onRemoveToast={removeToast} />
      )}

      {/* Footer */}
      <footer className="
        mt-auto pt-6
        text-xs text-[var(--text-secondary)]
      ">
        Built with React & Tailwind CSS
      </footer>
    </div>
  );
}

export default App;

