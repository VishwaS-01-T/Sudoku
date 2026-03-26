# AGENT.md

## Project Overview

A web-based Sudoku game with a React frontend and a Go backend. The backend handles puzzle generation, solving, and validation; the frontend provides an interactive Sudoku UI with solving animations and controls.

---

## Tech Stack

**Frontend:**
- React (functional components, hooks)
- Vite (build tool)
- Tailwind CSS (utility-first styling)
- Notable libraries: `@vitejs/plugin-react`, `@tailwindcss/vite`
- ESLint for linting

**Backend:**
- Go (main logic in `main.go` and `sudoku.go`)
- Fiber web framework (`github.com/gofiber/fiber/v2`)
- CORS middleware

**Other Tools:**
- No .env files found; environment variables via Vite's `import.meta.env`
- No explicit formatters found

---

## Project Structure

```
README.md                        # Project overview (brief)
backend/
  go.mod                         # Go module definition
  main.go                        # Fiber server, API endpoints, CORS, board helpers
  sudoku.go                      # Sudoku board logic: validation, solving, generation
  handlers/                      # (Empty or not listed)
  multiplayer/                   # (Empty or not listed)
frontend/
  index.html                     # Main HTML entry for Vite/React app
  package.json                   # Frontend dependencies and scripts
  package-lock.json              # NPM lockfile
  README.md                      # Vite/React template info
  vite.config.js                 # Vite config, plugins for React and Tailwind
  public/                        # (Not listed, likely for static assets)
  src/
    App.jsx                      # Main React app, state management, game logic
    main.jsx                     # React entry point, renders <App />
    index.css                    # Tailwind and custom CSS variables for theming
    assets/                      # (Not listed, likely for images/icons)
    components/
      Cell.jsx                   # Sudoku cell component
      Controls.jsx               # Game controls (solve, validate, clear, new puzzle)
      DarkModeToggle.jsx         # Light/dark mode toggle button
      SudokuGrid.jsx             # Renders 9x9 grid, manages selection/highlighting
      Toast.jsx                  # Toast notification component
    hooks/                       # (Not listed, likely for custom hooks)
    utils/
      backendIntegration.js      # API calls to backend: solve, validate, get puzzle
```

---

## Existing API Endpoints

### `/health`
- **GET**
- **Request:** None
- **Response:** `{ status: "ok" }`

### `/api/puzzle`
- **GET**
- **Query:** `difficulty` (string, one of: "easy", "medium", "hard", "extreme"; default: "easy")
- **Response:**
  ```json
  {
    "puzzle": number[81],      // Flat array, 0 = empty, 1-9 = clue
    "difficulty": string       // Echoed difficulty
  }
  ```
  - If invalid difficulty: `{ "error": "invalid difficulty" }` (400)

### `/api/solve`
- **POST**
- **Request:**
  ```json
  {
    "grid": number[81]         // Flat array, 0 = empty, 1-9 = filled
  }
  ```
- **Response:**
  ```json
  {
    "solution": number[81],    // Flat array, solved board
    "steps": Array<{ index: number, value: number }>, // Steps taken by solver
    "isSolvable": boolean
  }
  ```
  - If unsolvable: `{ "isSolvable": false, "solution": null, "steps": [] }`

### `/api/validate`
- **POST**
- **Request:**
  ```json
  {
    "grid": number[81]         // Flat array, 0 = empty, 1-9 = filled
  }
  ```
- **Response:**
  ```json
  {
    "isValid": boolean,
    "conflicts": number[]      // Array of flat indices (0-80) with conflicts
  }
  ```

---

## Key Data Structures & State Shape

### Go (backend)

```go
const N = 9
const EMPTY = 0

type Board [N][N]int

// difficultyClues: map[string][2]int
//   "easy":    {36, 40},
//   "medium":  {30, 35},
//   "hard":    {24, 29},
//   "extreme": {17, 20}
```

### JS/React (frontend)

```ts
// Sudoku grid: number[9][9] (2D array), 0 = empty, 1-9 = filled
type Grid = number[][]

// Flat grid for backend: number[81]

// App.jsx state:
{
  difficulty: string,                // "easy" | "medium" | "hard" | "extreme"
  backendReady: boolean,
  initialGrid: Grid,                 // Original puzzle (clues)
  grid: Grid,                        // Current board state
  solvedCells: Set<string>,          // Set of "row-col" keys for cells solved by algorithm
  selectedCell: { row: number, col: number } | null,
  conflicts: Array<{ row: number, col: number }>,
  isSolving: boolean,
  animatingCell: { row: number, col: number } | null,
  // ...other UI state
}
```

