import React, {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import {
  PLAYER_1,
  PLAYER_2,
  buildBoardAtStep,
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
import { createAiWorker } from '../utils/aiWorkerClient';
import { decodeGameFromSearch } from '../utils/shareLink';
import { loadMuted, playSound, saveMuted } from '../utils/soundEffects';

export const ACTION_TYPES = {
  DROP_DISC: 'DROP_DISC',
  UNDO_MOVE: 'UNDO_MOVE',
  NEW_ROUND: 'NEW_ROUND',
  RESET_GAME: 'RESET_GAME',
  SET_GAME_MODE: 'SET_GAME_MODE',
  REQUEST_GAME_MODE: 'REQUEST_GAME_MODE',
  CONFIRM_GAME_MODE: 'CONFIRM_GAME_MODE',
  CANCEL_GAME_MODE: 'CANCEL_GAME_MODE',
  SET_AI_DIFFICULTY: 'SET_AI_DIFFICULTY',
  SET_REPLAY_STEP: 'SET_REPLAY_STEP',
  EXIT_REPLAY: 'EXIT_REPLAY',
};

const AI_MOVE_DELAY_MS = 250;
const AUTO_REPLAY_DELAY_MS = 600;
export const SCORES_STORAGE_KEY = 'connect4_scores_v1';

function createEmptyScores() {
  return {
    [PLAYER_1]: 0,
    [PLAYER_2]: 0,
    draws: 0,
  };
}

function createEmptyScoresByMode() {
  return {
    [GAME_MODES.PVP]: createEmptyScores(),
    [GAME_MODES.AI]: createEmptyScores(),
  };
}

function isNonNegativeInt(value) {
  return Number.isInteger(value) && value >= 0;
}

function sanitizeScoreBucket(bucket) {
  if (!bucket || typeof bucket !== 'object' || Array.isArray(bucket)) {
    return createEmptyScores();
  }
  return {
    [PLAYER_1]: isNonNegativeInt(bucket[PLAYER_1]) ? bucket[PLAYER_1] : 0,
    [PLAYER_2]: isNonNegativeInt(bucket[PLAYER_2]) ? bucket[PLAYER_2] : 0,
    draws: isNonNegativeInt(bucket.draws) ? bucket.draws : 0,
  };
}

export function loadScoresByMode() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createEmptyScoresByMode();
    }
    const raw = window.localStorage.getItem(SCORES_STORAGE_KEY);
    if (!raw) {
      return createEmptyScoresByMode();
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return createEmptyScoresByMode();
    }
    const hasPerModeShape =
      Object.prototype.hasOwnProperty.call(parsed, GAME_MODES.PVP) ||
      Object.prototype.hasOwnProperty.call(parsed, GAME_MODES.AI);
    if (hasPerModeShape) {
      return {
        [GAME_MODES.PVP]: sanitizeScoreBucket(parsed[GAME_MODES.PVP]),
        [GAME_MODES.AI]: sanitizeScoreBucket(parsed[GAME_MODES.AI]),
      };
    }
    // Migrate legacy flat { 1, 2, draws } payload into PvP scores.
    return {
      [GAME_MODES.PVP]: sanitizeScoreBucket(parsed),
      [GAME_MODES.AI]: createEmptyScores(),
    };
  } catch {
    return createEmptyScoresByMode();
  }
}

export function loadScores(mode = GAME_MODES.PVP) {
  const byMode = loadScoresByMode();
  return byMode[mode === GAME_MODES.AI ? GAME_MODES.AI : GAME_MODES.PVP];
}

export function saveScores(scoresByMode) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(
      SCORES_STORAGE_KEY,
      JSON.stringify(scoresByMode)
    );
  } catch {
    // Ignore storage quota or disabled-storage errors.
  }
}

export function createInitialState(overrides = {}) {
  const gameMode = overrides.gameMode || GAME_MODES.PVP;
  const scoresByMode = overrides.scoresByMode
    ? {
        [GAME_MODES.PVP]: sanitizeScoreBucket(
          overrides.scoresByMode[GAME_MODES.PVP]
        ),
        [GAME_MODES.AI]: sanitizeScoreBucket(
          overrides.scoresByMode[GAME_MODES.AI]
        ),
      }
    : createEmptyScoresByMode();
  if (overrides.scores) {
    scoresByMode[gameMode] = sanitizeScoreBucket(overrides.scores);
  }

  return {
    board: createEmptyBoard(),
    currentPlayer: PLAYER_1,
    startingPlayer: PLAYER_1,
    winner: null,
    winningCells: [],
    isDraw: false,
    history: [],
    replayStep: null,
    scoresByMode,
    scores: scoresByMode[gameMode],
    gameMode,
    pendingGameMode: null,
    aiDifficulty: overrides.aiDifficulty || 'medium',
    aiPlayer: AI_PLAYER,
  };
}

