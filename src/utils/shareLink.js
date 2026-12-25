import { COLS, ROWS, createEmptyBoard, checkWinner, getAvailableRow, placeDisc } from './gameLogic';
import { AI_DIFFICULTIES, GAME_MODES } from './aiPlayer';

const MAX_MOVES = ROWS * COLS;
const MOVE_PATTERN = new RegExp(`^[0-${COLS - 1}]{1,${MAX_MOVES}}$`);

/**
 * Encode current game move history and mode/difficulty into a URL query string.
 * Returns '' for an empty default 2-player game.
 */
export function encodeGameToSearch({
  history = [],
  gameMode = GAME_MODES.PVP,
  aiDifficulty = 'medium',
} = {}) {
  const params = new URLSearchParams();
  if (Array.isArray(history) && history.length > 0) {
    const moves = history
      .map((move) => move?.col)
      .filter((col) => Number.isInteger(col) && col >= 0 && col < COLS)
      .join('');
    if (moves.length > 0) {
      params.set('m', moves);
    }
  }

  if (gameMode === GAME_MODES.AI) {
    params.set('mode', GAME_MODES.AI);
    const validDiff = Object.prototype.hasOwnProperty.call(
      AI_DIFFICULTIES,
      aiDifficulty
    )
      ? aiDifficulty
      : 'medium';
    params.set('diff', validDiff);
  }

  const query = params.toString();
  return query ? `?${query}` : '';
}

/**
 * Validate and decode a shareable URL query string into safe game config and moves.
 * Returns null if no valid share parameters are present.
 */
export function decodeGameFromSearch(search = '') {
  if (!search || typeof search !== 'string') {
    return null;
  }
  const params = new URLSearchParams(search);
  const rawMoves = params.get('m');
  const rawMode = params.get('mode');
  const rawDiff = params.get('diff');

  if (!rawMoves && !rawMode) {
    return null;
  }

  const gameMode = rawMode === GAME_MODES.AI ? GAME_MODES.AI : GAME_MODES.PVP;
  const aiDifficulty = Object.prototype.hasOwnProperty.call(
    AI_DIFFICULTIES,
    rawDiff
  )
    ? rawDiff
    : 'medium';

  if (!rawMoves) {
    return { gameMode, aiDifficulty, moves: [] };
  }

  if (!MOVE_PATTERN.test(rawMoves)) {
    return null;
  }

  // Validate move legality sequentially so URLs cannot inject impossible states.
  const moves = [];
  let board = createEmptyBoard();
  let player = 1;
  for (let i = 0; i < rawMoves.length; i += 1) {
    const col = Number(rawMoves[i]);
    const row = getAvailableRow(board, col);
    if (row === -1) {
      return null;
    }
    board = placeDisc(board, row, col, player);
    moves.push(col);
    if (checkWinner(board)) {
      if (i < rawMoves.length - 1) {
        return null;
      }
      break;
    }
    player = player === 1 ? 2 : 1;
  }

  return { gameMode, aiDifficulty, moves };
}

/**
 * Build a full shareable URL based on the provided window.location-like object.
 */
export function buildShareUrl(gameState, loc = typeof window !== 'undefined' ? window.location : null) {
  const search = encodeGameToSearch(gameState);
  if (!loc) {
    return search;
  }
  return `${loc.origin}${loc.pathname}${search}`;
}
