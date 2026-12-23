# Bug & Quality Review

Review of branch `agent/connect4-readme-review` (branched from `agent/minimax-ai` at `fbd0df8`). Line numbers reflect pre-fix lines at `fbd0df8` unless marked **Fixed**.

## Summary

| Area | Severity | Location | Status |
|---|---|---|---|
| Deployment blocker (repo setting) | High | GitHub Settings → Pages | External (Pranav action) |
| Invalid ARIA `grid` hierarchy | Medium | `src/components/GameBoard.js:52-80` | Documented (deferred) |
| Missing `1`–`7` / Arrow-key navigation | Medium | `src/components/GameBoard.js`, `src/components/ColumnIndicators.js` | Documented (deferred) |
| Sticky column preview on keyboard blur | Medium | `src/components/GameBoard.js:41` | **Fixed** |
| Hard AI runs synchronously on main thread | Medium | `src/context/GameContext.js:233-249` | Documented (deferred) |
| GitHub Actions Node.js 20 deprecation warnings | Medium | `.github/workflows/deploy.yml:23,26,28,45,58` | Documented (deferred) |
| `RulesModal` focus not moved/restored | Medium | `src/components/RulesModal.js:7-71` | **Fixed** |
| `PlayerBadge` `aria-label` ignores `You`/`AI` name | Low | `src/components/PlayerBadge.js:37` | **Fixed** |
| `GameCircle` `aria-label` omits winning state | Low | `src/components/GameCircle.js:39` | **Fixed** |
| `GameCircle` `aria-label` uses `Player 1/2` in AI mode | Low | `src/components/GameCircle.js:19-21` | Documented (deferred) |
| Prototype-key lookup on `AI_DIFFICULTIES` | Low | `src/utils/aiPlayer.js:318`, `src/context/GameContext.js:207`, `src/components/ScoreBoard.js:20` | **Fixed** |
| `getAvailableRow` lacks `Number.isInteger(col)` guard | Low | `src/utils/gameLogic.js:40-43` | **Fixed** |
| `minimax` checks `depth === 0` instead of `depth <= 0` | Low | `src/utils/aiPlayer.js:239` | **Fixed** |
| `rng() === 1` could index past `validColumns` | Low | `src/utils/aiPlayer.js:338-341` | **Fixed** |
| Mode switch silently resets board and scores | Low | `src/context/GameContext.js:193-203` | Documented (deferred) |
| Scores are not persisted across reloads | Low | `src/context/GameContext.js:29-49` | Documented (deferred) |
| No undo after round ends | Low | `src/context/GameContext.js:51-67` | Documented (deferred) |
| `checkWinner` returns only first 4 cells of a 5+/6+ line | Low | `src/utils/gameLogic.js:63-96` | Documented (deferred) |
| `placeDisc` ignores out-of-bounds indices silently | Low | `src/utils/gameLogic.js:101-107` | Documented (deferred) |
| `RulesModal` lacks full `Tab` focus trap | Low | `src/components/RulesModal.js:37-68` | Documented (deferred) |
| `concurrency.cancel-in-progress: true` on Pages deploy | Low | `.github/workflows/deploy.yml:16` | Documented (deferred) |
| Unmaintained CRA (`react-scripts` 5.0.1) warnings | Low | `package.json:12` | Documented (deferred) |

---

## Detailed Findings

### 1. Game Logic
- **`src/utils/gameLogic.js:40-43` — Low (Fixed):** `getAvailableRow(board, col)` only checked `col < 0 || col >= COLS`, so `NaN` or non-integers relied on `board[row][NaN]` returning `undefined` (`!== null`). Added `!Number.isInteger(col)` guard so invalid inputs fail explicitly.
- **`src/utils/gameLogic.js:63-96` — Low (Deferred):** `checkWinner` returns as soon as it finds a 4-cell match; if a move completes a 5- or 6-disc line, only the first 4 cells receive `isWinning` highlighting.
- **`src/utils/gameLogic.js:101-107` — Low (Deferred):** `placeDisc` silently returns an unchanged copy if `row` or `col` is out of bounds.

