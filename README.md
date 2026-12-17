# Connect Four (React)

Responsive 42-cell (7×6) Connect Four game built with JavaScript, React, CSS, and Node.js tooling.

## Features
- 7×6 (42-cell) Connect Four board with gravity column-drop mechanics
- Turn-based 2-player gameplay (Red vs Yellow) with column hover/focus preview
- Horizontal, vertical, and diagonal 4-in-a-row win detection plus draw detection
- Centralized state management via React `useReducer` and Context (`GameProvider`)
- 11 modular, reusable React components under `src/components/` and `src/App.js`
- Score tracking, Move Undo, alternating round starters, Reset Scores, and Rules dialog
- Responsive layout across desktop, tablet, and mobile viewports

## Scripts
- `npm start` — Run development server
- `npm test` — Run unit and component tests
- `npm run build` — Create production static bundle in `build/`

## Deployment
Configured for GitHub Pages via `.github/workflows/deploy.yml` on pushes to `main` (requires **Settings → Pages → Source: GitHub Actions** enabled on GitHub).
