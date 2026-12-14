import { createContext, useContext, useState } from "react";

const PlayerContext = createContext();

export function PlayerProvider({ children }) {
  const [playerName, setPlayerName] = useState("");
  const [runId, setRunId] = useState(null);
  const [points, setPoints] = useState(0);
  const [health, setHealth] = useState(100);
  const [glitchHistory, setGlitchHistory] = useState([]);
  const [allQuestions, setAllQuestions] = useState([]);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [totalTime, setTotalTime] = useState(0);

  const resetPlayer = () => {
    setRunId(null);
    setTotalTime(0);
    setPlayerName("");
    setPoints(0);
    setHealth(100);
    setGlitchHistory([]);
    setAllQuestions([]);
    setCorrectAnswers(0);
  }

  return (
    <PlayerContext.Provider
      value={{
        runId, setRunId,
        playerName,
        setPlayerName,
        points,
        setPoints,
        health,
        setHealth,
        glitchHistory,
        setGlitchHistory,
        allQuestions,
        setAllQuestions,
        correctAnswers,
        setCorrectAnswers,
        resetPlayer,
        totalTime,
        setTotalTime
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePlayer() {
  return useContext(PlayerContext);
}