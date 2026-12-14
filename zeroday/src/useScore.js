import { scores } from "./scores";
import { useEffect, useState } from "react";

export function useScore({ runId, playerName, points, totalTime }) {
  const [status, setStatus] = useState("saving");
  useEffect(() => {
    if (!runId || status !== "saving") return;
    let active = true;
    // Defer until React has finished mounting the results screen.
    const timer = setTimeout(() => {
      scores({ runId, playerName, points, totalTime }).then(() => {
        if (active) setStatus("saved");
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
