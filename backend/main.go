package main

import (
	"log"
	"math/rand"
	"time"

	"github.com/gofiber/fiber/v2"
)

func main() {
	rand.Seed(time.Now().UnixNano())

	app := fiber.New()

	app.Get("/api/sudoku", func(c *fiber.Ctx) error {
		difficulty := c.Query("difficulty", "easy")

		if _, ok := difficultyClues[difficulty]; !ok {
			return c.Status(400).JSON(fiber.Map{
				"error": "invalid difficulty",
			})
		}

		board := GenerateSudoku(difficulty)

		return c.JSON(fiber.Map{
			"difficulty": difficulty,
			"grid":       board,
		})
	})

	log.Println("Sudoku API running on http://localhost:3000")
	log.Fatal(app.Listen(":3000"))
}
