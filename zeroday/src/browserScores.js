import initSqlJs from "sql.js";
import wasm from "sql.js/dist/sql-wasm.wasm?url";

const key = "zeroday.sqlite.v1";
const sqlite = initSqlJs({ locateFile: () => wasm });

export async function browserScores(entry) {
  const SQL = await sqlite;
  function access() {
    const saved = localStorage.getItem(key);
    const db = new SQL.Database(saved ? Uint8Array.from(atob(saved), c => c.charCodeAt(0)) : undefined);
    try {
      db.run(`CREATE TABLE IF NOT EXISTS scores (
        run_id TEXT PRIMARY KEY, player_name TEXT, points INTEGER, total_time INTEGER
      )`);
      const rank = "ORDER BY points DESC, total_time, rowid LIMIT 10";
      if (entry) {
        db.run("INSERT OR IGNORE INTO scores VALUES (?, ?, ?, ?)",
          [entry.runId, entry.playerName, entry.points, entry.totalTime]);
        db.run(`DELETE FROM scores WHERE rowid NOT IN (SELECT rowid FROM scores ${rank})`);
        localStorage.setItem(key, btoa(String.fromCharCode(...db.export())));
        return;
      }
      const rows = [];
      db.each(`SELECT player_name, points, total_time FROM scores ${rank}`, row => rows.push(row));
      return rows;
    } finally {
      db.close();
    }
  }
  return navigator.locks ? navigator.locks.request(key, access) : access();
}
