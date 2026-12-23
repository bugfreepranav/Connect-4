import React, { createContext, useContext, useEffect, useReducer } from 'react';
import {
  PLAYER_1,
  PLAYER_2,
  checkWinner,
  createEmptyBoard,
  getAvailableRow,
  isBoardFull,
  placeDisc,
} from '../utils/gameLogic';
import {
  AI_DIFFICULTIES,
  AI_PLAYER,
  GAME_MODES,
  chooseAiMove,
} from '../utils/aiPlayer';

export const ACTION_TYPES = {
  DROP_DISC: 'DROP_DISC',
  UNDO_MOVE: 'UNDO_MOVE',
  NEW_ROUND: 'NEW_ROUND',
  RESET_GAME: 'RESET_GAME',
  SET_GAME_MODE: 'SET_GAME_MODE',
  SET_AI_DIFFICULTY: 'SET_AI_DIFFICULTY',
};

const AI_MOVE_DELAY_MS = 250;
export const SCORES_STORAGE_KEY = 'connect4_scores_v1';

function createEmptyScores() {
  return {
    [PLAYER_1]: 0,
    [PLAYER_2]: 0,
    draws: 0,
  };
}

function isNonNegativeInt(value) {
  return Number.isInteger(value) && value >= 0;
}

export function loadScores() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createEmptyScores();
    }
    const raw = window.localStorage.getItem(SCORES_STORAGE_KEY);
    if (!raw) {
      return createEmptyScores();
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return createEmptyScores();
    }
    return {
      [PLAYER_1]: isNonNegativeInt(parsed[PLAYER_1]) ? parsed[PLAYER_1] : 0,
      [PLAYER_2]: isNonNegativeInt(parsed[PLAYER_2]) ? parsed[PLAYER_2] : 0,
      draws: isNonNegativeInt(parsed.draws) ? parsed.draws : 0,
    };
  } catch {
    return createEmptyScores();
  }
}

export function saveScores(scores) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(SCORES_STORAGE_KEY, JSON.stringify(scores));
  } catch {
    // Ignore storage quota or disabled-storage errors.
  }
}

export function createInitialState(
  overrides = {}
) {
  return {
    board: createEmptyBoard(),
    currentPlayer: PLAYER_1,
    startingPlayer: PLAYER_1,
    winner: null,
    winningCells: [],
    isDraw: false,
    history: [],
    scores: overrides.scores || createEmptyScores(),
    gameMode: overrides.gameMode || GAME_MODES.PVP,
    aiDifficulty: overrides.aiDifficulty || 'medium',
    aiPlayer: AI_PLAYER,
  };
}

export function canUndoState(state) {
  if (state.history.length === 0 || state.winner !== null || state.isDraw) {
    return false;
  }
  if (state.gameMode === GAME_MODES.AI) {
    if (state.currentPlayer === state.aiPlayer) {
      return false;
    }
    if (
      state.history.length === 1 &&
      state.history[0].player === state.aiPlayer
    ) {
      return false;
    }
  }
  return true;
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
      if (!canUndoState(state)) {
        return state;
      }

      const lastMove = state.history[state.history.length - 1];
      if (
        state.gameMode === GAME_MODES.AI &&
        lastMove.player === state.aiPlayer &&
        state.history.length >= 2
      ) {
        const previousMove = state.history[state.history.length - 2];
        const boardWithoutAi = placeDisc(
          state.board,
          lastMove.row,
          lastMove.col,
          null
        );
        const nextBoard = placeDisc(
          boardWithoutAi,
          previousMove.row,
          previousMove.col,
          null
        );

        return {
          ...state,
          board: nextBoard,
          history: state.history.slice(0, -2),
          currentPlayer: previousMove.player,
        };
      }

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
      return createInitialState({
        gameMode: state.gameMode,
        aiDifficulty: state.aiDifficulty,
      });

    case ACTION_TYPES.SET_GAME_MODE: {
      const nextMode =
        action.mode === GAME_MODES.AI ? GAME_MODES.AI : GAME_MODES.PVP;
      if (nextMode === state.gameMode) {
        return state;
      }
      return createInitialState({
        gameMode: nextMode,
        aiDifficulty: state.aiDifficulty,
      });
    }

    case ACTION_TYPES.SET_AI_DIFFICULTY: {
      if (
        !Object.prototype.hasOwnProperty.call(
          AI_DIFFICULTIES,
          action.difficulty
        ) ||
        action.difficulty === state.aiDifficulty
      ) {
        return state;
      }
      return {
        ...state,
        aiDifficulty: action.difficulty,
      };
    }

    default:
      return state;
  }
}

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const [state, dispatch] = useReducer(gameReducer, undefined, () =>
    createInitialState({ scores: loadScores() })
  );

  useEffect(() => {
    saveScores(state.scores);
  }, [state.scores]);

  const isAiMode = state.gameMode === GAME_MODES.AI;
  const isRoundOver = state.winner !== null || state.isDraw;
  const isAiTurn =
    isAiMode && !isRoundOver && state.currentPlayer === state.aiPlayer;

  useEffect(() => {
    if (!isAiTurn) {
      return undefined;
    }

    const timerId = setTimeout(() => {
      const col = chooseAiMove(state.board, {
        aiPlayer: state.aiPlayer,
        difficulty: state.aiDifficulty,
      });
      if (col !== -1) {
        dispatch({ type: ACTION_TYPES.DROP_DISC, col });
      }
    }, AI_MOVE_DELAY_MS);

    return () => clearTimeout(timerId);
  }, [isAiTurn, state.board, state.aiPlayer, state.aiDifficulty]);

  const dropDisc = (col) => {
    if (isAiTurn) {
      return;
    }
    dispatch({ type: ACTION_TYPES.DROP_DISC, col });
  };
  const undoMove = () => dispatch({ type: ACTION_TYPES.UNDO_MOVE });
  const startNewRound = () => dispatch({ type: ACTION_TYPES.NEW_ROUND });
  const resetGame = () => dispatch({ type: ACTION_TYPES.RESET_GAME });
  const setGameMode = (mode) =>
    dispatch({ type: ACTION_TYPES.SET_GAME_MODE, mode });
  const setAiDifficulty = (difficulty) =>
    dispatch({ type: ACTION_TYPES.SET_AI_DIFFICULTY, difficulty });

  const value = {
    ...state,
    isAiMode,
    isAiTurn,
    isAiThinking: isAiTurn,
    lastMove: state.history[state.history.length - 1] || null,
    canUndo: canUndoState(state),
    dropDisc,
    undoMove,
    startNewRound,
    resetGame,
    setGameMode,
    setAiDifficulty,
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
