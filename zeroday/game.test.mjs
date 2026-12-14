import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { installLeaderboard } from "./leaderboard.js";
import { buildDeck, loadDeck, penaltyQuestion } from "./src/data/questions.js";

test("offline deck, answer keys and four unique penalties", async t => {
  t.mock.method(globalThis, "fetch", async () => { throw Error("offline"); });
  const controller = new AbortController();
  let deck;
  await loadDeck(d => { deck = d; controller.abort(); }, assert.fail, controller.signal);
  assert.deepEqual([5, 10, 20, 30].map(p => deck.filter(q => q.points === p).length), [20, 10, 5, 3]);
  for (let i = 0; i < 4; i++) deck.push(penaltyQuestion(deck));
  assert.equal(new Set(deck.map(q => q.id)).size, 42);
  for (const q of deck) {
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.options.includes(q.correct));
  }
});

test("live tiers preserve correct answers and remove duplicate prompts", () => {
  const row = { question: "Test?", difficulty: "medium", options: ["a","b","c","d"], answer: 2 };
  const deck = buildDeck([], [row, row]);
  assert.equal(deck.length, 38);
  assert.equal(deck[30].correct, "c");
  assert.equal(deck[30].category, "Moderate");
  assert.equal(deck.filter(q => q.question === row.question).length, 1);
});

test("SQLite validates, deduplicates, persists and ranks the fastest ten high scores", async t => {
  const dir = mkdtempSync(join(tmpdir(), "zeroday-"));
  let server;
  async function start() {
    server = createServer();
    installLeaderboard({ httpServer: server, middlewares: {
      use(path, handler) { server.on("request", handler); }
    } }, join(dir, "test.sqlite"));
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    return "http://127.0.0.1:" + server.address().port + "/api/leaderboard";
  }
  const close = () => new Promise(resolve => server.close(resolve));
  t.after(async () => {
    await close();
    rmSync(dir, { recursive: true });
  });
  let url = await start();
  const post = body => fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  });
  const score = { runId: crypto.randomUUID(), playerName: "Ada", points: 100, totalTime: 4 };
  assert.equal((await post({ ...score, points: -5 })).status, 400);
  for (let i = 0; i < 2; i++) assert.equal((await post(score)).status, 204);
  for (let i = 12; i > 0; i--) await post({ ...score, runId: crypto.randomUUID(), points: 50, totalTime: i });
  await close();
  url = await start();
  const rows = await (await fetch(url)).json();
  assert.deepEqual(rows.map(row => row.total_time), [4,1,2,3,4,5,6,7,8,9]);
});

import { names, planGlitches, warning } from "./src/glitches.js";

test("hard glitches are distinct, spaced apart and leave time to recover", () => {
  for (const previous of names) {
    const plan = planGlitches("Hard", previous);
    assert.equal(new Set(plan.map(e => e.name)).size, 3);
    let end = 0;
    for (const event of plan) {
      assert.notEqual(event.name, previous);
      assert.ok(event.at >= end + 1000);
      end = event.at + warning + event.duration;
    }
    assert.ok(end < 25000);
  }
});

test("a rate limit stops subsequent requests and keeps the deck playable", async t => {
  const quiz = await import("./src/data/questions.js?rateLimit");
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response("", { status: 429 }));
  for (let i = 0; i < 2; i++) {
    await quiz.loadDeck(deck => assert.equal(deck.length, 38), assert.fail, new AbortController().signal);
  }
  assert.equal(fetch.mock.callCount(), 1);
});
