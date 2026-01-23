package main

import (
	"math/rand"
)

const (
	N     = 9
	EMPTY = 0
)

var difficultyClues = map[string][2]int{
	"easy":    {36, 40},
	"medium":  {30, 35},
	"hard":    {24, 29},
	"extreme": {17, 23},
}

type Board [N][N]int

// ---------- VALIDATION ----------

func isValid(board *Board, row, col, num int) bool {
	for i := 0; i < N; i++ {
		if board[row][i] == num || board[i][col] == num {
			return false
		}
	}

	boxRow := (row / 3) * 3
	boxCol := (col / 3) * 3

	for i := 0; i < 3; i++ {
		for j := 0; j < 3; j++ {
			if board[boxRow+i][boxCol+j] == num {
				return false
			}
		}
	}
	return true
}

func findEmpty(board *Board) (int, int, bool) {
	for i := 0; i < N; i++ {
		for j := 0; j < N; j++ {
			if board[i][j] == EMPTY {
				return i, j, true
			}
		}
	}
	return 0, 0, false
}

// ---------- SOLVER ----------

func solve(board *Board) bool {
	row, col, found := findEmpty(board)
	if !found {
		return true
	}

	for _, n := range rand.Perm(9) {
		num := n + 1
		if isValid(board, row, col, num) {
			board[row][col] = num
			if solve(board) {
				return true
			}
			board[row][col] = EMPTY
		}
	}
	return false
}

// solveDeterministic solves a puzzle without randomization (for solving, not generation)
func solveDeterministic(board *Board) bool {
	row, col, found := findEmpty(board)
	if !found {
		return true
	}

	for num := 1; num <= 9; num++ {
		if isValid(board, row, col, num) {
			board[row][col] = num
			if solveDeterministic(board) {
				return true
			}
			board[row][col] = EMPTY
		}
	}
	return false
}

// ---------- UNIQUE SOLUTION CHECK ----------

func countSolutions(board *Board, limit int) int {
	row, col, found := findEmpty(board)
	if !found {
		return 1
	}

	count := 0
	for num := 1; num <= 9; num++ {
		if isValid(board, row, col, num) {
			board[row][col] = num
			count += countSolutions(board, limit)
			board[row][col] = EMPTY

			if count >= limit {
				return count
			}
		}
	}
	return count
}

// ---------- GENERATOR ----------

func generateFullBoard() Board {
	var board Board
	solve(&board)
	return board
}

func copyBoard(src Board) Board {
	var dst Board
	dst = src
	return dst
}

func removeCells(board Board, difficulty string) Board {
	rangeClues := difficultyClues[difficulty]
	target := rand.Intn(rangeClues[1]-rangeClues[0]+1) + rangeClues[0]

	type Cell struct{ r, c int }
	var cells []Cell

	for i := 0; i < N; i++ {
		for j := 0; j < N; j++ {
			cells = append(cells, Cell{i, j})
		}
	}

	rand.Shuffle(len(cells), func(i, j int) {
		cells[i], cells[j] = cells[j], cells[i]
	})

	clues := 81

	for _, cell := range cells {
		if clues <= target {
			break
		}

		r, c := cell.r, cell.c
		backup := board[r][c]
		if backup == EMPTY {
			continue
		}

		board[r][c] = EMPTY
		temp := copyBoard(board)

		if countSolutions(&temp, 2) != 1 {
			board[r][c] = backup
		} else {
			clues--
		}
	}

	return board
}

func GenerateSudoku(difficulty string) Board {
	full := generateFullBoard()
	return removeCells(full, difficulty)
}
