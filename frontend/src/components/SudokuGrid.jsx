import { useCallback, useRef, useEffect } from 'react';
import Cell from './Cell';

/**
 * SudokuGrid Component
 * 
 * Renders the 9x9 Sudoku grid with proper 3x3 subgrid borders.
 * Manages cell selection, highlighting, and keyboard navigation.
 * 
 * Props:
 * - grid: 9x9 number array (0 for empty)
 * - initialGrid: Original puzzle grid (to identify clues)
 * - solvedCells: Set of cell keys that were solved by the algorithm
 * - selectedCell: { row, col } of currently selected cell
 * - onCellSelect: Handler for cell selection
 * - onCellValueChange: Handler for cell value changes
 * - conflicts: Array of { row, col } for cells with conflicts
 * - animatingCell: { row, col } of cell currently being animated
 */
function SudokuGrid({
  grid,
  initialGrid,
  solvedCells,
  selectedCell,
  onCellSelect,
  onCellValueChange,
  conflicts,
  animatingCell
}) {
  const gridRef = useRef(null);
  
  // Check if a cell is a clue (from the original puzzle)
  const isClue = useCallback((row, col) => {
    return initialGrid[row][col] !== 0;
  }, [initialGrid]);
  
  // Check if a cell was solved by the algorithm
  const isSolved = useCallback((row, col) => {
    return solvedCells.has(`${row}-${col}`);
  }, [solvedCells]);
  
  // Check if a cell should be highlighted (same row, column, or 3x3 box)
  const isHighlighted = useCallback((row, col) => {
    if (!selectedCell) return false;
    const { row: selRow, col: selCol } = selectedCell;
    
    // Same row or column
    if (row === selRow || col === selCol) return true;
    
    // Same 3x3 box
    const boxRow = Math.floor(selRow / 3);
    const boxCol = Math.floor(selCol / 3);
    const cellBoxRow = Math.floor(row / 3);
    const cellBoxCol = Math.floor(col / 3);
    
    return boxRow === cellBoxRow && boxCol === cellBoxCol;
  }, [selectedCell]);
  
  // Check if a cell has the same value as the selected cell
  const isSameValue = useCallback((row, col) => {
    if (!selectedCell) return false;
    const selectedValue = grid[selectedCell.row][selectedCell.col];
    return selectedValue !== 0 && grid[row][col] === selectedValue;
  }, [selectedCell, grid]);
  
  // Check if a cell has a conflict
  const hasConflict = useCallback((row, col) => {
    return conflicts.some(c => c.row === row && c.col === col);
  }, [conflicts]);
  
  // Check if a cell is currently animating
  const isAnimating = useCallback((row, col) => {
    return animatingCell && animatingCell.row === row && animatingCell.col === col;
  }, [animatingCell]);
  
  // Handle keyboard navigation
  const handleKeyDown = useCallback((e, row, col) => {
    let newRow = row;
    let newCol = col;
    
    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        newRow = row > 0 ? row - 1 : 8;
        break;
      case 'ArrowDown':
        e.preventDefault();
        newRow = row < 8 ? row + 1 : 0;
        break;
      case 'ArrowLeft':
        e.preventDefault();
        newCol = col > 0 ? col - 1 : 8;
        break;
      case 'ArrowRight':
        e.preventDefault();
        newCol = col < 8 ? col + 1 : 0;
        break;
      case 'Tab':
        e.preventDefault();
        if (e.shiftKey) {
          // Move backwards
          newCol = col - 1;
          if (newCol < 0) {
            newCol = 8;
            newRow = row > 0 ? row - 1 : 8;
          }
        } else {
          // Move forwards
          newCol = col + 1;
          if (newCol > 8) {
            newCol = 0;
            newRow = row < 8 ? row + 1 : 0;
          }
        }
        break;
      default:
        return;
    }
    
    onCellSelect(newRow, newCol);
    
    // Focus the new cell
    setTimeout(() => {
      const newCell = gridRef.current?.querySelector(
        `[data-row="${newRow}"][data-col="${newCol}"]`
      );
      newCell?.focus();
    }, 0);
  }, [onCellSelect]);
  
  // Focus selected cell when selection changes
  useEffect(() => {
    if (selectedCell) {
      const cell = gridRef.current?.querySelector(
        `[data-row="${selectedCell.row}"][data-col="${selectedCell.col}"]`
      );
      cell?.focus();
    }
  }, [selectedCell]);
  
  return (
    <div 
      ref={gridRef}
      className="
        grid grid-cols-9 grid-rows-9
        w-full max-w-[500px] aspect-square
        bg-[var(--bg-secondary)]
        border-3 border-[var(--border-heavy)]
        rounded-xl overflow-hidden
        shadow-lg
      "
      role="grid"
      aria-label="Sudoku Grid"
    >
      {grid.map((row, rowIndex) =>
        row.map((value, colIndex) => (
          <Cell
            key={`${rowIndex}-${colIndex}`}
            value={value}
            row={rowIndex}
            col={colIndex}
            isSelected={
              selectedCell?.row === rowIndex && selectedCell?.col === colIndex
            }
            isHighlighted={isHighlighted(rowIndex, colIndex)}
            isSameValue={isSameValue(rowIndex, colIndex)}
            isClue={isClue(rowIndex, colIndex)}
            isSolved={isSolved(rowIndex, colIndex)}
            hasConflict={hasConflict(rowIndex, colIndex)}
            isAnimating={isAnimating(rowIndex, colIndex)}
            onClick={() => onCellSelect(rowIndex, colIndex)}
            onValueChange={onCellValueChange}
            onKeyDown={handleKeyDown}
          />
        ))
      )}
    </div>
  );
}

export default SudokuGrid;
