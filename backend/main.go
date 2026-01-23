package main

import (
	"log"
	"math/rand"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
)

// boardToFlat converts a 2D Board to a flat 81-element array (row-major)
func boardToFlat(b Board) []int {
	flat := make([]int, N*N)
	for i := 0; i < N; i++ {
		for j := 0; j < N; j++ {
			flat[i*N+j] = b[i][j]
		}
	}
	return flat
}

// flatToBoard converts a flat 81-element array to a 2D Board (row-major)
func flatToBoard(flat []int) Board {
	var b Board
	for i := 0; i < N; i++ {
		for j := 0; j < N; j++ {
			if i*N+j < len(flat) {
				b[i][j] = flat[i*N+j]
			}
		}
	}
	return b
}

// getConflicts returns a list of flat indices (0-80) where conflicts exist
func getConflicts(b *Board) []int {
	conflicts := make(map[int]bool)

	// Check each filled cell for conflicts
	for i := 0; i < N; i++ {
		for j := 0; j < N; j++ {
			val := b[i][j]
			if val == EMPTY {
				continue
			}

			// Check row for duplicates
			for col := 0; col < N; col++ {
				if col != j && b[i][col] == val {
					conflicts[i*N+j] = true
					conflicts[i*N+col] = true
				}
			}

			// Check column for duplicates
			for row := 0; row < N; row++ {
				if row != i && b[row][j] == val {
					conflicts[i*N+j] = true
					conflicts[row*N+j] = true
				}
			}

			// Check 3x3 box for duplicates
			boxRow := (i / 3) * 3
			boxCol := (j / 3) * 3
			for r := boxRow; r < boxRow+3; r++ {
				for c := boxCol; c < boxCol+3; c++ {
					if (r != i || c != j) && b[r][c] == val {
						conflicts[i*N+j] = true
						conflicts[r*N+c] = true
					}
				}
			}
		}
	}

	result := make([]int, 0)
	for idx := range conflicts {
		result = append(result, idx)
	}
	return result
}

func main() {
	rand.Seed(time.Now().UnixNano())

	app := fiber.New()

	// Enable CORS for Vite dev server
	app.Use(cors.New(cors.Config{
		AllowOrigins: "http://localhost:5173, http://localhost:5174, http://localhost:4173, http://localhost:4174, http://127.0.0.1:5173",
		AllowMethods: "GET,POST,PUT,DELETE,OPTIONS",
		AllowHeaders: "Accept,Authorization,Content-Type,X-CSRF-Token",
	}))

	// Health check endpoint
	app.Get("/health", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": "ok"})
	})

	// Generate a new puzzle
	app.Get("/api/puzzle", func(c *fiber.Ctx) error {
		difficulty := c.Query("difficulty", "easy")

		if _, ok := difficultyClues[difficulty]; !ok {
			return c.Status(400).JSON(fiber.Map{
				"error": "invalid difficulty",
			})
		}

		board := GenerateSudoku(difficulty)
		flatPuzzle := boardToFlat(board)

		return c.JSON(fiber.Map{
			"puzzle":     flatPuzzle,
			"difficulty": difficulty,
		})
	})

	// Validate a puzzle for conflicts
	app.Post("/api/validate", func(c *fiber.Ctx) error {
		var req struct {
			Grid []int `json:"grid"`
		}

		if err := c.BodyParser(&req); err != nil {
			return c.Status(400).JSON(fiber.Map{"error": "invalid request"})
		}

		if len(req.Grid) != N*N {
			return c.Status(422).JSON(fiber.Map{"error": "grid must have 81 elements"})
		}

		board := flatToBoard(req.Grid)
		conflicts := getConflicts(&board)

		return c.JSON(fiber.Map{
			"isValid":   len(conflicts) == 0,
			"conflicts": conflicts,
		})
	})

	// Solve a puzzle
	app.Post("/api/solve", func(c *fiber.Ctx) error {
		var req struct {
			Grid []int `json:"grid"`
		}

		if err := c.BodyParser(&req); err != nil {
			return c.Status(400).JSON(fiber.Map{"error": "invalid request"})
		}

		if len(req.Grid) != N*N {
			return c.Status(422).JSON(fiber.Map{"error": "grid must have 81 elements"})
		}

		board := flatToBoard(req.Grid)
		originalBoard := copyBoard(board)

		// Try to solve using deterministic solver
		if solveDeterministic(&board) {
			solution := boardToFlat(board)

			// Generate simple steps: for each position that was 0 in input, record the solved value
			steps := make([]fiber.Map, 0)
			for i := 0; i < N*N; i++ {
				if originalBoard[i/N][i%N] == EMPTY && solution[i] != EMPTY {
					steps = append(steps, fiber.Map{
						"index": i,
						"value": solution[i],
					})
				}
			}

			return c.JSON(fiber.Map{
				"solution":   solution,
				"steps":      steps,
				"isSolvable": true,
			})
		}

		// Unsolvable
		return c.JSON(fiber.Map{
			"solution":   nil,
			"steps":      []fiber.Map{},
			"isSolvable": false,
		})
	})

	log.Println("Sudoku API running on http://localhost:3000")
	log.Fatal(app.Listen(":3000"))
}
