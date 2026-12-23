# Bug & Quality Review

Review tracking across `agent/connect4-readme-review` (`068bae2`), `agent/connect4-a11y` (`a042ccb`), and `agent/connect4-worker`.

## Summary

| Area | Severity | Location | Status |
|---|---|---|---|
| Deployment blocker (repo setting) | High | GitHub Settings → Pages | External (Pranav action) |
| Invalid ARIA `grid` hierarchy | Medium | `src/components/GameBoard.js`, `src/App.css` | **Fixed (`agent/connect4-a11y`)** |
| Missing `1`–`7` / Arrow-key navigation | Medium | `src/components/GameBoard.js`, `src/components/ColumnIndicators.js` | **Fixed (`agent/connect4-a11y`)** |
| Sticky column preview on keyboard blur | Medium | `src/components/GameBoard.js` | **Fixed (`agent/connect4-readme-review`)** |
| Hard AI runs synchronously on main thread | Medium | `src/workers/aiWorker.js`, `src/utils/aiWorkerClient.js`, `src/context/GameContext.js` | **Fixed (`agent/connect4-worker`)** |
| GitHub Actions Node.js 20 deprecation warnings | Medium | `.github/workflows/deploy.yml:23,26,28,45,58` | Deferred (needs CI validation) |
| `RulesModal` focus not moved/restored | Medium | `src/components/RulesModal.js` | **Fixed (`agent/connect4-readme-review`)** |
| `RulesModal` lacks full `Tab` focus trap | Low | `src/components/RulesModal.js` | **Fixed (`agent/connect4-a11y`)** |
| `PlayerBadge` `aria-label` ignores `You`/`AI` name | Low | `src/components/PlayerBadge.js` | **Fixed (`agent/connect4-readme-review`)** |
| `GameCircle` `aria-label` omits winning state | Low | `src/components/GameCircle.js` | **Fixed (`agent/connect4-readme-review`)** |
| `GameCircle` `aria-label` uses `Player 1/2` in AI mode | Low | `src/components/GameBoard.js`, `src/components/GameCircle.js` | **Fixed (`agent/connect4-a11y`)** |
| Scores are not persisted across reloads | Low | `src/context/GameContext.js` | **Fixed (`agent/connect4-a11y`)** |
| Mode switch silently overwrites persisted scores | Low | `src/context/GameContext.js` | **Fixed (`agent/connect4-worker`)** |
| Prototype-key lookup on `AI_DIFFICULTIES` | Low | `src/utils/aiPlayer.js`, `src/context/GameContext.js`, `src/components/ScoreBoard.js` | **Fixed (`agent/connect4-readme-review`)** |
| `getAvailableRow` lacks `Number.isInteger(col)` guard | Low | `src/utils/gameLogic.js` | **Fixed (`agent/connect4-readme-review`)** |
| `minimax` checks `depth === 0` instead of `depth <= 0` | Low | `src/utils/aiPlayer.js` | **Fixed (`agent/connect4-readme-review`)** |
| `rng() === 1` could index past `validColumns` | Low | `src/utils/aiPlayer.js` | **Fixed (`agent/connect4-readme-review`)** |
| No undo after round ends | Low | `src/context/GameContext.js` | Deferred (score rollback design) |
| `checkWinner` returns only first 4 cells of a 5+/6+ line | Low | `src/utils/gameLogic.js:63-96` | Deferred (minor visual edge case) |
| `placeDisc` ignores out-of-bounds indices silently | Low | `src/utils/gameLogic.js:101-107` | Deferred (low risk) |
| `concurrency.cancel-in-progress: true` on Pages deploy | Low | `.github/workflows/deploy.yml:16` | Deferred (non-blocking) |
| Unmaintained CRA (`react-scripts` 5.0.1) warnings | Low | `package.json:12` | Deferred (build-tool migration) |

---

## Detailed Findings

### 1. Game Logic
- **`src/utils/gameLogic.js` — Low (Fixed in `agent/connect4-readme-review`):** Added `!Number.isInteger(col)` guard in `getAvailableRow(board, col)` so `NaN`/non-integers fail explicitly.
- **`src/utils/gameLogic.js:63-96` — Low (Deferred):** `checkWinner` returns only the first 4-cell match if a move completes a 5- or 6-disc line.
- **`src/utils/gameLogic.js:101-107` — Low (Deferred):** `placeDisc` silently returns an unchanged copy on out-of-bounds indices.

