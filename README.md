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
- **Win & draw detection** across horizontal, vertical, and both diagonal directions with winning-disc highlights and full-board draw handling
- **Centralized state management** (`useReducer` + React Context in `src/context/GameContext.js`) supporting live turn status, score tracking, alternating starting players between rounds, paired Undo in AI mode, Restart Round / Play Again, Reset Scores, and a Rules modal
- **Modular UI** with 12 reusable React components under `src/components/` plus `src/App.js`
- **Responsive design** (`src/App.css`) adapting cleanly across desktop, tablet (`<= 768px`), and mobile (`<= 540px`) viewports using fluid CSS Grid (`minmax(0, 1fr)` and `aspect-ratio: 1 / 1`)

## How the Minimax AI Works
The AI lives in `src/utils/aiPlayer.js` and runs without mutating the board held in React state:
1. **Board copy & move ordering:** `chooseAiMove` clones the 6×7 board once and iterates legal columns in center-first order (`[3, 2, 4, 1, 5, 0, 6]`), which both speeds up alpha-beta cutoffs and naturally breaks ties toward the center column.
2. **Immediate win shortcut & Easy randomness:** Before searching deeper, `findImmediateWinningColumn` checks whether the AI has a 1-move win and plays it immediately. On **Easy**, if there is no immediate win and `rng() < 0.35`, it picks a random non-full column.
3. **Minimax with alpha-beta pruning:** `minimax` recursively simulates alternating maximizing (AI) and minimizing (opponent) turns using in-place make/unmake moves and incremental win detection (`hasWonAt`, checking only the 4 lines through the last dropped disc). Branches are pruned whenever `alpha >= beta`.
4. **Scoring:**
   - Terminal wins return `1000000 + depth` (favoring faster wins), losses return `-(1000000 + depth)` (delaying losses), and draws return `0`.
   - At depth `0`, `evaluateBoard` scores every 4-cell window (`+50` for AI 3-in-a-row with 1 empty, `+10` for 2 with 2 empty, `-80` for opponent 3-in-a-row with 1 empty, `-8` for 2 with 2 empty) plus `±4` per disc in the center column (`col = 3`).
5. **Turn integration:** `GameContext.js` triggers the AI move inside a `useEffect` after a `250ms` delay (allowing `"AI is thinking..."` to render first) and cleans up the timer on unmount, reset, or mode switch.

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
