import { useEffect, useRef, useState } from "react";
import { planGlitches, warning } from "./glitches";

export function useGlitches(question, log) {
  const [event, setEvent] = useState(null);
  const [spent, setSpent] = useState(false);
  const previous = useRef(null);
  const running = event?.question === question ? event : null;

  useEffect(() => {
    setEvent(null);
    setSpent(false);
    if (!question) return;
    const timers = [];
    for (const effect of planGlitches(question.category, previous.current)) {
      const details = { ...effect, question, seed: Math.floor(Math.random() * 100) };
      timers.push(setTimeout(() => {
        setEvent({ ...details, pending: true });
      }, effect.at));
      timers.push(setTimeout(() => {
        previous.current = effect.name;
        const entry = { name: effect.name, time: new Date().toLocaleTimeString() };
        log(history => [entry, ...history]);
        setEvent(details);
      }, effect.at + warning));
      timers.push(setTimeout(() => setEvent(null), effect.at + warning + effect.duration));
    }
    return () => timers.forEach(clearTimeout);
  }, [question, log]);

  const canClear = Boolean(running && !running.pending && !spent);
  useEffect(() => {
    if (!canClear) return;
    function onKey(e) {
      if (e.key.toLowerCase() === "x" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        setEvent(null);
        setSpent(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canClear]);

  return { running, spent, canClear, clear() {
    if (canClear) {
      setEvent(null);
      setSpent(true);
    }
  } };
}