### 2. AI Integration & State Management
- **`src/context/GameContext.js:233-249` — Medium (Deferred):** `chooseAiMove` runs synchronously inside `setTimeout(..., 250)` on the main UI thread. On slow hardware, Hard (`depth: 6`) searches could briefly pause rendering/input. Moving search into a Web Worker would prevent blocking. Also note changing `aiDifficulty` during an AI turn cleanly cancels and restarts the `250ms` timer because `state.aiDifficulty` is a `useEffect` dependency.
- **`src/utils/aiPlayer.js:318`, `src/context/GameContext.js:207`, `src/components/ScoreBoard.js:20` — Low (Fixed):** Direct `AI_DIFFICULTIES[key]` lookups treat inherited `Object.prototype` properties (`'toString'`, `'constructor'`) as truthy. Replaced with `Object.prototype.hasOwnProperty.call(AI_DIFFICULTIES, key)`.
- **`src/utils/aiPlayer.js:239` — Low (Fixed):** Changed `depth === 0` to `depth <= 0` so direct `minimax` calls with negative depth stop immediately instead of searching to terminal states.
- **`src/utils/aiPlayer.js:338-341` — Low (Fixed):** Clamped `randomIndex` to `validColumns.length - 1` so a custom `rng()` returning `1` never produces `undefined`.
- **`src/context/GameContext.js:193-203` — Low (Deferred):** Switching between `2 Players` and `vs AI` mid-game immediately resets the board, move history, and scores without confirmation or separate per-mode scoreboards.
- **`src/context/GameContext.js:29-49` — Low (Deferred):** Scores exist only in React memory and clear on page reload (`localStorage` is not used).
- **`src/context/GameContext.js:51-67` — Low (Deferred):** Undo is intentionally disabled while it is the AI's turn, after a solo AI opening move, and after a round ends (`winner !== null || isDraw`). Post-game undo could be added later if score rollback is desired.

### 3. Accessibility
- **`src/components/GameBoard.js:52-80` — Medium (Deferred):** `<div className="game-board" role="grid">` renders 42 direct `<button>` children without `role="row"` wrappers or `role="gridcell"` roles, which violates the WAI-ARIA `grid` structure. Restructuring with row wrappers (`display: contents` or nested grid rows) requires CSS/layout verification across breakpoints.
- **`src/components/GameBoard.js` & `src/components/ColumnIndicators.js` — Medium (Deferred):** Keyboard users must Tab across 7 column indicators and 42 cell buttons; there are no `1`–`7` numeric shortcuts or Arrow-key navigation between columns.
- **`src/components/GameBoard.js:41` — Medium (Fixed):** `hoveredCol` was cleared on `onMouseLeave` only, so moving keyboard focus away left the column preview stuck visually. Added `onBlur` checking `!event.currentTarget.contains(event.relatedTarget)`.
- **`src/components/RulesModal.js:7-71` — Medium (Fixed focus open/restore; Low Tab trap deferred):** Opening `RulesModal` did not move focus inside the dialog or restore focus to the trigger button on close. Added `useRef` focus management for open/close. A full `Tab`/`Shift+Tab` focus trap is deferred.
- **`src/components/PlayerBadge.js:37` — Low (Fixed):** Score `aria-label` was hardcoded to `${player.name} score` even in `vs AI` mode where badges read `You` and `AI`. Updated to `${name === 'You' ? 'Your' : name} score` (keeps `"Player 1 score"` / `"Player 2 score"` unchanged in 2-player mode).
- **`src/components/GameCircle.js:39` — Low (Fixed):** Winning cells were only indicated visually; appended `, winning disc` to `aria-label` when `isWinning` is true.
- **`src/components/GameCircle.js:19-21` — Low (Deferred):** Cell `aria-label` still uses `PLAYERS[value].name` (`"Player 1"` / `"Player 2"`) in `vs AI` mode instead of `"You"` / `"AI"`.

### 4. GitHub Actions Workflow & Tooling
- **Deployment blocker (High — External):** Repo `has_pages` is `false` and `GET /repos/bugfreepranav/Connect-4/pages` returns `HTTP 404`. Workflow run `50164830810` failed at `actions/deploy-pages@v4` with `Error: Failed to create deployment (status: 404) ... Ensure GitHub Pages has been enabled`. Pranav must switch **Settings → Pages → Source** to **GitHub Actions** and run the full workflow.
- **`.github/workflows/deploy.yml:23,26,28,45,58` — Medium (Deferred):** Check-run annotations from run `50164830810` emitted deprecation warnings:
  - `build` job (`154697135792`): `Node.js 20 is deprecated. The following actions target Node.js 20 but are being forced to run on Node.js 24: actions/checkout@v4, actions/setup-node@v4, actions/upload-artifact@v4.`
  - `deploy` job (`154697851768`): `Node.js 20 is deprecated. The following actions target Node.js 20 but are being forced to run on Node.js 24: actions/deploy-pages@v4.`
  - Line 28 pins `node-version: '20'` (local environment runs Node `v24.22.1`). Upgrading action major versions should be tested in CI when Pages is enabled.
- **`.github/workflows/deploy.yml:16` — Low (Deferred):** `concurrency.cancel-in-progress: true` could cancel an in-progress deploy on rapid pushes; GitHub's official Pages template recommends `false`.
- **`package.json:12` — Low (Deferred):** `react-scripts` `5.0.1` is unmaintained and prints warnings during test/build (`ReactDOMTestUtils.act`, `babel-preset-react-app` missing `@babel/plugin-proposal-private-property-in-object`, `caniuse-lite` outdated, and 104 transitive dependency vulnerabilities reported by `npm ci`). Migrating to Vite/Vitest is a separate task.
