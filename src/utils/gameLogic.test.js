import {
  COLS,
  PLAYER_1,
  PLAYER_2,
  ROWS,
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
});