### 2. AI Integration & State Management
- **`src/workers/aiWorker.js`, `src/utils/aiWorkerClient.js`, `src/context/GameContext.js` — Medium (Fixed in `agent/connect4-worker`):** Hard (`depth: 6`) minimax runs off the UI thread in a Webpack 5-bundled Web Worker (`new Worker(new URL('../workers/aiWorker.js', import.meta.url))`, emitted as a relative chunk resolved against `homepage: "."`). Automatically falls back to synchronous `chooseAiMove` when `Worker` is unavailable, creation/`postMessage` throws, or `worker.onerror` fires. Stale worker results after undo/reset/new-round/difficulty/mode-switch are cancelled via `worker.terminate()` and monotonic `requestId` checks. Because CRA 5.0.1's Babel/CommonJS Jest transform cannot parse `import.meta.url`, `src/setupTests.js` provides a default Jest mock returning `null` (overridable per test).
- **`src/context/GameContext.js` — Low (Fixed in `agent/connect4-a11y` & `agent/connect4-worker`):** Persists per-mode scores (`{ pvp, ai }`) in `localStorage` under `connect4_scores_v1` with `try/catch` and non-negative integer validation (including migration of legacy flat `{ 1, 2, draws }` payloads into `pvp`). Switching `2 Players` ↔ `vs AI` preserves both modes' scores; `Reset Scores` clears only the active mode's bucket.
- **`src/utils/aiPlayer.js`, `src/context/GameContext.js`, `src/components/ScoreBoard.js` — Low (Fixed in `agent/connect4-readme-review`):** Guarded `AI_DIFFICULTIES` lookups with `Object.prototype.hasOwnProperty.call(...)`, changed `minimax` base case to `depth <= 0`, and clamped `randomIndex` when `rng() === 1`.
- **`src/context/GameContext.js` — Low (Deferred):** Undo remains intentionally disabled during AI turns, after a solo AI opening move, and after a round ends (`winner !== null || isDraw`). Mid-game board reset on mode switch still happens without a confirmation prompt (now safe for persisted scores).

### 3. Accessibility & Keyboard Play
- **`src/components/GameBoard.js` & `src/App.css` — Medium (Fixed in `agent/connect4-a11y`):** Valid WAI-ARIA hierarchy (`role="grid"` → 6 `role="row"` → 42 `role="gridcell"`) with flex rows + 7-column CSS Grid per row.
- **`src/components/GameBoard.js` & `src/components/ColumnIndicators.js` — Medium (Fixed in `agent/connect4-a11y`):** Keyboard play (`1`–`7`, `ArrowLeft`/`ArrowRight`, `Enter`/`Space`), ignoring keys when game over, modal open, or AI turn (or in editable targets / with `Ctrl`/`Meta`/`Alt`).
- **`src/components/GameBoard.js` — Medium (Fixed in `agent/connect4-readme-review`):** Cleared `hoveredCol` on `onBlur` when focus leaves `.board-wrapper`.
- **`src/components/RulesModal.js` — Medium/Low (Fixed across `agent/connect4-readme-review` & `agent/connect4-a11y`):** Focuses `"Got It"` on open, restores prior focus on close, closes on `Escape`, and traps `Tab`/`Shift+Tab`.
- **`src/components/PlayerBadge.js` — Low (Fixed in `agent/connect4-readme-review`):** Score `aria-label` reads `Your score` / `AI score` in AI mode and `Player 1 score` / `Player 2 score` in 2-player mode.
- **`src/components/GameCircle.js` — Low (Fixed across `agent/connect4-readme-review` & `agent/connect4-a11y`):** Cell `aria-label` includes `, winning disc` on winning cells and uses `You (Red)` / `AI (Yellow)` in `vs AI` mode.

### 4. GitHub Actions Workflow & Tooling
- **Deployment blocker (High — External):** Repo `has_pages` is `false` and `GET /repos/bugfreepranav/Connect-4/pages` returns `HTTP 404`. Pranav must switch **Settings → Pages → Source** to **GitHub Actions** and run the full workflow on `main`.
- **`.github/workflows/deploy.yml:23,26,28,45,58` — Medium (Deferred):** Run `50164830810` logged Node.js 20 deprecation warnings forcing `actions/checkout@v4`, `actions/setup-node@v4`, `actions/upload-artifact@v4`, and `actions/deploy-pages@v4` onto Node.js 24, and line 28 pins `node-version: '20'`. Deferred until tested in CI once Pages is enabled.
- **`.github/workflows/deploy.yml:16` — Low (Deferred):** `concurrency.cancel-in-progress: true` can cancel an in-flight deploy on rapid pushes; `false` is recommended.
- **`package.json:12` — Low (Deferred):** `react-scripts` `5.0.1` is unmaintained and prints deprecation warnings during test/build; migrating off CRA is a separate project.
