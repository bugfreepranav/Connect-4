# Merge & Verification Plan

## Stacked Branch Chain
Merge in order (or squash/rebase carefully into `main`, which currently sits at `6066405`):

1. `agent/minimax-ai` (`fbd0df8`) — Minimax AI with alpha-beta pruning, `Easy`/`Medium`/`Hard`, `ModeSelector`, paired undo, unit & UI tests.
2. `agent/connect4-readme-review` (`068bae2`) — `README.md`, `docs/BUG_REVIEW.md`, prototype/integer/depth/`rng` guards, `RulesModal` focus open/restore, blur preview fix, `aria-label` updates.
3. `agent/connect4-a11y` (`a042ccb`) — Keyboard play (`1`–`7`, `ArrowLeft`/`ArrowRight`, `Enter`/`Space`), valid ARIA `grid`/`row`/`gridcell`, `You`/`AI` cell labels, `RulesModal` focus trap, `localStorage` score persistence.
4. `agent/connect4-worker` (`dedc890`) — Webpack 5 Web Worker for Hard AI with sync fallback & stale-result cancellation, per-mode persisted scores with legacy migration, synced `README.md`.
5. `agent/connect4-polish` (HEAD of this branch) — Mid-game mode-switch confirmation, post-game undo with score rollback, 5+/6+ contiguous winning-line detection, `placeDisc` bounds guard, Node 24-compatible GitHub Actions majors, updated `docs/BUG_REVIEW.md`, and this merge plan.

## Recommended PR Order
Open each PR targeting the branch directly below it (or merge sequentially into `main` so each PR stays small and reviewable):
1. PR #1: `agent/minimax-ai` → `main`
2. PR #2: `agent/connect4-readme-review` → `agent/minimax-ai` (retarget to `main` after PR #1 merges)
3. PR #3: `agent/connect4-a11y` → `agent/connect4-readme-review` (retarget to `main` after PR #2 merges)
4. PR #4: `agent/connect4-worker` → `agent/connect4-a11y` (retarget to `main` after PR #3 merges)
5. PR #5: `agent/connect4-polish` → `agent/connect4-worker` (retarget to `main` after PR #4 merges)

Alternative single-merge option: open one PR from `agent/connect4-polish` → `main` if you prefer reviewing the cumulative diff in one place (all prior branch commits are ancestors of `agent/connect4-polish`).

## GitHub Pages Enablement (Pranav's Manual Step)
`https://bugfreepranav.github.io/Connect-4/` currently returns **404** because `has_pages` is `false` on the repository.
1. Open `https://github.com/bugfreepranav/Connect-4/settings/pages`.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Merge the PR(s) into `main` (or run **Actions → Deploy Connect Four to GitHub Pages → Run workflow** on `main`).
   - Run the **full** workflow rather than "Re-run failed jobs" on old run `50164830810`, because that run's Pages artifact has expired.
4. Confirm both `build` and `deploy` jobs succeed **without Node.js 20 deprecation warnings**, and verify `https://bugfreepranav.github.io/Connect-4/` loads.

## Manual Smoke Checklist (Before / After Merge)
None of these browser/screen-reader checks were run automatically by the agent — verify manually:

- [ ] **Hard AI Web Worker:** Switch to `vs AI` → `Hard`, make a move, open browser DevTools → Network/Console: verify the worker chunk (`static/js/*.chunk.js`) loads with HTTP 200 and zero errors, UI remains responsive while `"AI is thinking..."` shows, and AI replies cleanly.
- [ ] **Mid-game mode switch & undo:** Play 1–2 moves, click the other mode, verify inline confirmation appears and pauses AI; test **Keep Playing** (round intact) and **Switch Mode** (board resets, other mode's score stays intact). Win a round and click **Undo Move** (score rolls back and winning highlight clears).
- [ ] **Keyboard play:** Test `1`–`7` drops, `ArrowLeft`/`ArrowRight` wrapping and visible focus/preview indicator, `Enter`/`Space` drops, and confirm keys do nothing when the Rules modal or mode-switch confirmation is open, after game over, or during AI's turn.
- [ ] **Mobile & tablet responsive layout:** Check viewports around `375px`, `540px`, `768px`, and `1280px+` — confirm zero horizontal overflow, clean wrapping of `ModeSelector` and `.mode-confirm`, and uniform spacing inside `.game-board__row`.
- [ ] **Screen reader pass:** Verify VoiceOver/NVDA announces `role="grid"` with 6 rows × 7 cells, `You (Red)` / `AI (Yellow)` and `, winning disc` labels, `Your score` / `AI score`, live `StatusBanner` updates, and `RulesModal` focus trap + `Escape` close + focus restore.
- [ ] **Score persistence:** Win rounds in both `2 Players` and `vs AI`, reload the page, and verify both modes' scores persist separately.
