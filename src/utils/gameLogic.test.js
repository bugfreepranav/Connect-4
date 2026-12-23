import {
  COLS,
  PLAYER_1,
  PLAYER_2,
  ROWS,
  buildBoardAtStep,
  checkWinner,
  createEmptyBoard,
  getAvailableRow,
  isBoardFull,
  placeDisc,
} from './gameLogic';

describe('gameLogic', () => {
  test('createEmptyBoard creates a 6x7 (42-cell) empty board', () => {
    const board = createEmptyBoard();
    expect(board).toHaveLength(ROWS);
    expect(board.every((row) => row.length === COLS)).toBe(true);
    expect(board.flat()).toHaveLength(42);
    expect(board.flat().every((cell) => cell === null)).toBe(true);
  });

  test('getAvailableRow returns bottom-most open row and -1 when full', () => {
    let board = createEmptyBoard();
    expect(getAvailableRow(board, 2)).toBe(5);

    for (let r = ROWS - 1; r >= 0; r -= 1) {
      expect(getAvailableRow(board, 2)).toBe(r);
      board = placeDisc(board, r, 2, PLAYER_1);
    }

    expect(getAvailableRow(board, 2)).toBe(-1);
    expect(getAvailableRow(board, -1)).toBe(-1);
    expect(getAvailableRow(board, 7)).toBe(-1);
    expect(getAvailableRow(board, Number.NaN)).toBe(-1);
    expect(getAvailableRow(board, 1.5)).toBe(-1);
  });

  test('checkWinner detects horizontal, vertical, and both diagonal wins', () => {
    // Horizontal
    let board = createEmptyBoard();
    for (let c = 1; c <= 4; c += 1) {
      board = placeDisc(board, 5, c, PLAYER_1);
    }
    expect(checkWinner(board)).toEqual({
      winner: PLAYER_1,
      winningCells: [
        [5, 1],
        [5, 2],
        [5, 3],
        [5, 4],
      ],
    });

    // Vertical
    board = createEmptyBoard();
    for (let r = 2; r <= 5; r += 1) {
      board = placeDisc(board, r, 3, PLAYER_2);
    }
    expect(checkWinner(board)).toEqual({
      winner: PLAYER_2,
      winningCells: [
        [2, 3],
        [3, 3],
        [4, 3],
        [5, 3],
      ],
    });

    // Diagonal down-right
    board = createEmptyBoard();
    for (let i = 0; i < 4; i += 1) {
      board = placeDisc(board, i + 1, i + 1, PLAYER_1);
    }
    expect(checkWinner(board)).toEqual({
      winner: PLAYER_1,
      winningCells: [
        [1, 1],
        [2, 2],
        [3, 3],
        [4, 4],
      ],
    });

    // Diagonal down-left
    board = createEmptyBoard();
    for (let i = 0; i < 4; i += 1) {
      board = placeDisc(board, 2 + i, 5 - i, PLAYER_2);
    }
    expect(checkWinner(board)).toEqual({
      winner: PLAYER_2,
      winningCells: [
        [2, 5],
        [3, 4],
        [4, 3],
        [5, 2],
      ],
    });
  });

  test('isBoardFull returns true only when all 42 cells are occupied', () => {
    let board = createEmptyBoard();
    expect(isBoardFull(board)).toBe(false);

    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        board = placeDisc(board, r, c, (r + c) % 2 === 0 ? PLAYER_1 : PLAYER_2);
      }
    }
    expect(isBoardFull(board)).toBe(true);
  });

  test('checkWinner returns full 5- and 6-cell contiguous lines', () => {
    // Bridge a 5-cell horizontal line at row 5, cols 1..5
    let board5 = createEmptyBoard();
    [1, 2, 4, 5, 3].forEach((c) => {
      board5 = placeDisc(board5, 5, c, PLAYER_1);
    });
    expect(checkWinner(board5)).toEqual({
      winner: PLAYER_1,
      winningCells: [
        [5, 1],
        [5, 2],
        [5, 3],
        [5, 4],
        [5, 5],
      ],
    });

    // Bridge a 6-cell vertical line in col 0, rows 0..5
    let board6 = createEmptyBoard();
    for (let r = 0; r < ROWS; r += 1) {
      board6 = placeDisc(board6, r, 0, PLAYER_2);
    }
    expect(checkWinner(board6)).toEqual({
      winner: PLAYER_2,
      winningCells: [
        [0, 0],
        [1, 0],
        [2, 0],
        [3, 0],
        [4, 0],
        [5, 0],
      ],
    });
  });

  test('placeDisc returns original board unchanged when indices are out of bounds', () => {
    const board = createEmptyBoard();
    expect(placeDisc(board, -1, 0, PLAYER_1)).toBe(board);
    expect(placeDisc(board, ROWS, 0, PLAYER_1)).toBe(board);
    expect(placeDisc(board, 0, -1, PLAYER_1)).toBe(board);
    expect(placeDisc(board, 0, COLS, PLAYER_1)).toBe(board);
    expect(placeDisc(board, Number.NaN, 0, PLAYER_1)).toBe(board);
    expect(placeDisc(board, 1.5, 2, PLAYER_1)).toBe(board);
  });

  test('buildBoardAtStep reconstructs board state accurately and clamps step', () => {
    const history = [
      { row: 5, col: 3, player: PLAYER_1 },
      { row: 4, col: 3, player: PLAYER_2 },
      { row: 5, col: 2, player: PLAYER_1 },
    ];

    const empty = buildBoardAtStep(history, -5);
    expect(empty.flat().every((cell) => cell === null)).toBe(true);

    const step1 = buildBoardAtStep(history, 1);
    expect(step1[5][3]).toBe(PLAYER_1);
    expect(step1[4][3]).toBeNull();

    const stepEnd = buildBoardAtStep(history, 99);
    expect(stepEnd[5][3]).toBe(PLAYER_1);
    expect(stepEnd[4][3]).toBe(PLAYER_2);
    expect(stepEnd[5][2]).toBe(PLAYER_1);
  });
});
