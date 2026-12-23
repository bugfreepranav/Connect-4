export const ROWS = 6;
export const COLS = 7;
export const WIN_LENGTH = 4;

export const PLAYER_1 = 1;
export const PLAYER_2 = 2;

export const PLAYERS = {
  [PLAYER_1]: {
    id: PLAYER_1,
    name: 'Player 1',
    colorLabel: 'Red',
    tokenClass: 'player-1',
  },
  [PLAYER_2]: {
    id: PLAYER_2,
    name: 'Player 2',
    colorLabel: 'Yellow',
    tokenClass: 'player-2',
  },
};

const DIRECTIONS = [
  [0, 1], // horizontal
  [1, 0], // vertical
  [1, 1], // diagonal down-right
  [1, -1], // diagonal down-left
];

/**
 * Create an empty 6x7 (42-cell) Connect Four board.
 */
export function createEmptyBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

/**
 * Return the lowest available row index in a column, or -1 if full/invalid.
 */
export function getAvailableRow(board, col) {
  if (!Number.isInteger(col) || col < 0 || col >= COLS) {
    return -1;
  }
  for (let row = ROWS - 1; row >= 0; row -= 1) {
    if (board[row][col] === null) {
      return row;
    }
  }
  return -1;
}

/**
 * Return true if the board has no empty cells remaining.
 */
export function isBoardFull(board) {
  return board.every((row) => row.every((cell) => cell !== null));
}

/**
 * Check all 4 directions across the board for a Connect Four win.
 * Returns { winner, winningCells } or null if no player has won.
 */
export function checkWinner(board) {
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const player = board[row][col];
      if (!player) {
        continue;
      }

      for (const [dRow, dCol] of DIRECTIONS) {
        const prevRow = row - dRow;
        const prevCol = col - dCol;
        if (
          prevRow >= 0 &&
          prevRow < ROWS &&
          prevCol >= 0 &&
          prevCol < COLS &&
          board[prevRow][prevCol] === player
        ) {
          continue;
        }

        const line = [[row, col]];
        let step = 1;
        while (true) {
          const nextRow = row + dRow * step;
          const nextCol = col + dCol * step;
          if (
            nextRow < 0 ||
            nextRow >= ROWS ||
            nextCol < 0 ||
            nextCol >= COLS ||
            board[nextRow][nextCol] !== player
          ) {
            break;
          }
          line.push([nextRow, nextCol]);
          step += 1;
        }

        if (line.length >= WIN_LENGTH) {
          return { winner: player, winningCells: line };
        }
      }
    }
  }

  return null;
}

/**
 * Clone board immutably with a disc placed at [row, col].
 */
export function placeDisc(board, row, col, player) {
  if (
    !Number.isInteger(row) ||
    !Number.isInteger(col) ||
    row < 0 ||
    row >= ROWS ||
    col < 0 ||
    col >= COLS
  ) {
    return board;
  }
  return board.map((r, rIndex) =>
    rIndex === row
      ? r.map((cell, cIndex) => (cIndex === col ? player : cell))
      : r
  );
}

/**
 * Reconstruct a 6x7 board after applying the first `step` moves from history.
 */
export function buildBoardAtStep(history, step) {
  const board = createEmptyBoard();
  const clamped = Math.max(0, Math.min(history.length, step));
  for (let i = 0; i < clamped; i += 1) {
    const move = history[i];
    if (
      move &&
      Number.isInteger(move.row) &&
      Number.isInteger(move.col) &&
      move.row >= 0 &&
      move.row < ROWS &&
      move.col >= 0 &&
      move.col < COLS
    ) {
      board[move.row][move.col] = move.player;
    }
  }
  return board;
}
