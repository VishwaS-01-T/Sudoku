/**
 * Backend Integration Service
 * Connects to Go backend API at http://localhost:3000
 */

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';

/**
 * Solve a Sudoku puzzle using the Go backend
 * @param {number[][]} grid - 9x9 grid (2D array, not flat)
 * @returns {Promise<{solution: number[][], steps: Array, isSolvable: boolean}>}
 */
export async function solveSudokuWithSteps(grid) {
  try {
    // Convert 2D grid to flat array for API
    const flatGrid = grid.flat();
    
    const response = await fetch(`${BACKEND_URL}/api/solve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ grid: flatGrid }),
    });

    if (!response.ok) {
      throw new Error(`Backend error: ${response.statusText}`);
    }

    const data = await response.json();

    if (!data.isSolvable) {
      return { solution: null, steps: [], isSolvable: false };
    }

    // Convert flat solution back to 2D grid
    const solutionGrid = [];
    for (let i = 0; i < 9; i++) {
      solutionGrid.push(data.solution.slice(i * 9, i * 9 + 9));
    }

    // Convert step indices to row/col format
    const stepsFormatted = data.steps.map(step => ({
      row: Math.floor(step.index / 9),
      col: step.index % 9,
      value: step.value
    }));

    return {
      solution: solutionGrid,
      steps: stepsFormatted,
      isSolvable: true
    };
  } catch (error) {
    console.error('Error solving puzzle:', error);
    return { solution: null, steps: [], isSolvable: false };
  }
}

/**
 * Validate a Sudoku puzzle for conflicts
 * @param {number[][]} grid - 9x9 grid (2D array)
 * @returns {{isValid: boolean, conflicts: Array}}
 */
export async function validateGrid(grid) {
  try {
    // Convert 2D grid to flat array for API
    const flatGrid = grid.flat();
    
    const response = await fetch(`${BACKEND_URL}/api/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ grid: flatGrid }),
    });

    if (!response.ok) {
      throw new Error(`Backend error: ${response.statusText}`);
    }

    const data = await response.json();

    // Convert flat indices to row/col format
    const conflicts = data.conflicts.map(index => ({
      row: Math.floor(index / 9),
      col: index % 9
    }));

    return {
      isValid: data.isValid,
      conflicts
    };
  } catch (error) {
    console.error('Error validating puzzle:', error);
    return { isValid: true, conflicts: [] };
  }
}

/**
 * Get a random puzzle from the backend
 * @param {string} difficulty - 'easy', 'medium', 'hard', or 'extreme'
 * @returns {Promise<number[][]>} 9x9 puzzle grid
 */
export async function getPuzzleFromBackend(difficulty) {
  try {
    const response = await fetch(`${BACKEND_URL}/api/puzzle?difficulty=${difficulty}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Backend error: ${response.statusText}`);
    }

    const data = await response.json();

    // Convert flat puzzle to 2D grid (assuming puzzle is flat array of 81 elements)
    const puzzleGrid = [];
    for (let i = 0; i < 9; i++) {
      puzzleGrid.push(data.puzzle.slice(i * 9, i * 9 + 9));
    }

    return puzzleGrid;
  } catch (error) {
    console.error('Error getting puzzle:', error);
    // Return empty grid on error
    return Array(9).fill(0).map(() => Array(9).fill(0));
  }
}

/**
 * Check backend health
 * @returns {Promise<boolean>}
 */
export async function checkBackendHealth() {
  try {
    const response = await fetch(`${BACKEND_URL}/health`);
    return response.ok;
  } catch (error) {
    console.error('Backend unreachable:', error);
    return false;
  }
}

/**
 * Check if a single cell has a conflict
 * @param {number[][]} grid - 9x9 grid
 * @param {number} row - Row index
 * @param {number} col - Column index
 * @returns {boolean}
 */
export function hasCellConflict(grid, row, col) {
  const value = grid[row][col];
  if (value === 0) return false;

  // Check row
  for (let c = 0; c < 9; c++) {
    if (c !== col && grid[row][c] === value) return true;
  }

  // Check column
  for (let r = 0; r < 9; r++) {
    if (r !== row && grid[r][col] === value) return true;
  }

  // Check 3x3 box
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if ((r !== row || c !== col) && grid[r][c] === value) return true;
    }
  }

  return false;
}

/**
 * Check if puzzle is completely filled
 * @param {number[][]} grid - 9x9 grid
 * @returns {boolean}
 */
export function isPuzzleComplete(grid) {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] === 0) return false;
    }
  }
  return true;
}

/**
 * Create an empty 9x9 grid
 * @returns {number[][]}
 */
export function createEmptyGrid() {
  return Array(9).fill(0).map(() => Array(9).fill(0));
}
