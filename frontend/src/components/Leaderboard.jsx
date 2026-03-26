// FILE: frontend/src/components/Leaderboard.jsx
import React, { useState } from "react";
import PropTypes from "prop-types";
import { getLeaderboard } from "../utils/storage";
import { formatTime } from "../hooks/useTimer";

const DIFFICULTIES = [
  { key: "easy", label: "Easy" },
  { key: "medium", label: "Medium" },
  { key: "hard", label: "Hard" },
  { key: "extreme", label: "Extreme" },
];

export default function Leaderboard({ isOpen, onClose }) {
  const [tab, setTab] = useState("easy");
  if (!isOpen) return null;
  const entries = getLeaderboard(tab);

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
        <h2 className="text-2xl font-bold text-center mb-4 text-sudoku-accent dark:text-sudoku-accent-dark">Leaderboard</h2>
        <div className="flex justify-center gap-2 mb-4">
          {DIFFICULTIES.map((d) => (
            <button
              key={d.key}
              className={`px-3 py-1 rounded font-semibold transition text-sm
                ${tab === d.key ? "bg-sudoku-accent dark:bg-sudoku-accent-dark text-white" : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200"}
              `}
              onClick={() => setTab(d.key)}
            >
              {d.label}
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="py-1 text-left">Rank</th>
                <th className="py-1 text-left">Time</th>
                <th className="py-1 text-left">Date</th>
              </tr>
            </thead>
            <tbody>
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={3} className="text-center py-4 text-gray-500 dark:text-gray-400">No records yet</td>
                </tr>
              ) : (
                entries.map((entry, i) => (
                  <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
                    <td className="py-1">{i + 1}</td>
                    <td className="py-1">{formatTime(entry.time)}</td>
                    <td className="py-1">{entry.date}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

Leaderboard.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};
