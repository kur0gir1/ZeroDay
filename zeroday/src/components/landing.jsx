import { useNavigate } from "react-router-dom";

export default function Landing() {
  const navigate = useNavigate();
  return (
    <>
      <div className="bg-black text-lime-400 min-h-screen w-full flex flex-col justify-center items-center px-4">
        {/* Header */}
        <h1 className="text-5xl sm:text-6xl font-monoska glitch select-none mb-4">
          ZeroDay
        </h1>

        {/* Tagline */}
        <p className="text-base sm:text-xl font-reno text-lime-300 mb-8 sm:mb-12 max-w-xl text-center">
          Beat the system before it beats you.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 max-w-full">
          {/* Start Button */}
          <button
            onClick={() => navigate("/rules")}
            className="border border-lime-400 rounded px-8 py-3 text-lg font-monoska hover:bg-lime-600 hover:text-black transition-colors duration-300"
          >
            Start Breach
          </button>

          {/* Leaderboards */}
          <button
            onClick={() => navigate("/leaderboards")}
            className="border border-lime-400 rounded px-8 py-3 text-lg font-monoska hover:bg-lime-600 hover:text-black transition-colors duration-300"
          >
            View Leaderboards
          </button>
        </div>
        {/* Footer */}
        <footer className="text-xs text-lime-700 text-center mt-8 sm:mt-16 select-none">
          ZeroDay &mdash; v1.2.0 &mdash; Cyber Ops Initiated
        </footer>
      </div>
    </>
  );
}
