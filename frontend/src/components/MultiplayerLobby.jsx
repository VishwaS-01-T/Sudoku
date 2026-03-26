// FILE: frontend/src/components/MultiplayerLobby.jsx
import React, { useState, useRef } from "react";
import PropTypes from "prop-types";
import { useMultiplayer } from "../hooks/useMultiplayer";

export default function MultiplayerLobby({ onStart }) {
  const [view, setView] = useState("home"); // home | create | join
  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState("");
  const [copySuccess, setCopySuccess] = useState(false);
  const { createRoom, joinRoom, roomCode, connected, disconnect } = useMultiplayer();
  const wsRef = useRef(null);

  // Listen for start message
  React.useEffect(() => {
    if (!connected) return;
    if (!wsRef.current) {
      wsRef.current = true;
      // Listen for start message via joinRoom's ws.onmessage
      // But useMultiplayer handles this internally, so parent should handle onStart
    }
  }, [connected, onStart]);

  // Handle create room
  const handleCreate = async () => {
    try {
      const { puzzle, solution } = await createRoom();
      setView("create");
      // Wait for opponent to join, handled by parent via onStart
    } catch {
      setJoinError("Failed to create room");
    }
  };

  // Handle join room
  const handleJoin = () => {
    if (!joinCode.trim()) return;
    setJoinError("");
    try {
      joinRoom(joinCode.trim().toUpperCase());
      setView("join");
    } catch {
      setJoinError("Failed to join room");
    }
  };

  // Copy room code
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 1500);
    } catch {}
  };

  // Reset lobby
  const handleBack = () => {
    disconnect();
    setView("home");
    setJoinCode("");
    setJoinError("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow-lg p-6 w-full max-w-md mx-2 relative">
        {view !== "home" && (
          <button
            className="absolute top-2 left-2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 text-xl"
            onClick={handleBack}
            aria-label="Back"
          >
            &#8592;
          </button>
        )}
        <h2 className="text-2xl font-bold text-center mb-4 text-sudoku-accent dark:text-sudoku-accent-dark">Multiplayer</h2>
        {view === "home" && (
          <div className="flex flex-col gap-4 items-center">
            <button
              className="w-full px-4 py-2 rounded bg-sudoku-accent dark:bg-sudoku-accent-dark text-white font-semibold hover:bg-sudoku-accent-hover dark:hover:bg-sudoku-accent-hover-dark transition"
              onClick={handleCreate}
            >
              Create Room
            </button>
            <button
              className="w-full px-4 py-2 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-semibold hover:bg-gray-100 dark:hover:bg-gray-700 transition"
              onClick={() => setView("join")}
            >
              Join Room
            </button>
          </div>
        )}
        {view === "create" && (
          <div className="flex flex-col items-center gap-4 mt-4">
            <div className="text-lg font-semibold">Room Code:</div>
            <div className="text-3xl font-mono tracking-widest bg-gray-100 dark:bg-gray-800 px-6 py-2 rounded select-all">
              {roomCode}
            </div>
            <button
              className="px-3 py-1 rounded bg-sudoku-accent dark:bg-sudoku-accent-dark text-white font-semibold hover:bg-sudoku-accent-hover dark:hover:bg-sudoku-accent-hover-dark transition"
              onClick={handleCopy}
            >
              {copySuccess ? "Copied!" : "Copy"}
            </button>
            <div className="text-gray-500 dark:text-gray-400 mt-2">Waiting for opponent...</div>
          </div>
        )}
        {view === "join" && (
          <div className="flex flex-col items-center gap-4 mt-4">
            <input
              className="w-full px-4 py-2 rounded border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-mono text-xl tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-sudoku-accent"
              placeholder="Enter Room Code"
              value={joinCode}
              onChange={e => setJoinCode(e.target.value.toUpperCase())}
              maxLength={6}
              autoFocus
            />
            <button
              className="w-full px-4 py-2 rounded bg-sudoku-accent dark:bg-sudoku-accent-dark text-white font-semibold hover:bg-sudoku-accent-hover dark:hover:bg-sudoku-accent-hover-dark transition"
              onClick={handleJoin}
            >
              Join Room
            </button>
            {joinError && <div className="text-red-500 text-sm mt-2">{joinError}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

MultiplayerLobby.propTypes = {
  onStart: PropTypes.func.isRequired,
};