---

## Component Inventory (Frontend)

### `src/components/Cell.jsx`
- **Props:**  
  - `value: number`  
  - `row: number`  
  - `col: number`  
  - `isSelected: boolean`  
  - `isHighlighted: boolean`  
  - `isSameValue: boolean`  
  - `isClue: boolean`  
  - `isSolved: boolean`  
  - `hasConflict: boolean`  
  - `isAnimating: boolean`  
  - `onClick: function`  
  - `onValueChange: function`  
  - `onKeyDown: function`
- **Renders:** Single Sudoku cell, input, highlights, animations
- **Owns state:** None (stateless, memoized)

### `src/components/SudokuGrid.jsx`
- **Props:**  
  - `grid: number[][]`  
  - `initialGrid: number[][]`  
  - `solvedCells: Set<string>`  
  - `selectedCell: { row, col }`  
  - `onCellSelect: function`  
  - `onCellValueChange: function`  
  - `conflicts: Array<{ row, col }>`  
  - `animatingCell: { row, col }`
- **Renders:** 9x9 grid of `Cell` components, manages selection/highlighting
- **Owns state:** None

### `src/components/Controls.jsx`
- **Props:**  
  - `onSolve: function`  
  - `onValidate: function`  
  - `onClear: function`  
  - `onNewPuzzle: function`  
  - `isSolving: boolean`  
  - `speed: number`  
  - `onSpeedChange: function`  
  - `disabled: boolean`
- **Renders:** Control buttons (solve, validate, clear, new puzzle, speed)
- **Owns state:** None

### `src/components/DarkModeToggle.jsx`
- **Props:**  
  - `isDark: boolean`  
  - `onToggle: function`
- **Renders:** Toggle button with sun/moon icon
- **Owns state:** None

### `src/components/Toast.jsx`
- **Props:**  
  - `message: string`  
  - `type: 'success' | 'error' | 'info'`  
  - `onClose: function`  
  - `duration: number` (optional, default 3000)
- **Renders:** Toast notification with icon, auto-dismiss
- **Owns state:** Internal visibility/animation

### `src/App.jsx`
- **Props:** None (root)
- **Renders:** SudokuGrid, Controls, DarkModeToggle, ToastContainer
- **Owns state:** All main game state (see above)

---

## Naming & Code Conventions

- **camelCase:** All JS/React variables, functions, props, and state
- **PascalCase:** React component names and file names (`App.jsx`, `SudokuGrid.jsx`)
- **snake_case:** Go variables, constants, and struct fields
- **File naming:** PascalCase for React components, lowercase for Go files
- **Sudoku board:** Always 9x9, represented as 2D array (`number[9][9]`) in JS, `[9][9]int` in Go; flat 81-element array for backend API
- **Cell keys:** `"row-col"` string for solvedCells set

---

## Ports & Environment

- **Frontend dev server:** Vite default (5173), can be overridden
- **Backend server:** Hardcoded to `http://localhost:3000` (see `backendIntegration.js`)
- **Environment variables:**
  - `VITE_BACKEND_URL` (optional, overrides backend URL in frontend)
- **CORS:** Backend allows origins:
  - `http://localhost:5173`
  - `http://localhost:5174`
  - `http://localhost:4173`
  - `http://localhost:4174`
  - `http://127.0.0.1:5173`
  - Methods: GET, POST, PUT, DELETE, OPTIONS
  - Headers: Accept, Authorization, Content-Type, X-CSRF-Token

---

## Do Not Touch

- `backend/sudoku.go`: Core Sudoku logic (validation, solving, generation) is finalized
- `frontend/src/components/Cell.jsx`: Cell rendering and input logic is stable
- Any code related to board representation (flat/2D conversion) in backend

---

## Known Gaps / What Is Not Yet Built

- `backend/handlers/` and `backend/multiplayer/` directories exist but are empty or unused
- No multiplayer logic implemented
- No user authentication or persistent storage
- No leaderboard or user profiles
- No mobile-specific optimizations
- Some frontend features (e.g., advanced settings, accessibility) may be missing
- No error handling for backend downtime beyond basic health check
- No unit tests or test files found

---

## Ambiguities

- The contents of `backend/handlers/` and `backend/multiplayer/` are not listed; their purpose is unclear.
- The `public/`, `assets/`, and `hooks/` folders in frontend are not detailed; their contents are unknown.
- No explicit production build/deployment configuration found.
- No .env files found; only Vite env variable is referenced.
