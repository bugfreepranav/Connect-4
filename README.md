# Connect Four (React)

Responsive 42-cell (7×6) Connect Four game built with JavaScript, React, CSS, and Node.js tooling. Supports both local 2-player matches and single-player matches against a minimax AI opponent.

## Features
- **42-cell (7×6) board** with gravity column-drop mechanics and column hover/focus previews
- **Two game modes** via `ModeSelector`:
  - **2 Players** — local turn-based play (Player 1 Red vs Player 2 Yellow)
  - **vs AI** — single-player mode against the built-in AI (You Red vs AI Yellow) with three difficulty levels:
    - **Easy** — depth `2` minimax with `35%` random legal move chance (still takes immediate wins)
    - **Medium** — depth `4` minimax, deterministic (`0%` randomness)
    - **Hard** — depth `6` minimax, deterministic (`0%` randomness)
- **Keyboard play & accessibility:**
  - Press `1`–`7` to drop a disc into columns 1–7.
  - Press `ArrowLeft` / `ArrowRight` to cycle focus and preview across playable columns (wrapping around), then `Enter` or `Space` to drop.
  - Shortcuts are ignored when the game is over, the Rules modal is open, during the AI's turn, when holding `Ctrl`/`Meta`/`Alt`, or while editing form inputs.
  - Proper WAI-ARIA `role="grid"` → `role="row"` → `role="gridcell"` semantics, mode-aware `aria-label`s (`You`/`AI` vs `Player 1`/`Player 2`, plus `, winning disc`), and `RulesModal` focus trap with `Escape` close and focus restore.
- **Persistent per-mode score tracking:**
  - Wins and draws are persisted separately for `2 Players` (`pvp`) and `vs AI` (`ai`) in `localStorage` under `connect4_scores_v1`, with validation against corrupted JSON, arrays, negative numbers, or non-integers (and legacy flat `{ 1, 2, draws }` migration into `pvp`).
  - Switching between `2 Players` and `vs AI` resets the active board/round without overwriting the other mode's persisted scores. **Reset Scores** clears only the active mode's scoreboard.
- **Win & draw detection** across horizontal, vertical, and both diagonal directions with winning-disc highlights and full-board draw handling
- **Centralized state management** (`useReducer` + React Context in `src/context/GameContext.js`) with alternating starting players between rounds, paired Undo in AI mode, Restart Round / Play Again, Reset Scores, and a Rules modal
- **Modular UI** with 12 reusable React components under `src/components/` plus `src/App.js`
- **Responsive design** (`src/App.css`) adapting cleanly across desktop, tablet (`<= 768px`), and mobile (`<= 540px`) viewports

## How the Minimax AI & Web Worker Work
The search engine lives in `src/utils/aiPlayer.js` and never mutates React state:
1. **Board copy & move ordering:** `chooseAiMove` clones the 6×7 board once and iterates legal columns in center-first order (`[3, 2, 4, 1, 5, 0, 6]`), speeding up alpha-beta cutoffs and breaking ties toward center.
2. **Immediate win shortcut & Easy randomness:** `findImmediateWinningColumn` plays any 1-move win immediately. On **Easy**, if no immediate win exists and `rng() < 0.35`, a clamped random playable column is chosen.
3. **Minimax with alpha-beta pruning:** `minimax` recursively evaluates alternating maximizing (AI) and minimizing (opponent) turns using in-place make/unmake moves and incremental win checking (`hasWonAt` along the 4 lines through the last dropped disc), pruning whenever `alpha >= beta`.
4. **Scoring:** Terminal wins return `1000000 + depth`, losses return `-(1000000 + depth)`, and draws return `0`. At depth `0`, `evaluateBoard` scores every 4-cell window (`+50` AI 3-in-a-row, `+10` AI 2-in-a-row, `-80` opponent 3-in-a-row, `-8` opponent 2-in-a-row) plus `±4` per center-column disc.
5. **Off-main-thread Web Worker (Hard) with fallback:**
   - After a `250ms` turn delay (allowing `"AI is thinking..."` to render), **Hard** (`depth: 6`) spawns a bundled Webpack 5 Web Worker (`src/workers/aiWorker.js` via `src/utils/aiWorkerClient.js`).
   - **Easy** and **Medium** run synchronously inside the timeout; **Hard** also falls back automatically to synchronous `chooseAiMove` when `Worker` is unavailable (older browsers or Jest), if worker creation/`postMessage` throws, or if `worker.onerror` fires.
   - Cleanup terminates active workers and checks a monotonic `requestId` so stale results after undo, reset, new round, difficulty change, or mode switch are always ignored.
   - Note for Jest testing: CRA 5.0.1's Babel/CommonJS Jest transform does not parse `import.meta.url`, so `src/setupTests.js` registers a default `jest.mock('./utils/aiWorkerClient', ...)` returning `null` (individual tests can override it with `mockImplementation`).

## Run, Test & Build Commands
Prerequisites: Node.js and npm.

```powershell
# Install dependencies cleanly from package-lock.json
npm ci

# Start local development server (usually http://localhost:3000)
npm start

# Run tests in watch mode
npm test

# Run tests once (non-watch, CI mode)
$env:CI='true'; npm test -- --watchAll=false

# Create production build in ./build (relative paths via "homepage": ".")
$env:CI='true'; npm run build
```

On bash/zsh (macOS/Linux), replace `$env:CI='true';` with `CI=true`.

## Deployment Status (GitHub Pages)
- The workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds, tests, and deploys `./build` to GitHub Pages on pushes to `main` (and supports manual `workflow_dispatch`).
- **The GitHub Pages site (`https://bugfreepranav.github.io/Connect-4/`) is NOT live yet — it currently returns `404`.**
- Root cause: GitHub Pages is not yet enabled on the repository (`has_pages: false`). Workflow run `50164830810` passed the `build` job and failed in the `deploy` job with `HTTP 404` (`Ensure GitHub Pages has been enabled`).
- To enable deployment, Pranav needs to:
  1. Open **Settings → Pages** on GitHub (`https://github.com/bugfreepranav/Connect-4/settings/pages`).
  2. Set **Build and deployment → Source** to **GitHub Actions**.
  3. Run the full workflow (**Actions → Deploy Connect Four to GitHub Pages → Run workflow** on `main`) — do not re-run only the failed `deploy` job because the old Pages artifact has expired.

See [`docs/BUG_REVIEW.md`](docs/BUG_REVIEW.md) for the code, accessibility, AI integration, and workflow review.
