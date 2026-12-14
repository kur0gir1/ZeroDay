# ZeroDay

Use Node 22.13+ with built-in SQLite. From this directory run `npm ci` and
`npm run dev`. For a local build run `npm run build` followed by `npm run preview`.
Both servers use the same local file, `.local/leaderboard.sqlite`. Static hosts serve storage.json in browser mode. Each browser stores its
own top ten as a SQLite database in localStorage using sql.js. Clearing site
data removes that board. Serve the entire dist folder including the WASM file
and configure SPA fallback to index.html for client routes. Scores are client-reported and
intended for local play. No account, API key or database setup is required.

A run starts with 20 General questions. While you play, the game fetches
computer trivia for 10 Easy, 5 Moderate and 3 Hard slots. At least two Hard
slots use original ZeroDay puzzles. Unavailable slots use the local banks.
Each mistake costs 20 health and adds a Hard question if you survive.

Live questions come from [Open Trivia DB](https://opentdb.com/) under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
The game decodes the text, shuffles answers and assigns tiers and points.

Run `node --test` and `npm run lint` to check changes.
