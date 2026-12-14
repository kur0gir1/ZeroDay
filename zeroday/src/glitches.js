import { shuffle } from "./data/questions.js";

export const effects = {
  screenBlackout: [2000, "Signal lost"],
  glitchedAnswers: [3200, "Text partially scrambled"],
  timerTampering: [3000, "Clock running at 2x"],
  inputDelay: [4500, "Input buffered for 400 ms"],
  flickeringUI: [3500, "Signal interference"],
  questionSwap: [2400, "Decoy question"],
  answerShuffle: [4000, "Answers shuffled"],
  reverseControls: [4000, "Answer order reversed"],
  phantomClick: [3500, "Fake selection"],
  screenFlip: [2500, "Display mirrored"],
  inputLock: [1800, "Controls locked"],
  fakeProgress: [4000, "False progress reading"],
  fontCorruption: [3500, "Font corrupted"],
  colorInversion: [3500, "Colors inverted"],
  answerDisappear: [2200, "Answers hidden"],
};

export const names = Object.keys(effects);
export const warning = 1200;

export function planGlitches(category, previous) {
  const [count, chance] = {
    General: [2, 0.4], Easy: [2, 0.6], Moderate: [3, 0.75], Hard: [3, 1],
  }[category];
  const pool = shuffle(names.filter(name => name !== previous));
  return [3000, 10500, 18000].slice(0, count).flatMap(at => {
    if (Math.random() >= chance) return [];
    const name = pool.pop();
    const [duration, label] = effects[name];
    return [{ at, name, duration, label }];
  });
}
