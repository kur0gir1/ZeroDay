import { useEffect, useState } from "react";

export function useScore({ runId, playerName, points, totalTime }) {
  const [status, setStatus] = useState("saving");
  useEffect(() => {
    if (!runId || status !== "saving") return;
    let active = true;
    // Defer until React has finished mounting the results screen.
    const timer = setTimeout(() => {
      fetch("/api/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runId, playerName, points, totalTime }),
        signal: AbortSignal.timeout(5000),
      }).then(response => {
        if (active) setStatus(response.ok ? "saved" : "failed");
      }).catch(() => {
        if (active) setStatus("failed");
      });
    }, 0);
    return () => {
      clearTimeout(timer);
      active = false;
    };
  }, [runId, playerName, points, totalTime, status]);
  return [runId ? status : "idle", () => setStatus("saving")];
}
