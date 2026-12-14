import { useEffect, useRef } from "react";

export default function GlitchOverlay() {
  const video = useRef(null);
  useEffect(() => {
    const element = video.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function sync() {
      if (document.hidden || motion.matches) element.pause();
      else element.play().catch(() => {});
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
    };
  }, []);
  return (
    <video ref={video} loop muted playsInline preload="none" aria-hidden="true"
      className="fixed inset-0 w-full h-full object-cover pointer-events-none z-50 mix-blend-screen opacity-30 motion-reduce:hidden"
      src="/videos/glitch.mp4" />
  );
}
