import React, { useState, useEffect, useRef } from "react";
import SyntaxHighlighter from "react-syntax-highlighter/dist/esm/prism-light";
import javascript from "react-syntax-highlighter/dist/esm/languages/prism/javascript";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import { usePlayer } from "../context/playerContext";
import { useNavigate } from "react-router-dom";
import { loadDeck, penaltyQuestion, target } from "../data/questions";

SyntaxHighlighter.registerLanguage("javascript", javascript);

import { useGlitches } from "../useGlitches";
import { warning } from "../glitches";

export default function Game() {
  const navigate = useNavigate();
  const context = usePlayer();
  const playerName = context?.playerName || "HackerMans";
  // Use context for all game state
  const {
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
    setRunId,
    setPlayerName,
    setTotalTime,
  } = context;

  const [timeLeft, setTimeLeft] = useState(30);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [isAnswerCorrect, setIsAnswerCorrect] = useState(null);
  const [hasTimedOut, setHasTimedOut] = useState(false);
  const [flashRed, setFlashRed] = useState(false);
  const [displayText, setDisplayText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [showGlitchLog, setShowGlitchLog] = useState(false);

  const questionRef = useRef(null);
  const active = useRef(null);
  const clock = useRef(null);
  const [buffered, setBuffered] = useState(null);
  const [ready, setReady] = useState(false);
  const currentQuestion = ready ? allQuestions[currentQuestionIndex] : null;

  const accepting = !hasTimedOut && selectedAnswer === null && buffered === null;
  const { running, spent, canClear, clear } = useGlitches(
    accepting ? currentQuestion : null, setGlitchHistory
  );
  const effect = running?.pending ? null : running?.name;
  const seed = running?.seed ?? 0;
  const isTimerTampered = effect === "timerTampering";
  const areAnswersGlitched = effect === "glitchedAnswers";
  const isFakeProgress = effect === "fakeProgress";
  const areUIElementsFlickering = effect === "flickeringUI";
  const blocked = ["screenBlackout", "questionSwap", "inputLock", "answerDisappear"].includes(effect);
  const options = currentQuestion?.options ?? [];
  const offset = 1 + seed % 3;
  const order = effect === "answerShuffle"
    ? [...options.slice(offset), ...options.slice(0, offset)]
    : effect === "reverseControls" ? [...options].reverse() : options;

  useEffect(() => {
    const controller = new AbortController();
    setRunId(crypto.randomUUID());
    setPlayerName(playerName);
    setPoints(0);
    setHealth(100);
    setGlitchHistory([]);
    setCorrectAnswers(0);
    setTotalTime(0);
    loadDeck(questions => {
      setAllQuestions(questions);
      setReady(true);
    }, tech => {
      // Only replace the untouched technical rounds.
      setAllQuestions(deck => [...deck.slice(0, 20), ...tech, ...deck.slice(target)]);
    }, controller.signal);
    return () => controller.abort();
  }, [playerName, setPlayerName, setRunId, setPoints, setHealth, setGlitchHistory,
      setCorrectAnswers, setTotalTime, setAllQuestions]);

  useEffect(() => {
    if (!ready) return;
    const start = Date.now();
    clock.current = setInterval(() => setTotalTime(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(clock.current);
  }, [ready, setTotalTime]);

  useEffect(() => {
    if (!currentQuestion) return;
    active.current = currentQuestion;
    questionRef.current?.focus();
    setTimeLeft(30);
    return () => { active.current = null; };
  }, [currentQuestion]);

  useEffect(() => {
    if (!currentQuestion || !accepting || blocked) return;
    const timer = setInterval(() => {
      const step = isTimerTampered ? 2 : 1;
      setTimeLeft(prev => Math.max(0, prev - step));
    }, 1000);
    return () => clearInterval(timer);
  }, [currentQuestion, accepting, blocked, isTimerTampered]);

  useEffect(() => {
    if (timeLeft === 0 && !hasTimedOut) {
      setHasTimedOut(true);
      finishAnswer(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, hasTimedOut]);

  useEffect(() => {
    if (ready && health === 0) {
      clearInterval(clock.current);
      navigate("/gameOver");
    }
  }, [ready, health, navigate]);

  // --- MILESTONES ---
  const milestones = [25, 50, 75, 100];
  const progressPercent = (correctAnswers / target) * 100;
  const reachedMilestone = milestones.find(
    (m) => progressPercent >= m && progressPercent - 100 / target < m
  );
  const [milestoneMsg, setMilestoneMsg] = useState("");
  useEffect(() => {
    if (reachedMilestone) {
      setMilestoneMsg(`Milestone reached: ${reachedMilestone}%!`);
      setTimeout(() => setMilestoneMsg(""), 2000);
    }
  }, [reachedMilestone]);

  const finishAnswer = (correct) => {
    if (active.current !== currentQuestion) return;
    active.current = null;
    if (correct) {
      setPoints(prev => prev + currentQuestion.points);
      setCorrectAnswers(prev => prev + 1);
    } else {
      setHealth(prev => Math.max(0, prev - 20));
      if (health <= 20) return;
      setFlashRed(true);
      setTimeout(() => setFlashRed(false), 500);
      const extra = penaltyQuestion(allQuestions);
      if (extra) setAllQuestions(prev => [...prev, extra]);
    }
  };

  const handleAnswerSelection = (answer) => {
    if (active.current !== currentQuestion) return;
    const correct = answer === currentQuestion.correct;
    setSelectedAnswer(answer);
    setIsAnswerCorrect(correct);
    finishAnswer(correct);
  };

  useEffect(() => {
    if ((!hasTimedOut && selectedAnswer === null) || !health) return;
    const timer = setTimeout(() => {
      if (currentQuestionIndex + 1 >= allQuestions.length) {
        clearInterval(clock.current);
        navigate("/gameComplete");
        return;
      }
      setBuffered(null);
      setSelectedAnswer(null);
      setIsAnswerCorrect(null);
      setTimeLeft(30);
      setHasTimedOut(false);
      setCurrentQuestionIndex(prev => prev + 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [hasTimedOut, selectedAnswer, health, currentQuestionIndex, allQuestions.length, navigate]);

  useEffect(() => {
    if (buffered === null) return;
    const timer = setTimeout(() => handleAnswerSelection(buffered), 400);
    return () => clearTimeout(timer);
    // Resolve only the first buffered click for this question.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buffered, currentQuestion]);

  function scrambleText(text) {
    return Array.from(text, (char, i) =>
      (i + seed) % 5 === 0 && /[a-z]/i.test(char) ? "#" : char
    ).join("");
  }

  useEffect(() => {
    if (!currentQuestion) return;
    setDisplayText("");
    setIsTyping(true);
    const text = currentQuestion.question;
    if (text.includes("```js")) {
      setIsTyping(false);
      return;
    }
    let index = 0;
    let typingInterval = setInterval(() => {
      if (index <= text.length) {
        setDisplayText(text.slice(0, index));
        index++;
      } else {
        clearInterval(typingInterval);
        setIsTyping(false);
      }
    }, 20);
    return () => clearInterval(typingInterval);
  }, [currentQuestion]);

  if (!currentQuestion) {
    return (
      <div className="text-center text-lime-400">Loading questions...</div>
    );
  }

  return (
    <>
      {/* Main Content */}
      <div
        className={`min-h-screen bg-black text-lime-400 flex flex-col px-4 font-reno ${
          flashRed ? "bg-red-900" : ""
        }`}
      >
        {/* Progress Bar with Milestones */}
        <div className="w-full bg-black h-7 mt-2 border border-lime-400 relative">
          <div
            className={`bg-lime-600 h-full animate-pulseSlow shadow-[0_0_10px_#00ff00] transition-all duration-500 ${
              isFakeProgress ? "glitch-fake-progress" : ""
            }`}
            style={{
              width: isFakeProgress
                ? `${(seed + 43) % 100}%`
                : `${progressPercent}%`,
            }}
          />
          {/* Milestone markers */}
          {milestones.map((m) => (
            <div
              key={m}
              className="absolute top-0 left-0 h-full"
              style={{ left: `${m}%` }}
            >
              <div className="w-1 h-full bg-yellow-400 opacity-60" />
            </div>
          ))}
        </div>
        {/* Milestone message */}
        {milestoneMsg && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[9999] bg-black border-2 border-yellow-400 px-6 py-2 rounded-lg text-yellow-400 font-monoska text-lg shadow-lg animate-pulse">
            {milestoneMsg}
          </div>
        )}
        {/* Scanline animation */}
        <div className="pointer-events-none fixed top-0 left-0 w-full h-full z-40 opacity-10 bg-[repeating-linear-gradient(180deg,transparent,transparent_2px,rgba(0,255,0,0.05)_3px)] animate-scanline" />

        {/* Glitching header with timer and circular timer side by side */}
        <div
          className={`signal-header flex flex-wrap gap-2 justify-between items-center p-4 border-b-2 border-lime-400 ${
            areUIElementsFlickering ? "animate-pulse" : ""
          }`}
        >
          <div
            className="text-lg sm:text-2xl font-monoska"
          >
            <span className="text-xl mr-2">HACKER:</span>
            <span className="text-lime-300 font-monoska">{playerName}</span>
          </div>
          <div className="flex items-center gap-3">
            {/* Circular Timer */}
            <svg width="40" height="40" className="-rotate-90">
              <circle
                cx="20"
                cy="20"
                r="18"
                stroke="#222"
                strokeWidth="4"
                fill="none"
              />
              <circle
                cx="20"
                cy="20"
                r="18"
                stroke={
                  timeLeft < 5
                    ? "#ff0000"
                    : timeLeft < 10
                    ? "#ffae00"
                    : "#00ff00"
                }
                strokeWidth="4"
                fill="none"
                strokeDasharray={2 * Math.PI * 18}
                strokeDashoffset={2 * Math.PI * 18 * (1 - timeLeft / 30)}
                style={{ transition: "stroke-dashoffset 0.5s, stroke 0.5s" }}
              />
            </svg>
            {/* Text Timer */}
            <div
              className="text-3xl font-reno"
            >
              <span className="text-xl mr-2">TIME:</span>
              <span
                className={`${
                  timeLeft < 5 || isTimerTampered
                    ? "text-red-500"
                    : "text-lime-300"
                } ${isTimerTampered ? "animate-pulse" : ""}`}
              >
                {timeLeft}s
              </span>
            </div>
          </div>
          <div
            className="text-3xl font-reno"
          >
            <span className="text-xl mr-2">POINTS:</span>
            <span className="text-lime-300">{points}</span>
          </div>
          <div className="flex items-center sm:ml-4">
            <span className="text-xl mr-2 font-monoska">HEALTH:</span>
            <div className="w-20 sm:w-48 bg-black h-6 border border-lime-400">
              <div
                className="bg-lime-600 h-full transition-all duration-500"
                style={{ width: `${health}%` }}
              />
            </div>
            <span className="ml-2 text-xl font-reno">{health}%</span>
          </div>
        </div>
        <div className="text-right text-sm text-lime-300 mt-1">
          Breaching Progress: {Math.round(progressPercent)}%
        </div>
        <div className="signal-strip" data-phase={running ? running.pending ? "warning" : "active" : "idle"}>
          <span role="status">
            {buffered !== null ? "Sending answer..." : running
              ? (running.pending ? "Incoming / " : "Glitch / ") + running.label + (blocked ? " · Timer paused" : "")
              : spent ? "Signal restored · Patch used" : "Signal stable"}
          </span>
          <button type="button" disabled={!canClear} onClick={clear}>
            {spent ? "Patch spent" : "Patch [X]"}
          </button>
          {running && <i key={running.name + running.pending} style={{ animationDuration: (running.pending ? warning : running.duration) + "ms" }} />}
        </div>
        <div
          className="flex-grow flex items-center justify-center focus:outline-none"
          ref={questionRef}
          tabIndex={-1}
        >
          <div className="relative min-w-0 p-3 sm:p-6 border-2 border-lime-400 w-full max-w-4xl" data-effect={effect}>
            {blocked && effect !== "answerDisappear" && (
              <div className="absolute inset-0 z-20 grid place-content-center bg-black/95 text-center p-6">
                <strong className="text-amber-300 tracking-widest">{running.label.toUpperCase()}</strong>
                {effect === "questionSwap" && <p className="mt-4">{allQuestions[(currentQuestionIndex + 1) % 20].question}</p>}
              </div>
            )}
            <h4 className="text-xl mb-4 font-monoska text-lime-300 uppercase relative group overflow-hidden">
              {currentQuestion.category}
              <span className="absolute top-0 left-0 w-full h-full text-lime-500 blur-sm opacity-0 group-hover:opacity-80 group-hover:animate-glitchTransform">
                {currentQuestion.category}
              </span>
            </h4>

            {/* Render question differently if it's in the "Hard" category and contains code */}
            {currentQuestion.category === "Hard" &&
            currentQuestion.question.includes("```js") ? (
              <div className="mb-6">
                <p className="text-lg sm:text-2xl font-monoska mb-4">
                  {areAnswersGlitched
                    ? scrambleText(
                        currentQuestion.question.split("```js")[0].trim()
                      )
                    : currentQuestion.question.split("```js")[0].trim()}
                </p>
                <SyntaxHighlighter
                  language="javascript"
                  style={{
                    'pre[class*="language-"]': {
                      background: "#000000", // AMOLED black background
                      color: "#00ff00", // Bright lime text
                      fontFamily: 'Reno, "Courier New", monospace', // IDE-like font
                      fontSize: "1rem", // Standard font size
                      lineHeight: "1.5", // Standard line spacing
                      padding: "1em", // Standard padding
                      borderRadius: "0.3em", // Slightly rounded corners
                      overflowX: "auto", // Horizontal scrolling for long lines
                      boxShadow: "none", // Remove any box shadow
                      border: "none", // Remove any border
                    },
                    'code[class*="language-"]': {
                      background: "transparent", // Transparent background for inline code
                      color: "#00ff00", // Bright lime text
                      fontFamily: 'Consolas, Monaco, "Courier New", monospace',
                      fontSize: "1rem",
                      lineHeight: "1.5",
                    },
                  }}
                  customStyle={{
                    padding: "1em", // Ensure sufficient padding
                    lineHeight: "1.5", // Ensure proper line spacing
                    fontSize: "1rem", // Standard font size
                    fontFamily: 'Consolas, Monaco, "Courier New", monospace', // IDE-like font
                    backgroundColor: "#000000", // AMOLED black background
                    color: "#00ff00", // Bright lime text
                    borderRadius: "0.3em", // Slightly rounded corners
                    overflowX: "auto", // Horizontal scrolling for long lines
                    boxShadow: "none", // Remove any box shadow
                    border: "none", // Remove any border
                  }}
                >
                  {currentQuestion.question
                    .split("```js")[1]
                    .split("```")[0]
                    .trim()}
                </SyntaxHighlighter>
                <p>{currentQuestion.question.split("```")[2]?.trim()}</p>
              </div>
            ) : (
              <div className="mb-6">
                <h2 className="text-lg sm:text-2xl font-monoska text-lime-400">
                  {areAnswersGlitched ? scrambleText(displayText) : displayText}
                  {isTyping && (
                    <span className="border-r-4 border-lime-400 animate-cursor ml-1">
                      &nbsp;
                    </span>
                  )}
                </h2>
              </div>
            )}
            {/* Answer Options */}
            <div className="grid grid-cols-1 gap-4 mt-6">
              {order.map((option, index) => (
                  <motion.button
                    key={option}
                    data-decoy={effect === "phantomClick" && index === seed % 4}
                    className={`p-4 border border-lime-400 text-left hover:bg-lime-900 hover:text-black transition-colors font-reno ${
                      selectedAnswer === option
                        ? isAnswerCorrect
                          ? "bg-green-500 border-4 border-lime-300 animate-answerCorrect"
                          : "bg-red-500 animate-pulse"
                        : ""
                    } ${
                      areUIElementsFlickering ? "animate-glitchTransform" : ""
                    }`}
                    whileHover={{ scale: 1.01 }}
                    onClick={() => effect === "inputDelay" ? setBuffered(option) : handleAnswerSelection(option)}
                    disabled={!accepting || blocked}
                  >
                    {areAnswersGlitched ? scrambleText(option) : option}
                  </motion.button>
                ))}
            </div>
          </div>
        </div>
        {/* Glitch History Log - moved to bottom right */}
        <div className="sticky bottom-2 self-end mt-3 z-[9999] text-right">
          <button
            onClick={() => setShowGlitchLog((v) => !v)}
            className="bg-black border border-lime-400 px-2 py-1 rounded text-lime-400 text-xs mb-1"
          >
            {showGlitchLog ? "Hide" : "Show"} Glitch Log
          </button>
          {showGlitchLog && (
            <div className="bg-black border border-lime-400 rounded p-2 w-56 max-h-48 overflow-y-auto text-xs font-monoska text-lime-300">
              <div className="mb-1 font-bold text-lime-400">
                Recent Glitches
              </div>
              {glitchHistory.length === 0 && (
                <div className="text-gray-500">No glitches yet.</div>
              )}
              {glitchHistory.slice(0, 5).map((g, i) => (
                <div key={i} className="mb-1">
                  [{g.time}] {g.name.replace(/([A-Z])/g, " $1").toUpperCase()}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
