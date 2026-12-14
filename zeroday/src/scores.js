let mode;
export function storageMode() {
  mode ??= fetch("/storage.json", { cache: "no-store" })
    .then(response => response.json())
    .then(config => config.mode === "server" ? "server" : "browser")
    .catch(() => "browser");
  return mode;
}

export async function scores(entry) {
  if (await storageMode() === "browser") {
    const { browserScores } = await import("./browserScores");
    return browserScores(entry);
  }
  const response = await fetch("/api/leaderboard", {
    signal: AbortSignal.timeout(5000),
    ...(entry && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
    }),
  });
  if (!response.ok) throw new Error("Leaderboard unavailable");
  if (!entry) return response.json();
}
