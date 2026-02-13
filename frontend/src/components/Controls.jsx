/**
 * Controls Component
 * 
 * Provides control buttons for the Sudoku game:
 * - Solve: Starts the solving animation
 * - Validate: Checks for conflicts
 * - Clear: Resets the board
 * - New Puzzle: Loads a new puzzle
 * - Speed Control: Adjusts solving animation speed
 */

function Controls({
  onSolve,
  onValidate,
  onClear,
  onNewPuzzle,
  isSolving,
  speed,
  onSpeedChange,
  disabled
}) {
  const buttonBaseClasses = `
    btn-ripple
    px-4 py-2.5 sm:px-6 sm:py-3
    rounded-xl font-semibold text-sm sm:text-base
    transition-all duration-200 ease-out
    transform hover:scale-105 active:scale-95
    disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100
    shadow-md hover:shadow-lg
    focus:outline-none focus:ring-2 focus:ring-offset-2
  `;

  return (
    <div className="flex flex-col gap-4 w-full max-w-[500px]">
      {/* Main action buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Solve Button */}
        <button
          onClick={onSolve}
          disabled={disabled || isSolving}
          className={`
            ${buttonBaseClasses}
            bg-purple-500
            text-white
            hover:bg-purple-600
            focus:ring-purple-500
            col-span-1 sm:col-span-1
          `}
          aria-label="Solve puzzle"
        >
          {isSolving ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle 
                  className="opacity-25" 
                  cx="12" cy="12" r="10" 
                  stroke="currentColor" 
                  strokeWidth="4"
                  fill="none"
                />
                <path 
                  className="opacity-75" 
                  fill="currentColor" 
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span className="hidden sm:inline">Solving...</span>
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span>Solve</span>
            </span>
          )}
        </button>

        {/* Validate Button */}
        <button
          onClick={onValidate}
          disabled={disabled || isSolving}
          className={`
            ${buttonBaseClasses}
            bg-[var(--bg-secondary)]
            text-[var(--text-primary)]
            border-2 border-[var(--border-medium)]
            hover:border-[var(--accent-primary)]
            focus:ring-[var(--accent-primary)]
          `}
          aria-label="Validate puzzle"
        >
          <span className="flex items-center justify-center gap-2">
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Validate</span>
          </span>
        </button>

        {/* Clear Button */}
        <button
          onClick={onClear}
          disabled={isSolving}
          className={`
            ${buttonBaseClasses}
            bg-[var(--bg-secondary)]
            text-[var(--text-primary)]
            border-2 border-[var(--border-medium)]
            hover:border-red-400 hover:text-red-500
            focus:ring-red-400
          `}
          aria-label="Clear board"
        >
          <span className="flex items-center justify-center gap-2">
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            <span>Clear</span>
          </span>
        </button>

        {/* New Puzzle Button */}
        <button
          onClick={onNewPuzzle}
          disabled={isSolving}
          className={`
            ${buttonBaseClasses}
            bg-[var(--bg-secondary)]
            text-[var(--text-primary)]
            border-2 border-[var(--border-medium)]
            hover:border-green-400 hover:text-green-500
            focus:ring-green-400
          `}
          aria-label="Load new puzzle"
        >
          <span className="flex items-center justify-center gap-2">
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>New</span>
          </span>
        </button>
      </div>

      {/* Number Pad for mobile */}
      <div className="grid grid-cols-5 gap-2 sm:hidden mt-2">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((num) => (
          <button
            key={num}
            onClick={() => {
              // Dispatch a keyboard event for the number
              const event = new KeyboardEvent('keydown', {
                key: num === 0 ? 'Backspace' : String(num),
                bubbles: true
              });
              document.activeElement?.dispatchEvent(event);
            }}
            disabled={disabled || isSolving}
            className={`
              ${buttonBaseClasses}
              bg-[var(--bg-secondary)]
              text-[var(--text-primary)]
              border border-[var(--border-light)]
              hover:border-[var(--accent-primary)]
              py-3 text-lg font-bold
              ${num === 0 ? 'col-span-1' : ''}
            `}
          >
            {num === 0 ? '⌫' : num}
          </button>
        ))}
      </div>
    </div>
  );
}

export default Controls;
