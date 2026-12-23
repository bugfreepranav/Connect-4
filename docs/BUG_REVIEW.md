# Bug & Quality Review

Review tracking across `agent/connect4-readme-review` (`068bae2`), `agent/connect4-a11y` (`a042ccb`), `agent/connect4-worker` (`dedc890`), and `agent/connect4-polish`.

## Summary

| Area | Severity | Location | Status |
|---|---|---|---|
| Deployment blocker (repo setting) | High | GitHub Settings → Pages | External (Pranav action) |
| Invalid ARIA `grid` hierarchy | Medium | `src/components/GameBoard.js`, `src/App.css` | **Fixed (`agent/connect4-a11y`)** |
| Missing `1`–`7` / Arrow-key navigation | Medium | `src/components/GameBoard.js`, `src/components/ColumnIndicators.js` | **Fixed (`agent/connect4-a11y`)** |
| Sticky column preview on keyboard blur | Medium | `src/components/GameBoard.js` | **Fixed (`agent/connect4-readme-review`)** |
| Hard AI runs synchronously on main thread | Medium | `src/workers/aiWorker.js`, `src/utils/aiWorkerClient.js`, `src/context/GameContext.js` | **Fixed (`agent/connect4-worker`)** |
| GitHub Actions Node.js 20 deprecation warnings | Medium | `.github/workflows/deploy.yml` | **Fixed (`agent/connect4-polish`)** |
| `RulesModal` focus not moved/restored | Medium | `src/components/RulesModal.js` | **Fixed (`agent/connect4-readme-review`)** |
| `RulesModal` lacks full `Tab` focus trap | Low | `src/components/RulesModal.js` | **Fixed (`agent/connect4-a11y`)** |
| `PlayerBadge` `aria-label` ignores `You`/`AI` name | Low | `src/components/PlayerBadge.js` | **Fixed (`agent/connect4-readme-review`)** |
| `GameCircle` `aria-label` omits winning state | Low | `src/components/GameCircle.js` | **Fixed (`agent/connect4-readme-review`)** |
| `GameCircle` `aria-label` uses `Player 1/2` in AI mode | Low | `src/components/GameBoard.js`, `src/components/GameCircle.js` | **Fixed (`agent/connect4-a11y`)** |
| Scores are not persisted across reloads | Low | `src/context/GameContext.js` | **Fixed (`agent/connect4-a11y`)** |
| Mode switch silently overwrites persisted scores | Low | `src/context/GameContext.js` | **Fixed (`agent/connect4-worker`)** |
| Mid-game mode switch resets board without confirm | Low | `src/context/GameContext.js`, `src/components/ModeSelector.js`, `src/App.js` | **Fixed (`agent/connect4-polish`)** |
| No undo after round ends | Low | `src/context/GameContext.js` | **Fixed (`agent/connect4-polish`)** |
| `checkWinner` returns only first 4 cells of a 5+/6+ line | Low | `src/utils/gameLogic.js` | **Fixed (`agent/connect4-polish`)** |
| `placeDisc` ignores out-of-bounds indices silently | Low | `src/utils/gameLogic.js` | **Fixed (`agent/connect4-polish`)** |
| Prototype-key lookup on `AI_DIFFICULTIES` | Low | `src/utils/aiPlayer.js`, `src/context/GameContext.js`, `src/components/ScoreBoard.js` | **Fixed (`agent/connect4-readme-review`)** |
| `getAvailableRow` lacks `Number.isInteger(col)` guard | Low | `src/utils/gameLogic.js` | **Fixed (`agent/connect4-readme-review`)** |
| `minimax` checks `depth === 0` instead of `depth <= 0` | Low | `src/utils/aiPlayer.js` | **Fixed (`agent/connect4-readme-review`)** |
| `rng() === 1` could index past `validColumns` | Low | `src/utils/aiPlayer.js` | **Fixed (`agent/connect4-readme-review`)** |
| `concurrency.cancel-in-progress: true` on Pages deploy | Low | `.github/workflows/deploy.yml:16` | Retained intentionally (see note) |
| Unmaintained CRA (`react-scripts` 5.0.1) warnings | Low | `package.json:12` | Deferred (see rationale) |

---

## Detailed Findings

### 1. Game Logic
- **`src/utils/gameLogic.js` — Low (Fixed in `agent/connect4-readme-review`):** Added `!Number.isInteger(col)` guard in `getAvailableRow(board, col)` so `NaN`/non-integers fail explicitly.
- **`src/utils/gameLogic.js` — Low (Fixed in `agent/connect4-polish`):** `checkWinner` now starts from the beginning of each contiguous run and returns the full maximal line (4, 5, 6, or 7 cells) instead of stopping at 4.
- **`src/utils/gameLogic.js` — Low (Fixed in `agent/connect4-polish`):** `placeDisc` validates integer row/column bounds (`0 <= row < ROWS`, `0 <= col < COLS`) and returns the original board reference unchanged when invalid.

