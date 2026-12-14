import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";

export function installLeaderboard(server, file = ".local/leaderboard.sqlite") {
  if (file === ".local/leaderboard.sqlite") mkdirSync(".local", { recursive: true });
  const db = new DatabaseSync(file);
  server.httpServer?.once("close", () => db.close());
  db.exec(`
    CREATE TABLE IF NOT EXISTS scores (
      run_id TEXT PRIMARY KEY, player_name TEXT NOT NULL,
      points INTEGER NOT NULL, total_time INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS ranking ON scores(points DESC, total_time);
  `);
  const top = db.prepare(`SELECT player_name, points, total_time FROM scores
    ORDER BY points DESC, total_time, rowid LIMIT 10`);
  const insert = db.prepare("INSERT OR IGNORE INTO scores VALUES (?, ?, ?, ?)");

  server.middlewares.use("/api/leaderboard", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    const send = (status, data) => {
      res.statusCode = status;
      res.end(JSON.stringify(data));
    };
    try {
      if (req.method === "GET") return send(200, top.all());
      if (req.method !== "POST") return send(405);
      if (req.headers["content-type"] !== "application/json") return send(415);
      let body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 1024) return send(413);
      }
      const { runId, playerName, points, totalTime } = JSON.parse(body) ?? {};
      if (typeof runId !== "string" || !/^[a-f0-9-]{36}$/i.test(runId) ||
          typeof playerName !== "string" || !playerName.trim() || playerName.length > 32 ||
          !Number.isInteger(points) || points < 0 || points > 490 || points % 5 ||
          !Number.isSafeInteger(totalTime) || totalTime < 0) return send(400);
      insert.run(runId, playerName.trim(), points, totalTime);
      send(204);
    } catch (error) {
      send(error instanceof SyntaxError ? 400 : 500);
    }
  });
}
