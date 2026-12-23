import { COLS, PLAYER_1, PLAYER_2, ROWS, WIN_LENGTH } from './gameLogic';

export const GAME_MODES = {
  PVP: 'pvp',
  AI: 'ai',
};

export const AI_PLAYER = PLAYER_2;

export const AI_DIFFICULTIES = {
  easy: {
    id: 'easy',
    label: 'Easy',
    depth: 2,
    randomChance: 0.35,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    depth: 4,
    randomChance: 0,
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    depth: 6,
    randomChance: 0,
  },
};

// Center-first ordering improves alpha-beta pruning and breaks ties toward center.
const COLUMN_ORDER = [3, 2, 4, 1, 5, 0, 6];
const WIN_SCORE = 1000000;
const CENTER_COL = Math.floor(COLS / 2);

const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

function cloneBoard(board) {
  return board.map((row) => row.slice());
}

function getOpponent(player) {
  return player === PLAYER_1 ? PLAYER_2 : PLAYER_1;
}

function findDropRow(board, col) {
  if (col < 0 || col >= COLS) {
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
 * Return legal column indices ordered center-outward.
 */
export function getValidColumns(board) {
  const valid = [];
  for (let i = 0; i < COLUMN_ORDER.length; i += 1) {
    const col = COLUMN_ORDER[i];
    if (board[0][col] === null) {
      valid.push(col);
    }
  }
  return valid;
}

function hasWonAt(board, lastRow, lastCol, player) {
  for (let d = 0; d < DIRECTIONS.length; d += 1) {
    const [dRow, dCol] = DIRECTIONS[d];
    let count = 1;

    for (let step = 1; step < WIN_LENGTH; step += 1) {
      const r = lastRow + dRow * step;
      const c = lastCol + dCol * step;
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS || board[r][c] !== player) {
        break;
      }
      count += 1;
    }

    for (let step = 1; step < WIN_LENGTH; step += 1) {
      const r = lastRow - dRow * step;
      const c = lastCol - dCol * step;
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS || board[r][c] !== player) {
        break;
      }
      count += 1;
    }

    if (count >= WIN_LENGTH) {
      return true;
    }
  }
  return false;
}

function hasWon(board, player) {
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      if (board[row][col] === player && hasWonAt(board, row, col, player)) {
        return true;
      }
    }
  }
  return false;
}

function evaluateWindow(aiCount, oppCount, emptyCount) {
  if (aiCount === 4) {
    return WIN_SCORE;
  }
  if (oppCount === 4) {
    return -WIN_SCORE;
  }
  if (aiCount === 3 && emptyCount === 1) {
    return 50;
  }
  if (aiCount === 2 && emptyCount === 2) {
    return 10;
  }
  if (oppCount === 3 && emptyCount === 1) {
    return -80;
  }
  if (oppCount === 2 && emptyCount === 2) {
    return -8;
  }
  return 0;
}

/**
 * Heuristic board score from aiPlayer's perspective.
 */
export function evaluateBoard(board, aiPlayer) {
  const oppPlayer = getOpponent(aiPlayer);
  let score = 0;

  for (let row = 0; row < ROWS; row += 1) {
    if (board[row][CENTER_COL] === aiPlayer) {
      score += 4;
    } else if (board[row][CENTER_COL] === oppPlayer) {
      score -= 4;
    }
  }

  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      for (let d = 0; d < DIRECTIONS.length; d += 1) {
        const [dRow, dCol] = DIRECTIONS[d];
        const endRow = row + dRow * (WIN_LENGTH - 1);
        const endCol = col + dCol * (WIN_LENGTH - 1);
        if (endRow < 0 || endRow >= ROWS || endCol < 0 || endCol >= COLS) {
          continue;
        }

        let aiCount = 0;
        let oppCount = 0;
        let emptyCount = 0;

        for (let step = 0; step < WIN_LENGTH; step += 1) {
          const cell = board[row + dRow * step][col + dCol * step];
          if (cell === aiPlayer) {
            aiCount += 1;
          } else if (cell === oppPlayer) {
            oppCount += 1;
          } else {
            emptyCount += 1;
          }
        }

        score += evaluateWindow(aiCount, oppCount, emptyCount);
      }
    }
  }

  return score;
}