### 2. AI Integration & State Management
- **`src/workers/aiWorker.js`, `src/utils/aiWorkerClient.js`, `src/context/GameContext.js` — Medium (Fixed in `agent/connect4-worker`):** Hard (`depth: 6`) minimax runs off the UI thread in a Webpack 5-bundled Web Worker with automatic synchronous fallback (`Easy`/`Medium`, missing `Worker`, constructor/`postMessage` error, or `onerror`) and stale-result cancellation (`terminate()` + monotonic `requestId`).
- **`src/context/GameContext.js` — Low (Fixed in `agent/connect4-a11y` & `agent/connect4-worker`):** Persists per-mode scores (`{ pvp, ai }`) in `localStorage` under `connect4_scores_v1` with corruption guards and legacy flat-payload migration into `pvp`.
- **`src/context/GameContext.js`, `src/components/ModeSelector.js`, `src/App.js` — Low (Fixed in `agent/connect4-polish`):** Switching `2 Players` ↔ `vs AI` during an active round opens an accessible inline confirmation (`Keep Playing` / `Switch Mode`) instead of wiping the board immediately. While confirming, `isAiTurn` pauses (cancelling any active timeout/worker) and keyboard/board drops are blocked.
- **`src/context/GameContext.js` — Low (Fixed in `agent/connect4-polish`):** Post-game undo now rolls back the final win or draw, clears `winner`/`winningCells`/`isDraw`, and decrements the corresponding mode score (clamped at `0`, persisted automatically). In `vs AI` mode, undoing an AI win/draw pops both the AI move and the human move before it; undoing a human win pops only the human's winning move.
- **`src/utils/aiPlayer.js`, `src/context/GameContext.js`, `src/components/ScoreBoard.js` — Low (Fixed in `agent/connect4-readme-review`):** Guarded `AI_DIFFICULTIES` lookups with `Object.prototype.hasOwnProperty.call(...)`, changed `minimax` base case to `depth <= 0`, and clamped `randomIndex` when `rng() === 1`.

### 3. Accessibility & Keyboard Play
- **`src/components/GameBoard.js` & `src/App.css` — Medium (Fixed in `agent/connect4-a11y`):** Valid WAI-ARIA hierarchy (`role="grid"` → 6 `role="row"` → 42 `role="gridcell"`).
- **`src/components/GameBoard.js` & `src/components/ColumnIndicators.js` — Medium (Fixed in `agent/connect4-a11y`):** Keyboard play (`1`–`7`, `ArrowLeft`/`ArrowRight`, `Enter`/`Space`), ignoring keys when game over, modal/confirmation open, or AI turn.
- **`src/components/GameBoard.js` — Medium (Fixed in `agent/connect4-readme-review`):** Cleared `hoveredCol` on `onBlur` when focus leaves `.board-wrapper`.
- **`src/components/RulesModal.js` — Medium/Low (Fixed across `agent/connect4-readme-review` & `agent/connect4-a11y`):** Moves focus to `"Got It"` on open, restores prior focus on close, closes on `Escape`, and traps `Tab`/`Shift+Tab`.
- **`src/components/PlayerBadge.js` — Low (Fixed in `agent/connect4-readme-review`):** Score `aria-label` reads `Your score` / `AI score` in AI mode and `Player 1 score` / `Player 2 score` in 2-player mode.
- **`src/components/GameCircle.js` — Low (Fixed across `agent/connect4-readme-review` & `agent/connect4-a11y`):** Cell `aria-label` includes `, winning disc` on winning cells and uses `You (Red)` / `AI (Yellow)` in `vs AI` mode.

### 4. GitHub Actions Workflow & Tooling
- **Deployment blocker (High — External):** Repo `has_pages` is `false` and `GET /repos/bugfreepranav/Connect-4/pages` returns `HTTP 404`. Pranav must switch **Settings → Pages → Source** to **GitHub Actions** and run the full workflow on `main`.
- **`.github/workflows/deploy.yml` — Medium (Fixed in `agent/connect4-polish`):** Upgraded workflow actions to verified Node 24-native majors (`actions/checkout@v7` [`v7.0.1`], `actions/setup-node@v7` [`v7.2.0`], `actions/upload-pages-artifact@v5` [`v5.0.1`, invoking `actions/upload-artifact` `v7.0.1` on `node24`], `actions/deploy-pages@v5` [`v5.0.1`]) and set `node-version: '24'` (matching local Node `v24.22.1`). Not yet executed on GitHub Actions until merged to `main` / triggered manually.
- **`.github/workflows/deploy.yml:16` — `concurrency.cancel-in-progress: true` (Retained intentionally):** Kept `true` to preserve existing workflow semantics identically per task scope. If Pranav later prefers never cancelling an in-flight Pages deployment on back-to-back pushes, switching line 16 to `false` matches GitHub's Pages starter template.
- **`package.json:12` — Low (Deferred — CRA migration):** `react-scripts` `5.0.1` is unmaintained and prints deprecation warnings during tests/build (`ReactDOMTestUtils.act`, `babel-preset-react-app` missing `@babel/plugin-proposal-private-property-in-object`, `caniuse-lite` outdated, and 104 transitive dependency vulnerabilities reported by `npm ci`). Migrating to Vite + Vitest is intentionally deferred because it replaces the build/test toolchain, ESLint/Jest config, worker transform (`import.meta.url`), and `homepage` asset handling across the repo — out of scope for incremental polish.