export function canUndoState(state) {
  if (state.history.length === 0 || state.replayStep !== null) {
    return false;
  }
  if (state.gameMode === GAME_MODES.AI) {
    const isRoundOver = state.winner !== null || state.isDraw;
    if (!isRoundOver && state.currentPlayer === state.aiPlayer) {
      return false;
    }
    const lastMove = state.history[state.history.length - 1];
    if (lastMove.player === state.aiPlayer && state.history.length < 2) {
      return false;
    }
  }
  return true;
}

export function gameReducer(state, action) {
  switch (action.type) {
    case ACTION_TYPES.DROP_DISC: {
      if (
        state.winner !== null ||
        state.isDraw ||
        state.pendingGameMode ||
        state.replayStep !== null
      ) {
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
        const nextModeScores = {
          ...state.scores,
          [winResult.winner]: state.scores[winResult.winner] + 1,
        };
        return {
          ...state,
          board: nextBoard,
          history: nextHistory,
          winner: winResult.winner,
          winningCells: winResult.winningCells,
          scoresByMode: {
            ...state.scoresByMode,
            [state.gameMode]: nextModeScores,
          },
          scores: nextModeScores,
        };
      }

      if (isBoardFull(nextBoard)) {
        const nextModeScores = {
          ...state.scores,
          draws: state.scores.draws + 1,
        };
        return {
          ...state,
          board: nextBoard,
          history: nextHistory,
          isDraw: true,
          scoresByMode: {
            ...state.scoresByMode,
            [state.gameMode]: nextModeScores,
          },
          scores: nextModeScores,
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

      let nextModeScores = state.scores;
      if (state.winner !== null) {
        nextModeScores = {
          ...state.scores,
          [state.winner]: Math.max(0, state.scores[state.winner] - 1),
        };
      } else if (state.isDraw) {
        nextModeScores = {
          ...state.scores,
          draws: Math.max(0, state.scores.draws - 1),
        };
      }
      const nextScoresByMode =
        nextModeScores === state.scores
          ? state.scoresByMode
          : {
              ...state.scoresByMode,
              [state.gameMode]: nextModeScores,
            };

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
          winner: null,
          winningCells: [],
          isDraw: false,
          pendingGameMode: null,
          scoresByMode: nextScoresByMode,
          scores: nextModeScores,
        };
      }

      const nextBoard = placeDisc(state.board, lastMove.row, lastMove.col, null);

      return {
        ...state,
        board: nextBoard,
        history: state.history.slice(0, -1),
        currentPlayer: lastMove.player,
        winner: null,
        winningCells: [],
        isDraw: false,
        pendingGameMode: null,
        scoresByMode: nextScoresByMode,
        scores: nextModeScores,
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
        pendingGameMode: null,
        replayStep: null,
      };
    }

    case ACTION_TYPES.RESET_GAME: {
      const nextScoresByMode = {
        ...state.scoresByMode,
        [state.gameMode]: createEmptyScores(),
      };
      return createInitialState({
        gameMode: state.gameMode,
        aiDifficulty: state.aiDifficulty,
        scoresByMode: nextScoresByMode,
      });
    }

    case ACTION_TYPES.SET_GAME_MODE: {
      const nextMode =
        action.mode === GAME_MODES.AI ? GAME_MODES.AI : GAME_MODES.PVP;
      if (nextMode === state.gameMode) {
        return state.pendingGameMode
          ? { ...state, pendingGameMode: null }
          : state;
      }
      return createInitialState({
        gameMode: nextMode,
        aiDifficulty: state.aiDifficulty,
        scoresByMode: state.scoresByMode,
      });
    }

    case ACTION_TYPES.REQUEST_GAME_MODE: {
      const nextMode =
        action.mode === GAME_MODES.AI ? GAME_MODES.AI : GAME_MODES.PVP;
      if (nextMode === state.gameMode) {
        return state.pendingGameMode
          ? { ...state, pendingGameMode: null }
          : state;
      }
      const isRoundInProgress =
        state.history.length > 0 && state.winner === null && !state.isDraw;
      if (!isRoundInProgress) {
        return createInitialState({
          gameMode: nextMode,
          aiDifficulty: state.aiDifficulty,
          scoresByMode: state.scoresByMode,
        });
      }
      return {
        ...state,
        pendingGameMode: nextMode,
      };
    }

    case ACTION_TYPES.CONFIRM_GAME_MODE: {
      if (!state.pendingGameMode) {
        return state;
      }
      return createInitialState({
        gameMode: state.pendingGameMode,
        aiDifficulty: state.aiDifficulty,
        scoresByMode: state.scoresByMode,
      });
    }

    case ACTION_TYPES.CANCEL_GAME_MODE: {
      if (!state.pendingGameMode) {
        return state;
      }
      return {
        ...state,
        pendingGameMode: null,
      };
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

    case ACTION_TYPES.SET_REPLAY_STEP: {
      if (state.history.length === 0) {
        return state;
      }
      const nextStep = Math.max(
        0,
        Math.min(state.history.length, action.step)
      );
      if (state.replayStep === nextStep) {
        return state;
      }
      return {
        ...state,
        replayStep: nextStep,
        pendingGameMode: null,
      };
    }

    case ACTION_TYPES.EXIT_REPLAY: {
      if (state.replayStep === null) {
        return state;
      }
      return {
        ...state,
        replayStep: null,
      };
    }

    default:
      return state;
  }
}

const GameContext = createContext(null);

export function hydrateInitialState(
  search = typeof window !== 'undefined' ? window.location.search : ''
) {
  const scoresByMode = loadScoresByMode();
  const decoded = decodeGameFromSearch(search);
  if (!decoded) {
    return createInitialState({ scoresByMode });
  }

  // Replay moves with empty scores so opening a shared link never inflates localStorage.
  let hydrated = createInitialState({
    gameMode: decoded.gameMode,
    aiDifficulty: decoded.aiDifficulty,
  });
  for (const col of decoded.moves) {
    hydrated = gameReducer(hydrated, { type: ACTION_TYPES.DROP_DISC, col });
  }

  return {
    ...hydrated,
    scoresByMode,
    scores: scoresByMode[decoded.gameMode],
  };
}

export function GameProvider({ children }) {
  const [state, dispatch] = useReducer(gameReducer, undefined, () =>
    hydrateInitialState()
  );
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(() => loadMuted());
  const prevHistoryLengthRef = useRef(state.history.length);

  useEffect(() => {
    saveScores(state.scoresByMode);
  }, [state.scoresByMode]);

  useEffect(() => {
    saveMuted(isMuted);
  }, [isMuted]);

  useEffect(() => {
    const prevLen = prevHistoryLengthRef.current;
    prevHistoryLengthRef.current = state.history.length;
    if (state.history.length > prevLen) {
      if (state.winner !== null) {
        playSound('win', { muted: isMuted });
      } else if (state.isDraw) {
        playSound('draw', { muted: isMuted });
      } else {
        playSound('drop', { muted: isMuted });
      }
    }
  }, [state.history.length, state.winner, state.isDraw, isMuted]);

  const isAiMode = state.gameMode === GAME_MODES.AI;
  const isRoundOver = state.winner !== null || state.isDraw;
  const isModeSwitchPending = Boolean(state.pendingGameMode);
  const isReplaying = state.replayStep !== null;
  const isAiTurn =
    isAiMode &&
    !isRoundOver &&
    !isModeSwitchPending &&
    !isReplaying &&
    state.currentPlayer === state.aiPlayer;
  const aiRequestIdRef = useRef(0);

  useEffect(() => {
    if (!isAutoPlaying || !isReplaying) {
      return undefined;
    }
    if (state.replayStep >= state.history.length) {
      setIsAutoPlaying(false);
      return undefined;
    }
    const timerId = setTimeout(() => {
      dispatch({
        type: ACTION_TYPES.SET_REPLAY_STEP,
        step: state.replayStep + 1,
      });
    }, AUTO_REPLAY_DELAY_MS);
    return () => clearTimeout(timerId);
  }, [isAutoPlaying, isReplaying, state.replayStep, state.history.length]);

  useEffect(() => {
    if (!isAiTurn) {
      return undefined;
    }

    aiRequestIdRef.current += 1;
    const requestId = aiRequestIdRef.current;
    let cancelled = false;
    let worker = null;

    const cleanupWorker = () => {
      if (worker) {
        worker.terminate();
        worker = null;
      }
    };

    const commitMove = (col) => {
      if (
        cancelled ||
        requestId !== aiRequestIdRef.current ||
        !Number.isInteger(col) ||
        col === -1
      ) {
        return;
      }
      dispatch({ type: ACTION_TYPES.DROP_DISC, col });
    };

    const runFallback = () => {
      const col = chooseAiMove(state.board, {
        aiPlayer: state.aiPlayer,
        difficulty: state.aiDifficulty,
      });
      commitMove(col);
    };

    const timerId = setTimeout(() => {
      if (cancelled || requestId !== aiRequestIdRef.current) {
        return;
      }

      if (state.aiDifficulty === 'hard') {
        worker = createAiWorker();
        if (worker) {
          worker.onmessage = (event) => {
            const { requestId: replyId, column } = event.data || {};
            if (replyId !== requestId) {
              return;
            }
            cleanupWorker();
            commitMove(column);
          };
          worker.onerror = () => {
            cleanupWorker();
            runFallback();
          };
          try {
            worker.postMessage({
              requestId,
              board: state.board,
              aiPlayer: state.aiPlayer,
              difficulty: state.aiDifficulty,
            });
            return;
          } catch {
            cleanupWorker();
          }
        }
      }

      runFallback();
    }, AI_MOVE_DELAY_MS);

    return () => {
      cancelled = true;
      aiRequestIdRef.current += 1;
      clearTimeout(timerId);
      cleanupWorker();
    };
  }, [isAiTurn, state.board, state.aiPlayer, state.aiDifficulty]);

  const dropDisc = (col) => {
    if (isAiTurn || isModeSwitchPending || isReplaying) {
      return;
    }
    dispatch({ type: ACTION_TYPES.DROP_DISC, col });
  };
  const undoMove = () => {
    if (canUndoState(state)) {
      playSound('undo', { muted: isMuted });
    }
    setIsAutoPlaying(false);
    dispatch({ type: ACTION_TYPES.UNDO_MOVE });
  };
  const toggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      if (!next) {
        playSound('ui', { muted: false });
      }
      return next;
    });
  };
  const startNewRound = () => {
    setIsAutoPlaying(false);
    dispatch({ type: ACTION_TYPES.NEW_ROUND });
  };
  const resetGame = () => {
    setIsAutoPlaying(false);
    dispatch({ type: ACTION_TYPES.RESET_GAME });
  };
  const setGameMode = (mode) => {
    setIsAutoPlaying(false);
    dispatch({ type: ACTION_TYPES.REQUEST_GAME_MODE, mode });
  };
  const confirmGameMode = () => {
    setIsAutoPlaying(false);
    dispatch({ type: ACTION_TYPES.CONFIRM_GAME_MODE });
  };
  const cancelGameMode = () =>
    dispatch({ type: ACTION_TYPES.CANCEL_GAME_MODE });
  const setAiDifficulty = (difficulty) =>
    dispatch({ type: ACTION_TYPES.SET_AI_DIFFICULTY, difficulty });
  const enterReplay = (step = 0) => {
    setIsAutoPlaying(false);
    dispatch({ type: ACTION_TYPES.SET_REPLAY_STEP, step });
  };
  const stepReplayBack = () => {
    setIsAutoPlaying(false);
    const nextStep =
      state.replayStep === null
        ? Math.max(0, state.history.length - 1)
        : Math.max(0, state.replayStep - 1);
    dispatch({ type: ACTION_TYPES.SET_REPLAY_STEP, step: nextStep });
  };
  const stepReplayForward = () => {
    setIsAutoPlaying(false);
    if (state.replayStep === null) {
      return;
    }
    dispatch({
      type: ACTION_TYPES.SET_REPLAY_STEP,
      step: Math.min(state.history.length, state.replayStep + 1),
    });
  };
  const exitReplay = () => {
    setIsAutoPlaying(false);
    dispatch({ type: ACTION_TYPES.EXIT_REPLAY });
  };
  const toggleAutoReplay = () => {
    if (state.history.length === 0) {
      return;
    }
    if (!isReplaying || state.replayStep >= state.history.length) {
      dispatch({ type: ACTION_TYPES.SET_REPLAY_STEP, step: 0 });
      setIsAutoPlaying(true);
      return;
    }
    setIsAutoPlaying((prev) => !prev);
  };

  const displayBoard = isReplaying
    ? buildBoardAtStep(state.history, state.replayStep)
    : state.board;
  const displayLastMove = isReplaying
    ? state.replayStep > 0
      ? state.history[state.replayStep - 1]
      : null
    : state.history[state.history.length - 1] || null;
  const displayWinningCells = isReplaying
    ? state.replayStep === state.history.length
      ? state.winningCells
      : []
    : state.winningCells;

  const value = {
    ...state,
    isAiMode,
    isAiTurn,
    isAiThinking: isAiTurn,
    isModeSwitchPending,
    isReplaying,
    isAutoPlaying,
    isMuted,
    displayBoard,
    displayWinningCells,
    lastMove: displayLastMove,
    canUndo: canUndoState(state),
    dropDisc,
    undoMove,
    toggleMute,
    startNewRound,
    resetGame,
    setGameMode,
    confirmGameMode,
    cancelGameMode,
    setAiDifficulty,
    enterReplay,
    stepReplayBack,
    stepReplayForward,
    exitReplay,
    toggleAutoReplay,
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
