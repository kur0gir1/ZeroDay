import { useEffect } from "react";
import { preloadGeneral } from "../data/questions";
import { useNavigate } from "react-router-dom";

export default function Rules() {
  useEffect(() => { preloadGeneral(); }, []);
  const navigate = useNavigate();
  return (
    <>
      <div className="bg-black min-h-screen text-lime-400 font-reno flex flex-col items-center px-3 py-5 sm:px-6 sm:py-10">
        {/* Go Back Button */}
        <div className="self-start mb-6">
          <button
            onClick={() => navigate("/")}
            className="border border-lime-400 rounded px-6 py-2 bg-black text-lime-400 text-sm font-monoska hover:bg-lime-600 hover:text-black transition-colors duration-300"
          >
            ← Go Back
          </button>
        </div>

        {/* Rules Container */}
        <div className="w-full max-w-4xl border border-lime-400 rounded-lg p-4 sm:p-8 shadow-lg">
          {/* Header */}
          <h1 className="text-2xl sm:text-4xl font-monoska mb-6 glitch text-center">
            ZeroDay Protocol
          </h1>

          {/* Objective */}
          <section className="mb-6">
            <h2 className="text-2xl font-monoska underline">Objective</h2>
            <p className="mt-2">
              Clear 20 General, 10 Easy, 5 Moderate and 3 Hard challenges. Each tier pays 5, 10, 20 or 30 points per correct answer, respectively.
            </p>
          </section>

          {/* Rules */}
          <section className="mb-6">
            <h2 className="text-2xl font-monoska underline">Rules</h2>
            <ul className="list-disc list-inside mt-2 space-y-1">
              <li>You have a limited time per question (30 seconds).</li>
              <li>No going back once you answer. Think fast.</li>
              <li>A wrong answer or timeout costs 20 health and adds a Hard challenge.</li>
            </ul>
          </section>

          {/* Winning Conditions */}
          <section className="mb-6">
            <h2 className="text-2xl font-monoska underline">
              Winning Conditions
            </h2>
            <ul className="list-disc list-inside mt-2 space-y-1">
              <li>Finish the queue before your health hits zero.</li>
              <li>Watch for warnings. Press X or tap Patch to clear one active glitch per question. The countdown pauses while answers are locked.</li>
              <li>Highest score wins. Faster runs break ties.</li>
            </ul>
          </section>

          <p className="mt-6 text-sm">Questions adapted from <a className="underline" href="https://opentdb.com/">Open Trivia DB</a> (<a className="underline" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>) and the ZeroDay bank.</p>
          <div className="mt-10 text-center">
            <button
              onClick={() => navigate("/start")}
              className="border border-lime-400 rounded px-8 py-3 text-lg font-monoska hover:bg-lime-600 hover:text-black transition-colors duration-300"
            >
              I Understand. Proceed.
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
