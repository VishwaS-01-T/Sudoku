
import React, { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import confetti from "canvas-confetti";
import { formatTime } from "../hooks/useTimer";

export default function WinModal({ isOpen, onClose, onNewGame, stats }) {
	const confettiFired = useRef(false);

	useEffect(() => {
		if (isOpen && !confettiFired.current) {
			confettiFired.current = true;
			confetti({
				particleCount: 150,
				spread: 80,
				origin: { y: 0.6 },
			});
		}
		if (!isOpen) {
			confettiFired.current = false;
		}
	}, [isOpen]);

	if (!isOpen) return null;

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
			<div className="bg-white dark:bg-gray-900 rounded-lg shadow-lg p-6 w-full max-w-md mx-2 relative">
				<button
					className="absolute top-2 right-2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 text-xl"
					onClick={onClose}
					aria-label="Close"
				>
					&times;
				</button>
				<h2 className="text-2xl font-bold text-center mb-4 text-sudoku-accent dark:text-sudoku-accent-dark">Congratulations!</h2>
				<div className="flex flex-col gap-2 mb-4">
					<div className="flex justify-between">
						<span className="font-medium">Time:</span>
						<span>{formatTime(stats.time)}</span>
					</div>
					<div className="flex justify-between">
						<span className="font-medium">Difficulty:</span>
						<span className="capitalize">{stats.difficulty}</span>
					</div>
					<div className="flex justify-between">
						<span className="font-medium">Hints Used:</span>
						<span>{stats.hints}</span>
					</div>
					<div className="flex justify-between">
						<span className="font-medium">Mistakes:</span>
						<span>{stats.mistakes}</span>
					</div>
					<div className="flex justify-between text-lg font-semibold mt-2">
						<span>Score:</span>
						<span>{stats.score}</span>
					</div>
				</div>
				<div className="flex gap-4 mt-6 justify-center">
					<button
						className="px-4 py-2 rounded bg-sudoku-accent dark:bg-sudoku-accent-dark text-white font-semibold hover:bg-sudoku-accent-hover dark:hover:bg-sudoku-accent-hover-dark transition"
						onClick={onNewGame}
					>
						New Game
					</button>
					<button
						className="px-4 py-2 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-semibold hover:bg-gray-100 dark:hover:bg-gray-700 transition"
						onClick={onClose}
					>
						Close
					</button>
				</div>
			</div>
		</div>
	);
}

WinModal.propTypes = {
	isOpen: PropTypes.bool.isRequired,
	onClose: PropTypes.func.isRequired,
	onNewGame: PropTypes.func.isRequired,
	stats: PropTypes.shape({
		time: PropTypes.number.isRequired,
		difficulty: PropTypes.string.isRequired,
		hints: PropTypes.number.isRequired,
		mistakes: PropTypes.number.isRequired,
		score: PropTypes.number.isRequired,
	}).isRequired,
};
