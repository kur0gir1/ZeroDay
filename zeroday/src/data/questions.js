import general from "./general.json" with { type: "json" };
import easy from "./easy.json" with { type: "json" };
import moderate from "./moderate.json" with { type: "json" };
import hard from "./hard.json" with { type: "json" };

export function shuffle(values) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const target = 38;

let nextRequest = 0;
let warmup;
const pools = new Map();

function cooldown() {
  try {
    return Math.max(nextRequest, Number(localStorage.getItem("zeroday.nextTrivia")) || 0);
  } catch {
    return nextRequest;
  }
}

function pause(ms) {
  nextRequest = Date.now() + ms;
  try { localStorage.setItem("zeroday.nextTrivia", String(nextRequest)); }
  catch { /* Private storage may be unavailable. */ }
}

async function request(category, amount) {
  const cached = pools.get(category);
  if (cached?.expires > Date.now()) return cached.rows;
  const delay = cooldown() - Date.now();
  if (delay > 0) {
    if (category === 9 || delay > 8500) return cached?.rows ?? [];
    await new Promise(resolve => setTimeout(resolve, delay));
    if (cooldown() > Date.now()) return cached?.rows ?? [];
  }
  pause(8000);
  try {
    const response = await fetch(
      `https://opentdb.com/api.php?amount=${amount}&category=${category}&type=multiple&encode=url3986`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (response.status === 429) {
      pause(Math.max(60, Number(response.headers.get("Retry-After")) || 0) * 1000);
      return cached?.rows ?? [];
    }
    pause(8000);
    if (!response.ok) return cached?.rows ?? [];
    const data = await response.json();
    if (data.response_code === 5) pause(60000);
    if (data.response_code !== 0 || !Array.isArray(data.results)) return [];
    const rows = data.results.flatMap(row => {
      try {
        const fields = [row.question, row.correct_answer, ...row.incorrect_answers];
        if (fields.length !== 5 || fields.some(x => typeof x !== "string" || !x.trim())) return [];
        const [question, ...options] = fields.map(x => decodeURIComponent(x).trim());
        if (!question || options.some(x => !x) || new Set(options).size !== 4) return [];
        return [{ question, options, answer: 0, difficulty: row.difficulty }];
      } catch {
        return [];
      }
    });
    if (rows.length) pools.set(category, { rows, expires: Date.now() + 300000 });
    return rows;
  } catch {
    return cached?.rows ?? [];
  }
}

export function preloadGeneral() {
  warmup ??= request(9, 30);
  return warmup;
}

function tier(local, live, count, limit = count) {
  const { category, points } = local[0];
  const seen = new Set();
  const result = [];
  for (const row of [...shuffle(live), ...shuffle(local)]) {
    if (result.length === count) break;
    if (row.difficulty && result.length >= limit) continue;
    const id = category + "-" + row.question.toLowerCase().replace(/\s+/g, " ");
    if (seen.has(id)) continue;
    seen.add(id);
    result.push({ id, category, points, question: row.question,
      options: shuffle(row.options), correct: row.options[row.answer] });
  }
  return result;
}

export function buildDeck(trivia, computers = []) {
  const byLevel = level => computers.filter(q => q.difficulty === level);
  return [
    ...tier(general, trivia, 20),
    ...tier(easy, byLevel("easy"), 10),
    ...tier(moderate, byLevel("medium"), 5),
    ...tier(hard, byLevel("hard"), 3, 1),
  ];
}

export async function loadDeck(onReady, onTech, signal) {
  const generalPool = preloadGeneral();
  const trivia = await generalPool;
  if (signal.aborted) return;
  warmup = undefined;
  onReady(buildDeck(trivia));
  if (signal.aborted) return;
  const computers = await request(18, 40);
  if (!signal.aborted && computers.length) onTech(buildDeck([], computers).slice(20));
}

export function penaltyQuestion(deck) {
  const used = new Set(deck.map(q => q.id));
  return tier(hard, [], hard.length).find(q => !used.has(q.id));
}
