import { memo } from 'react';

/**
 * Cell Component
 * 
 * Represents a single cell in the Sudoku grid.
 * Handles display, input, and animations for individual cells.
 * 
 * Props:
 * - value: Current cell value (0 for empty, 1-9 for numbers)
 * - row: Row index (0-8)
 * - col: Column index (0-8)
 * - isSelected: Whether this cell is currently selected
 * - isHighlighted: Whether this cell should be highlighted (same row/col/box)
 * - isSameValue: Whether this cell has the same value as selected cell
 * - isClue: Whether this is a pre-filled clue (read-only)
 * - isSolved: Whether this cell was filled by the solver
 * - hasConflict: Whether this cell has a conflict
 * - isAnimating: Whether this cell is currently animating (solver)
 * - onClick: Click handler
 * - onValueChange: Value change handler
 */
const Cell = memo(function Cell({
  value,
  row,
  col,
  isSelected,
  isHighlighted,
  isSameValue,
  isClue,
  isSolved,
  hasConflict,
  isAnimating,
  onClick,
  onValueChange,
  onKeyDown
}) {
  // Determine cell styling based on state
  const getCellClasses = () => {
    const baseClasses = `
      w-full h-full flex items-center justify-center
      text-2xl sm:text-3xl md:text-4xl font-bold
      transition-all duration-200 ease-out
      cursor-pointer select-none
      focus:outline-none
    `;
    
    // Background color priority: conflict > selected > sameValue > highlighted > default
    let bgColor = 'bg-[var(--bg-cell)]';
    if (hasConflict) {
      bgColor = 'bg-red-100 dark:bg-red-900/40';
    } else if (isSelected) {
      bgColor = 'bg-[var(--bg-cell-selected)]';
    } else if (isSameValue && value !== 0) {
      bgColor = 'bg-[var(--bg-cell-same-value)]';
    } else if (isHighlighted) {
      bgColor = 'bg-[var(--bg-cell-highlight)]';
    }
    
    // Text color based on cell type - RED for conflicts
    let textColor = 'text-[var(--text-clue)]';
    if (hasConflict) {
      textColor = 'text-red-500 dark:text-red-400';
    } else if (isSolved) {
      textColor = 'text-[var(--text-solved)]';
    } else if (!isClue && value !== 0) {
      textColor = 'text-[var(--text-user)]';
    }
    
    // Animation classes
    let animationClass = '';
    if (isAnimating) {
      animationClass = 'animate-cell-fade-in';
    }
    if (hasConflict) {
      animationClass = 'animate-shake';
    }
    
    // Red glow effect for conflicts
    const conflictGlow = hasConflict 
      ? 'shadow-[0_0_12px_rgba(239,68,68,0.5)] dark:shadow-[0_0_15px_rgba(248,113,113,0.5)]' 
      : '';
    
    // Hover effect (only for non-selected, non-conflict cells)
    const hoverClass = (!isSelected && !hasConflict) ? 'hover:bg-[var(--bg-cell-highlight)]' : '';
    
    return `${baseClasses} ${bgColor} ${textColor} ${animationClass} ${conflictGlow} ${hoverClass}`;
  };
  
  // Handle keyboard input
  const handleKeyDown = (e) => {
    // Pass to parent handler for arrow navigation
    if (onKeyDown) {
      onKeyDown(e, row, col);
    }
    
    // Don't allow editing clues
    if (isClue) return;
    
    const key = e.key;
    
    // Number input (1-9)
    if (/^[1-9]$/.test(key)) {
      e.preventDefault();
      onValueChange(row, col, parseInt(key, 10));
    }
    // Clear cell (backspace, delete, or 0)
    else if (key === 'Backspace' || key === 'Delete' || key === '0') {
      e.preventDefault();
      onValueChange(row, col, 0);
    }
  };
  
  // Calculate border classes for 3x3 subgrid visualization
  const getBorderClasses = () => {
    let borders = 'border-[var(--border-light)]';
    
    // Right border - thick for 3x3 boundary
    if ((col + 1) % 3 === 0 && col !== 8) {
      borders += ' border-r-2 border-r-[var(--border-heavy)]';
    } else if (col !== 8) {
      borders += ' border-r';
    }
    
    // Bottom border - thick for 3x3 boundary
    if ((row + 1) % 3 === 0 && row !== 8) {
      borders += ' border-b-2 border-b-[var(--border-heavy)]';
    } else if (row !== 8) {
      borders += ' border-b';
    }
    
    return borders;
  };
  
  return (
    <div
      className={`${getCellClasses()} ${getBorderClasses()}`}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`Cell row ${row + 1}, column ${col + 1}, value ${value || 'empty'}`}
      aria-selected={isSelected}
      data-row={row}
      data-col={col}
    >
      <span className={`
        ${value ? 'opacity-100' : 'opacity-0'}
        ${isAnimating ? 'animate-cell-fade-in' : ''}
        transition-opacity duration-150
      `}>
        {value || ''}
      </span>
    </div>
  );
});

export default Cell;
