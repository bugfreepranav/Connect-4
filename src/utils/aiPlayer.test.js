import {
  PLAYER_1,
  PLAYER_2,
  ROWS,
  createEmptyBoard,
  getAvailableRow,
  placeDisc,
} from './gameLogic';
import {
  AI_DIFFICULTIES,
  chooseAiMove,
  evaluateBoard,
  getValidColumns,
  minimax,
} from './aiPlayer';

function buildBoardFromMoves(moves) {
  let board = createEmptyBoard();
  for (const [col, player] of moves) {
    const row = getAvailableRow(board, col);
    board = placeDisc(board, row, col, player);
  }
  return board;
}

describe('aiPlayer', () => {
  test('takes an immediate winning move', () => {
    // AI (PLAYER_2) has three in a row horizontally at row 5, cols 0..2
    const board = buildBoardFromMoves([
      [0, PLAYER_2],
      [1, PLAYER_2],
      [2, PLAYER_2],
      [0, PLAYER_1],
      [1, PLAYER_1],
    ]);

    expect(chooseAiMove(board, { aiPlayer: PLAYER_2, difficulty: 'easy' })).toBe(3);
    expect(
      chooseAiMove(board, { aiPlayer: PLAYER_2, difficulty: 'medium' })
    ).toBe(3);
    expect(chooseAiMove(board, { aiPlayer: PLAYER_2, difficulty: 'hard' })).toBe(3);
  });

  test("blocks opponent's immediate win on Medium and Hard", () => {
    // Human (PLAYER_1) threatens horizontal win at (5, 3)
    const horizontalThreat = buildBoardFromMoves([
      [0, PLAYER_1],
      [1, PLAYER_1],
      [2, PLAYER_1],
      [6, PLAYER_2],
      [5, PLAYER_2],
    ]);

    expect(
      chooseAiMove(horizontalThreat, {
        aiPlayer: PLAYER_2,
        difficulty: 'medium',
      })
    ).toBe(3);
    expect(
      chooseAiMove(horizontalThreat, {
        aiPlayer: PLAYER_2,
        difficulty: 'hard',
      })
    ).toBe(3);

    // Human (PLAYER_1) threatens vertical win at (2, 4)
    const verticalThreat = buildBoardFromMoves([
      [4, PLAYER_1],
      [4, PLAYER_1],
      [4, PLAYER_1],
      [0, PLAYER_2],
      [1, PLAYER_2],
    ]);

    expect(
      chooseAiMove(verticalThreat, {
        aiPlayer: PLAYER_2,
        difficulty: 'medium',
      })
    ).toBe(4);
    expect(
      chooseAiMove(verticalThreat, {
        aiPlayer: PLAYER_2,
        difficulty: 'hard',
      })
    ).toBe(4);
  });

  test('prefers center column on an empty board at Hard', () => {
    const emptyBoard = createEmptyBoard();
    expect(
      chooseAiMove(emptyBoard, { aiPlayer: PLAYER_2, difficulty: 'hard' })
    ).toBe(3);
  });

  test('never picks a full column and returns -1 when board is completely full', () => {
    // Fill center column (3) completely and verify AI skips it
    let board = createEmptyBoard();
    for (let r = 0; r < ROWS; r += 1) {
      board = placeDisc(board, r, 3, r % 2 === 0 ? PLAYER_1 : PLAYER_2);
    }

    expect(getValidColumns(board)).not.toContain(3);
    for (const difficulty of Object.keys(AI_DIFFICULTIES)) {
      const col = chooseAiMove(board, {
        aiPlayer: PLAYER_2,
        difficulty,
        randomChance: 0,
      });
      expect(col).not.toBe(3);
      expect(getAvailableRow(board, col)).not.toBe(-1);
    }

    // Fill all 42 cells completely (no winner needed to check -1 return)
    let fullBoard = createEmptyBoard();
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        fullBoard = placeDisc(fullBoard, r, c, (r + c) % 2 === 0 ? PLAYER_1 : PLAYER_2);
      }
    }
    expect(chooseAiMove(fullBoard, { aiPlayer: PLAYER_2, difficulty: 'hard' })).toBe(
      -1
    );
  });

  test('is deterministic at fixed depth without randomness and does not mutate board', () => {
    const board = buildBoardFromMoves([
      [3, PLAYER_1],
      [2, PLAYER_2],
      [3, PLAYER_1],
      [4, PLAYER_2],
      [2, PLAYER_1],
    ]);
    const snapshot = JSON.stringify(board);

    const firstMove = chooseAiMove(board, {
      aiPlayer: PLAYER_2,
      depth: 4,
      randomChance: 0,
    });
    for (let i = 0; i < 5; i += 1) {
      expect(
        chooseAiMove(board, {
          aiPlayer: PLAYER_2,
          depth: 4,
          randomChance: 0,
        })
      ).toBe(firstMove);
    }
    expect(JSON.stringify(board)).toBe(snapshot);
  });

  test('supports randomness on Easy when rng triggers while staying valid', () => {
    const board = buildBoardFromMoves([[3, PLAYER_1]]);
    const validColumns = getValidColumns(board);
    // First rng() = 0.0 triggers random branch; second rng() = 0.99 picks last valid col
    const calls = [0.0, 0.99];
    let idx = 0;
    const picked = chooseAiMove(board, {
      aiPlayer: PLAYER_2,
      difficulty: 'easy',
      rng: () => calls[idx++],
    });
    expect(picked).toBe(validColumns[validColumns.length - 1]);
  });

  test('guards against prototype difficulty keys, rng=1, and negative minimax depth', () => {
    const board = buildBoardFromMoves([[3, PLAYER_1]]);
    const validColumns = getValidColumns(board);

    // Prototype key falls back cleanly to medium preset instead of crashing
    const fallbackCol = chooseAiMove(board, {
      aiPlayer: PLAYER_2,
      difficulty: 'toString',
    });
    expect(validColumns).toContain(fallbackCol);

    // rng() returning 1.0 clamps safely to the last valid column
    const calls = [0.0, 1.0];
    let idx = 0;
    const clampedCol = chooseAiMove(board, {
      aiPlayer: PLAYER_2,
      difficulty: 'easy',
      rng: () => calls[idx++],
    });
    expect(clampedCol).toBe(validColumns[validColumns.length - 1]);

    // Negative depth returns heuristic evaluation immediately
    const negResult = minimax(
      board,
      -2,
      -Infinity,
      Infinity,
      true,
      PLAYER_2
    );
    expect(negResult).toEqual({
      column: -1,
      score: evaluateBoard(board, PLAYER_2),
    });
  });
});
