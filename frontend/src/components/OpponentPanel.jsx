// FILE: frontend/src/components/OpponentPanel.jsx
import React from "react";
import PropTypes from "prop-types";

export default function OpponentPanel({ progress, opponentWon, disconnected }) {
  let status = `${progress}% complete`;
  let statusClass = "text-gray-700 dark:text-gray-200";
  if (opponentWon) {
    status = "Opponent solved it! 😔";
    statusClass = "text-red-600 dark:text-red-400 font-semibold";
  } else if (disconnected) {
    status = "Opponent disconnected";
    statusClass = "text-yellow-600 dark:text-yellow-400 font-semibold";
  }

  return (
    <div className="w-full bg-gray-100 dark:bg-gray-800 rounded p-3 mb-2 flex flex-col items-center shadow">
      <div className="w-full flex items-center mb-1">
        <span className="text-sm font-medium text-gray-500 dark:text-gray-400 mr-2">Opponent</span>
        <div className="flex-1 h-3 bg-gray-300 dark:bg-gray-700 rounded overflow-hidden">
          <div
            className="h-3 bg-sudoku-accent dark:bg-sudoku-accent-dark transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">{progress}%</span>
      </div>
      <div className={`text-xs mt-1 ${statusClass}`}>{status}</div>
    </div>
  );
}

OpponentPanel.propTypes = {
  progress: PropTypes.number.isRequired,
  opponentWon: PropTypes.bool.isRequired,
  disconnected: PropTypes.bool.isRequired,
};