function findImmediateWinningColumn(board, player, validColumns) {
  for (let i = 0; i < validColumns.length; i += 1) {
    const col = validColumns[i];
    const row = findDropRow(board, col);
    if (row === -1) {
      continue;
    }
    board[row][col] = player;
    const wins = hasWonAt(board, row, col, player);
    board[row][col] = null;
    if (wins) {
      return col;
    }
  }
  return -1;
}

/**
 * Minimax search with alpha-beta pruning. Returns { column, score }.
 */
export function minimax(
  board,
  depth,
  alpha,
  beta,
  isMaximizing,
  aiPlayer,
  lastMove = null
) {
  const oppPlayer = getOpponent(aiPlayer);

  if (lastMove) {
    if (hasWonAt(board, lastMove.row, lastMove.col, lastMove.player)) {
      return {
        column: -1,
        score: lastMove.player === aiPlayer ? WIN_SCORE + depth : -(WIN_SCORE + depth),
      };
    }
  } else {
    if (hasWon(board, aiPlayer)) {
      return { column: -1, score: WIN_SCORE + depth };
    }
    if (hasWon(board, oppPlayer)) {
      return { column: -1, score: -(WIN_SCORE + depth) };
    }
  }

  const validColumns = getValidColumns(board);
  if (validColumns.length === 0) {
    return { column: -1, score: 0 };
  }
  if (depth <= 0) {
    return { column: -1, score: evaluateBoard(board, aiPlayer) };
  }

  if (isMaximizing) {
    let bestScore = -Infinity;
    let bestColumn = validColumns[0];
    let currentAlpha = alpha;

    for (let i = 0; i < validColumns.length; i += 1) {
      const col = validColumns[i];
      const row = findDropRow(board, col);
      board[row][col] = aiPlayer;
      const result = minimax(board, depth - 1, currentAlpha, beta, false, aiPlayer, {
        row,
        col,
        player: aiPlayer,
      });
      board[row][col] = null;

      if (result.score > bestScore) {
        bestScore = result.score;
        bestColumn = col;
      }
      if (bestScore > currentAlpha) {
        currentAlpha = bestScore;
      }
      if (currentAlpha >= beta) {
        break;
      }
    }

    return { column: bestColumn, score: bestScore };
  }

  let bestScore = Infinity;
  let bestColumn = validColumns[0];
  let currentBeta = beta;

  for (let i = 0; i < validColumns.length; i += 1) {
    const col = validColumns[i];
    const row = findDropRow(board, col);
    board[row][col] = oppPlayer;
    const result = minimax(board, depth - 1, alpha, currentBeta, true, aiPlayer, {
      row,
      col,
      player: oppPlayer,
    });
    board[row][col] = null;

    if (result.score < bestScore) {
      bestScore = result.score;
      bestColumn = col;
    }
    if (bestScore < currentBeta) {
      currentBeta = bestScore;
    }
    if (alpha >= currentBeta) {
      break;
    }
  }

  return { column: bestColumn, score: bestScore };
}

/**
 * Choose the AI's next column index (0..6), or -1 if no legal moves exist.
 * Does not mutate the input board.
 */
export function chooseAiMove(
  board,
  {
    aiPlayer = AI_PLAYER,
    difficulty = 'medium',
    depth,
    randomChance,
    rng = Math.random,
  } = {}
) {
  const preset = Object.prototype.hasOwnProperty.call(
    AI_DIFFICULTIES,
    difficulty
  )
    ? AI_DIFFICULTIES[difficulty]
    : AI_DIFFICULTIES.medium;
  const searchDepth = typeof depth === 'number' ? depth : preset.depth;
  const chance =
    typeof randomChance === 'number' ? randomChance : preset.randomChance;

  const workingBoard = cloneBoard(board);
  const validColumns = getValidColumns(workingBoard);
  if (validColumns.length === 0) {
    return -1;
  }

  const winningCol = findImmediateWinningColumn(
    workingBoard,
    aiPlayer,
    validColumns
  );
  if (winningCol !== -1) {
    return winningCol;
  }

  if (chance > 0 && rng() < chance) {
    const randomIndex = Math.min(
      validColumns.length - 1,
      Math.max(0, Math.floor(rng() * validColumns.length))
    );
    return validColumns[randomIndex];
  }

  const result = minimax(
    workingBoard,
    searchDepth,
    -Infinity,
    Infinity,
    true,
    aiPlayer
  );
  return result.column;
}
