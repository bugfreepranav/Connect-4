import React, { createContext, useContext, useReducer } from 'react';
import {
  PLAYER_1,
  PLAYER_2,
  checkWinner,
  createEmptyBoard,
  getAvailableRow,
  isBoardFull,
  placeDisc,
} from '../utils/gameLogic';

export const ACTION_TYPES = {
  DROP_DISC: 'DROP_DISC',
  UNDO_MOVE: 'UNDO_MOVE',
  NEW_ROUND: 'NEW_ROUND',
  RESET_GAME: 'RESET_GAME',
};

export function createInitialState() {
  return {
    board: createEmptyBoard(),
    currentPlayer: PLAYER_1,
    startingPlayer: PLAYER_1,
    winner: null,
    winningCells: [],
    isDraw: false,
    history: [],
    scores: {
      [PLAYER_1]: 0,
      [PLAYER_2]: 0,
      draws: 0,
    },
  };
}

export function gameReducer(state, action) {
  switch (action.type) {
    case ACTION_TYPES.DROP_DISC: {
      if (state.winner !== null || state.isDraw) {
        return state;
      }

      const row = getAvailableRow(state.board, action.col);
      if (row === -1) {
        return state;
      }

      const nextBoard = placeDisc(
        state.board,
        row,
        action.col,
        state.currentPlayer
      );
      const nextHistory = [
        ...state.history,
        { row, col: action.col, player: state.currentPlayer },
      ];
      const winResult = checkWinner(nextBoard);

      if (winResult) {
        return {
          ...state,
          board: nextBoard,
          history: nextHistory,
          winner: winResult.winner,
          winningCells: winResult.winningCells,
          scores: {
            ...state.scores,
            [winResult.winner]: state.scores[winResult.winner] + 1,
          },
        };
      }

      if (isBoardFull(nextBoard)) {
        return {
          ...state,
          board: nextBoard,
          history: nextHistory,
          isDraw: true,
          scores: {
            ...state.scores,
            draws: state.scores.draws + 1,
          },
        };
      }

      return {
        ...state,
        board: nextBoard,
        history: nextHistory,
        currentPlayer:
          state.currentPlayer === PLAYER_1 ? PLAYER_2 : PLAYER_1,
      };
    }

    case ACTION_TYPES.UNDO_MOVE: {
      if (state.history.length === 0 || state.winner !== null || state.isDraw) {
        return state;
      }

      const lastMove = state.history[state.history.length - 1];
      const nextBoard = placeDisc(state.board, lastMove.row, lastMove.col, null);

      return {
        ...state,
        board: nextBoard,
        history: state.history.slice(0, -1),
        currentPlayer: lastMove.player,
      };
    }

    case ACTION_TYPES.NEW_ROUND: {
      const nextStarter =
        state.startingPlayer === PLAYER_1 ? PLAYER_2 : PLAYER_1;
      return {
        ...state,
        board: createEmptyBoard(),
        currentPlayer: nextStarter,
        startingPlayer: nextStarter,
        winner: null,
        winningCells: [],
        isDraw: false,
        history: [],
      };
    }

    case ACTION_TYPES.RESET_GAME:
      return createInitialState();

    default:
      return state;
  }
}

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialState);

  const dropDisc = (col) =>
    dispatch({ type: ACTION_TYPES.DROP_DISC, col });
  const undoMove = () => dispatch({ type: ACTION_TYPES.UNDO_MOVE });
  const startNewRound = () => dispatch({ type: ACTION_TYPES.NEW_ROUND });
  const resetGame = () => dispatch({ type: ACTION_TYPES.RESET_GAME });

  const value = {
    ...state,
    lastMove: state.history[state.history.length - 1] || null,
    canUndo:
      state.history.length > 0 && state.winner === null && !state.isDraw,
    dropDisc,
    undoMove,
    startNewRound,
    resetGame,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}
