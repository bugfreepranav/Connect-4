import { act, fireEvent, render, screen } from '@testing-library/react';
import App from './App';
import {
  ACTION_TYPES,
  SCORES_STORAGE_KEY,
  createInitialState,
  gameReducer,
  loadScores,
  loadScoresByMode,
} from './context/GameContext';
import { createAiWorker } from './utils/aiWorkerClient';
import { GAME_MODES } from './utils/aiPlayer';
import { MUTE_STORAGE_KEY } from './utils/soundEffects';
import { COLS, PLAYER_1, PLAYER_2, ROWS } from './utils/gameLogic';

describe('Connect Four App', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    createAiWorker.mockReset();
    createAiWorker.mockReturnValue(null);
  });
  test('renders a 42-cell board and 7 column drop indicators', () => {
    render(<App />);
    const cells = screen.getAllByTestId(/^cell-\d+-\d+$/);
    expect(cells).toHaveLength(ROWS * COLS);
    expect(cells).toHaveLength(42);

    const indicators = screen.getAllByTestId(/^col-indicator-\d+$/);
    expect(indicators).toHaveLength(7);
    expect(screen.getByTestId('status-banner')).toHaveTextContent(
      "Player 1's Turn (Red)"
    );
  });

  test('supports turn-based column drops, stacking, and undo', () => {
    render(<App />);

    // Player 1 drops in column 0 -> bottom row (5, 0)
    fireEvent.click(screen.getByTestId('cell-0-0'));
    expect(screen.getByTestId('cell-5-0')).toHaveAttribute('data-player', '1');
    expect(screen.getByTestId('status-banner')).toHaveTextContent(
      "Player 2's Turn (Yellow)"
    );

    // Player 2 drops in column 0 -> stacks at row (4, 0)
    fireEvent.click(screen.getByTestId('cell-2-0'));
    expect(screen.getByTestId('cell-4-0')).toHaveAttribute('data-player', '2');
    expect(screen.getByTestId('moves-count')).toHaveTextContent('2');

    // Undo restores Player 2's turn and clears cell (4, 0)
    fireEvent.click(screen.getByRole('button', { name: /undo last move/i }));
    expect(screen.getByTestId('cell-4-0')).toHaveAttribute(
      'data-player',
      'empty'
    );
    expect(screen.getByTestId('status-banner')).toHaveTextContent(
      "Player 2's Turn (Yellow)"
    );
    expect(screen.getByTestId('moves-count')).toHaveTextContent('1');
  });

  test('detects a win, highlights 4 winning cells, updates score, and supports play again', () => {
    render(<App />);

    // P1: col 0 (5,0), P2: col 0 (4,0)
    // P1: col 1 (5,1), P2: col 1 (4,1)
    // P1: col 2 (5,2), P2: col 2 (4,2)
    // P1: col 3 (5,3) -> horizontal win
    fireEvent.click(screen.getByTestId('col-indicator-0'));
    fireEvent.click(screen.getByTestId('col-indicator-0'));
    fireEvent.click(screen.getByTestId('col-indicator-1'));
    fireEvent.click(screen.getByTestId('col-indicator-1'));
    fireEvent.click(screen.getByTestId('col-indicator-2'));
    fireEvent.click(screen.getByTestId('col-indicator-2'));
    fireEvent.click(screen.getByTestId('col-indicator-3'));

    expect(screen.getByTestId('status-banner')).toHaveTextContent(
      'Player 1 Wins!'
    );
    expect(screen.getByLabelText('Player 1 score')).toHaveTextContent('1');

    for (let c = 0; c < 4; c += 1) {
      expect(screen.getByTestId(`cell-5-${c}`)).toHaveAttribute(
        'data-winning',
        'true'
      );
      expect(screen.getByTestId(`cell-5-${c}`)).toHaveAttribute(
        'aria-label',
        expect.stringContaining('winning disc')
      );
    }

    // Play Again resets board, alternates starter to Player 2, keeps score
    fireEvent.click(screen.getByRole('button', { name: /start a new round/i }));
    expect(screen.getByTestId('cell-5-0')).toHaveAttribute(
      'data-player',
      'empty'
    );
    expect(screen.getByTestId('status-banner')).toHaveTextContent(
      "Player 2's Turn (Yellow)"
    );
    expect(screen.getByLabelText('Player 1 score')).toHaveTextContent('1');

    // Reset Scores clears scores and returns turn to Player 1
    fireEvent.click(
      screen.getByRole('button', { name: /reset all scores and board/i })
    );
    expect(screen.getByLabelText('Player 1 score')).toHaveTextContent('0');
    expect(screen.getByTestId('status-banner')).toHaveTextContent(
      "Player 1's Turn (Red)"
    );
  });

  test('detects a full-board draw without any winner', () => {
    render(<App />);

    // Verified 42-move draw sequence:
    // Cols 0,1,4,5 = [1,2,1,2,1,2] bottom-to-top; Cols 2,3,6 = [2,1,2,1,2,1].
    // Max consecutive discs in any horizontal, vertical, or diagonal line is 2.
    const drawMoves = [
      0, 2, 2, 0, 0, 2, 2, 0, 0, 2, 2, 0,
      1, 3, 3, 1, 1, 3, 3, 1, 1, 3, 3, 1,
      4, 6, 6, 4, 4, 6, 6, 4, 4, 6, 6, 4,
      5, 5, 5, 5, 5, 5,
    ];

    drawMoves.forEach((col) => {
      fireEvent.click(screen.getByTestId(`col-indicator-${col}`));
    });

    expect(screen.getByTestId('moves-count')).toHaveTextContent('42');
    expect(screen.getByTestId('status-banner')).toHaveTextContent(
      "It's a Draw! Board Full"
    );
    expect(screen.getByTestId('draws-count')).toHaveTextContent('1');
  });

  test('opens and closes the rules modal', () => {
    render(<App />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const rulesBtn = screen.getByRole('button', {
      name: /how to play connect four/i,
    });
    rulesBtn.focus();
    fireEvent.click(rulesBtn);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();

    const gotItBtn = screen.getByRole('button', { name: /got it/i });
    expect(gotItBtn).toHaveFocus();

    fireEvent.click(gotItBtn);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(rulesBtn).toHaveFocus();
  });

  test('supports single-player vs AI mode, AI turn, paired undo, and difficulty switching', () => {
    jest.useFakeTimers();
    try {
      render(<App />);

      fireEvent.click(
        screen.getByRole('button', { name: /play single-player mode against ai/i })
      );
      expect(screen.getByText('You')).toBeInTheDocument();
      expect(screen.getByText('AI')).toBeInTheDocument();
      expect(screen.getByLabelText('Your score')).toHaveTextContent('0');
      expect(screen.getByLabelText('AI score')).toHaveTextContent('0');
      expect(
        screen.getByRole('button', { name: /set ai difficulty to easy/i })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /set ai difficulty to medium/i })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /set ai difficulty to hard/i })
      ).toBeInTheDocument();
      expect(screen.getByTestId('status-banner')).toHaveTextContent(
        'Your Turn (Red)'
      );

      // Human drops in column 3; board locks and shows AI thinking until timer fires
      fireEvent.click(screen.getByTestId('col-indicator-3'));
      expect(screen.getByTestId('cell-5-3')).toHaveAttribute('data-player', '1');
      expect(screen.getByTestId('status-banner')).toHaveTextContent(
        'AI is thinking...'
      );
      expect(screen.getByTestId('col-indicator-0')).toBeDisabled();
      expect(screen.getByRole('button', { name: /undo last move/i })).toBeDisabled();

      // Advance timer so AI places its response disc
      act(() => {
        jest.advanceTimersByTime(300);
      });
      expect(screen.getByTestId('moves-count')).toHaveTextContent('2');
      expect(screen.getByTestId('status-banner')).toHaveTextContent(
        'Your Turn (Red)'
      );

      // Undo in AI mode removes both AI's reply and human's move
      fireEvent.click(screen.getByRole('button', { name: /undo last move/i }));
      expect(screen.getByTestId('moves-count')).toHaveTextContent('0');
      expect(screen.getByTestId('cell-5-3')).toHaveAttribute(
        'data-player',
        'empty'
      );
      expect(screen.getByTestId('status-banner')).toHaveTextContent(
        'Your Turn (Red)'
      );

      // Mid-game mode switch requires confirmation; Keep Playing preserves round and resumes AI
      fireEvent.click(screen.getByTestId('col-indicator-2'));
      expect(screen.getByTestId('status-banner')).toHaveTextContent(
        'AI is thinking...'
      );
      fireEvent.click(
        screen.getByRole('button', { name: /play two-player mode/i })
      );
      expect(screen.getByTestId('mode-switch-confirm')).toBeInTheDocument();
      // Pending confirmation pauses AI timer
      act(() => {
        jest.advanceTimersByTime(300);
      });
      expect(screen.getByTestId('moves-count')).toHaveTextContent('1');

      // Cancel keeps the round alive
      fireEvent.click(
        screen.getByRole('button', { name: /keep playing current round/i })
      );
      expect(
        screen.queryByTestId('mode-switch-confirm')
      ).not.toBeInTheDocument();
      expect(screen.getByTestId('status-banner')).toHaveTextContent(
        'AI is thinking...'
      );

      // Re-open confirmation and confirm switch to 2 Players cleanly
      fireEvent.click(
        screen.getByRole('button', { name: /play two-player mode/i })
      );
      fireEvent.click(
        screen.getByRole('button', { name: /switch mode/i })
      );
      act(() => {
        jest.advanceTimersByTime(300);
      });
      expect(screen.getByTestId('moves-count')).toHaveTextContent('0');
      expect(screen.getByTestId('status-banner')).toHaveTextContent(
        "Player 1's Turn (Red)"
      );
      // Also test switching difficulty and that Play Again lets AI start first
      fireEvent.click(
        screen.getByRole('button', { name: /play single-player mode against ai/i })
      );
      fireEvent.click(
        screen.getByRole('button', { name: /set ai difficulty to easy/i })
      );
      expect(
        screen.getByRole('button', { name: /set ai difficulty to easy/i })
      ).toHaveAttribute('aria-pressed', 'true');
      fireEvent.click(screen.getByRole('button', { name: /start a new round/i }));
      expect(screen.getByTestId('status-banner')).toHaveTextContent(
        'AI is thinking...'
      );
      act(() => {
        jest.advanceTimersByTime(300);
      });
      expect(screen.getByTestId('moves-count')).toHaveTextContent('1');
      expect(screen.getByRole('button', { name: /undo last move/i })).toBeDisabled();
    } finally {
      jest.useRealTimers();
    }
  });

  test('clears column focus preview on blur and ignores prototype difficulty keys', () => {
    render(<App />);
    const col0 = screen.getByTestId('col-indicator-0');
    fireEvent.focus(col0);
    expect(col0).toHaveClass('column-indicator--active');

    fireEvent.blur(col0, { relatedTarget: document.body });
    expect(col0).not.toHaveClass('column-indicator--active');

    const initial = createInitialState();
    const unchanged = gameReducer(initial, {
      type: ACTION_TYPES.SET_AI_DIFFICULTY,
      difficulty: 'toString',
    });
    expect(unchanged).toBe(initial);
  });

  test('persists per-mode scores, preserves them across mode switches, migrates legacy data, and guards corruption', () => {
    const { unmount } = render(<App />);

    // Quick P1 horizontal win in 2 Players mode
    [0, 0, 1, 1, 2, 2, 3].forEach((col) => {
      fireEvent.click(screen.getByTestId(`col-indicator-${col}`));
    });
    expect(screen.getByLabelText('Player 1 score')).toHaveTextContent('1');
    expect(JSON.parse(window.localStorage.getItem(SCORES_STORAGE_KEY))).toEqual({
      [GAME_MODES.PVP]: { [PLAYER_1]: 1, [PLAYER_2]: 0, draws: 0 },
      [GAME_MODES.AI]: { [PLAYER_1]: 0, [PLAYER_2]: 0, draws: 0 },
    });

    // Switching to vs AI shows AI mode scores without overwriting PvP scores
    fireEvent.click(
      screen.getByRole('button', { name: /play single-player mode against ai/i })
    );
    expect(screen.getByLabelText('Your score')).toHaveTextContent('0');
    expect(JSON.parse(window.localStorage.getItem(SCORES_STORAGE_KEY))).toEqual({
      [GAME_MODES.PVP]: { [PLAYER_1]: 1, [PLAYER_2]: 0, draws: 0 },
      [GAME_MODES.AI]: { [PLAYER_1]: 0, [PLAYER_2]: 0, draws: 0 },
    });

    // Switching back to 2 Players restores PvP score intact
    fireEvent.click(
      screen.getByRole('button', { name: /play two-player mode/i })
    );
    expect(screen.getByLabelText('Player 1 score')).toHaveTextContent('1');

    // Remounting reads persisted per-mode scores back
    unmount();
    render(<App />);
    expect(screen.getByLabelText('Player 1 score')).toHaveTextContent('1');

    // Reset in AI mode clears only AI bucket without wiping PvP score
    window.localStorage.setItem(
      SCORES_STORAGE_KEY,
      JSON.stringify({
        [GAME_MODES.PVP]: { [PLAYER_1]: 1, [PLAYER_2]: 2, draws: 0 },
        [GAME_MODES.AI]: { [PLAYER_1]: 3, [PLAYER_2]: 4, draws: 1 },
      })
    );
    const resetAiState = gameReducer(
      createInitialState({
        gameMode: GAME_MODES.AI,
        scoresByMode: loadScoresByMode(),
      }),
      { type: ACTION_TYPES.RESET_GAME }
    );
    expect(resetAiState.scoresByMode).toEqual({
      [GAME_MODES.PVP]: { [PLAYER_1]: 1, [PLAYER_2]: 2, draws: 0 },
      [GAME_MODES.AI]: { [PLAYER_1]: 0, [PLAYER_2]: 0, draws: 0 },
    });

    // Reset button in 2 Players clears persisted PvP score
    fireEvent.click(
      screen.getByRole('button', { name: /reset all scores and board/i })
    );
    expect(JSON.parse(window.localStorage.getItem(SCORES_STORAGE_KEY))).toEqual({
      [GAME_MODES.PVP]: { [PLAYER_1]: 0, [PLAYER_2]: 0, draws: 0 },
      [GAME_MODES.AI]: { [PLAYER_1]: 0, [PLAYER_2]: 0, draws: 0 },
    });

    // Legacy flat payload migrates into PvP bucket
    window.localStorage.setItem(
      SCORES_STORAGE_KEY,
      JSON.stringify({ [PLAYER_1]: 2, [PLAYER_2]: 1, draws: 3 })
    );
    expect(loadScoresByMode()).toEqual({
      [GAME_MODES.PVP]: { [PLAYER_1]: 2, [PLAYER_2]: 1, draws: 3 },
      [GAME_MODES.AI]: { [PLAYER_1]: 0, [PLAYER_2]: 0, draws: 0 },
    });

    // Corrupted JSON, arrays, negative numbers, and non-integers fall back safely
    window.localStorage.setItem(SCORES_STORAGE_KEY, '{not-valid-json');
    expect(loadScores()).toEqual({ [PLAYER_1]: 0, [PLAYER_2]: 0, draws: 0 });

    window.localStorage.setItem(SCORES_STORAGE_KEY, JSON.stringify([1, 2, 3]));
    expect(loadScores()).toEqual({ [PLAYER_1]: 0, [PLAYER_2]: 0, draws: 0 });

    window.localStorage.setItem(
      SCORES_STORAGE_KEY,
      JSON.stringify({ [PLAYER_1]: -3, [PLAYER_2]: 2.5, draws: 4 })
    );
    expect(loadScores()).toEqual({ [PLAYER_1]: 0, [PLAYER_2]: 0, draws: 4 });
  });

  test('renders valid ARIA grid hierarchy with 6 rows and 42 gridcells', () => {
    render(<App />);
    const grid = screen.getByRole('grid', {
      name: /6 by 7 connect four grid/i,
    });
    const rows = screen.getAllByRole('row');
    const cells = screen.getAllByRole('gridcell');
    expect(grid).toBeInTheDocument();
    expect(rows).toHaveLength(6);
    expect(cells).toHaveLength(42);
    rows.forEach((row) => {
      expect(row.querySelectorAll('[role="gridcell"]')).toHaveLength(7);
    });
  });

  test('supports keyboard play (1-7, ArrowLeft/ArrowRight, Enter/Space) and ignores blocked states', () => {
    jest.useFakeTimers();
    try {
      render(<App />);

      // Number key '3' drops Player 1 in column index 2
      fireEvent.keyDown(document.body, { key: '3' });
      expect(screen.getByTestId('cell-5-2')).toHaveAttribute('data-player', '1');
      expect(screen.getByTestId('cell-5-2')).toHaveAttribute(
        'aria-label',
        'Row 6, Column 3: Player 1 (Red)'
      );

      // ArrowRight moves focus/active indicator to column index 3; ArrowLeft returns to 2
      fireEvent.keyDown(document.body, { key: 'ArrowRight' });
      expect(screen.getByTestId('col-indicator-3')).toHaveAttribute(
        'data-active',
        'true'
      );
      expect(screen.getByTestId('col-indicator-3')).toHaveFocus();

      fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
      expect(screen.getByTestId('col-indicator-2')).toHaveAttribute(
        'data-active',
        'true'
      );

      // Enter on non-button target drops in active column (2 -> stacks at row 4)
      fireEvent.keyDown(document.body, { key: 'Enter' });
      expect(screen.getByTestId('cell-4-2')).toHaveAttribute('data-player', '2');

      // Space on non-button target drops in active column (2 -> stacks at row 3)
      fireEvent.keyDown(document.body, { key: ' ' });
      expect(screen.getByTestId('cell-3-2')).toHaveAttribute('data-player', '1');

      // Keys are ignored while RulesModal is open; Escape closes modal and Tab stays trapped
      const rulesBtn = screen.getByRole('button', {
        name: /how to play connect four/i,
      });
      fireEvent.click(rulesBtn);
      const gotItBtn = screen.getByRole('button', { name: /got it/i });
      expect(gotItBtn).toHaveFocus();
      fireEvent.keyDown(gotItBtn, { key: 'Tab' });
      expect(gotItBtn).toHaveFocus();
      fireEvent.keyDown(gotItBtn, { key: 'Tab', shiftKey: true });
      expect(gotItBtn).toHaveFocus();

      fireEvent.keyDown(document.body, { key: '1' });
      expect(screen.getByTestId('cell-5-0')).toHaveAttribute(
        'data-player',
        'empty'
      );
      fireEvent.keyDown(gotItBtn, { key: 'Escape' });
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      // Win the round via keyboard and verify keys are ignored after game over
      fireEvent.keyDown(document.body, { key: '1' }); // P2 -> (5,0)
      fireEvent.keyDown(document.body, { key: '2' }); // P1 -> (5,1)
      fireEvent.keyDown(document.body, { key: '1' }); // P2 -> (4,0)
      fireEvent.keyDown(document.body, { key: '4' }); // P1 -> (5,3)
      fireEvent.keyDown(document.body, { key: '1' }); // P2 -> (3,0)
      fireEvent.keyDown(document.body, { key: '6' }); // P1 -> (5,5)
      fireEvent.keyDown(document.body, { key: '1' }); // P2 -> (2,0) vertical win
      expect(screen.getByTestId('status-banner')).toHaveTextContent(
        'Player 2 Wins!'
      );
      const movesBefore = screen.getByTestId('moves-count').textContent;
      fireEvent.keyDown(document.body, { key: '7' });
      expect(screen.getByTestId('moves-count')).toHaveTextContent(movesBefore);

      // In vs AI mode, aria-labels reflect You/AI and keys are ignored during AI turn
      fireEvent.click(
        screen.getByRole('button', { name: /play single-player mode against ai/i })
      );
      fireEvent.keyDown(document.body, { key: '4' });
      expect(screen.getByTestId('cell-5-3')).toHaveAttribute(
        'aria-label',
        'Row 6, Column 4: You (Red)'
      );
      expect(screen.getByTestId('status-banner')).toHaveTextContent(
        'AI is thinking...'
      );
      fireEvent.keyDown(document.body, { key: '1' });
      expect(screen.getByTestId('cell-5-0')).toHaveAttribute(
        'data-player',
        'empty'
      );

      act(() => {
        jest.advanceTimersByTime(300);
      });
      expect(screen.getByTestId('moves-count')).toHaveTextContent('2');
      const aiCells = screen
        .getAllByTestId(/^cell-\d+-\d+$/)
        .filter((el) => el.getAttribute('data-player') === '2');
      expect(aiCells).toHaveLength(1);
      expect(aiCells[0]).toHaveAttribute(
        'aria-label',
        expect.stringContaining('AI (Yellow)')
      );
    } finally {
      jest.useRealTimers();
    }
  });

  test('uses Web Worker for Hard AI, ignores stale results, and falls back on worker error', () => {
    jest.useFakeTimers();
    const workers = [];
    createAiWorker.mockImplementation(() => {
      const worker = {
        onmessage: null,
        onerror: null,
        postMessage: jest.fn(),
        terminate: jest.fn(),
      };
      workers.push(worker);
      return worker;
    });

    try {
      render(<App />);
      fireEvent.click(
        screen.getByRole('button', { name: /play single-player mode against ai/i })
      );
      fireEvent.click(
        screen.getByRole('button', { name: /set ai difficulty to hard/i })
      );

      // Move 1: worker responds with matching requestId -> commits column 2
      fireEvent.click(screen.getByTestId('col-indicator-3'));
      act(() => {
        jest.advanceTimersByTime(300);
      });
      expect(workers).toHaveLength(1);
      const firstRequest = workers[0].postMessage.mock.calls[0][0];
      expect(firstRequest.difficulty).toBe('hard');

      // Mismatched requestId is ignored
      act(() => {
        workers[0].onmessage({
          data: { requestId: firstRequest.requestId + 99, column: 0 },
        });
      });
      expect(screen.getByTestId('moves-count')).toHaveTextContent('1');

      act(() => {
        workers[0].onmessage({
          data: { requestId: firstRequest.requestId, column: 2 },
        });
      });
      expect(screen.getByTestId('cell-5-2')).toHaveAttribute('data-player', '2');
      expect(workers[0].terminate).toHaveBeenCalledTimes(1);

      // Move 2: request switch back to 2 Players while worker is running -> terminates and ignores late reply
      fireEvent.click(screen.getByTestId('col-indicator-3'));
      act(() => {
        jest.advanceTimersByTime(300);
      });
      expect(workers).toHaveLength(2);
      const secondRequest = workers[1].postMessage.mock.calls[0][0];

      fireEvent.click(
        screen.getByRole('button', { name: /play two-player mode/i })
      );
      expect(workers[1].terminate).toHaveBeenCalledTimes(1);

      act(() => {
        workers[1].onmessage({
          data: { requestId: secondRequest.requestId, column: 1 },
        });
      });
      expect(screen.getByTestId('moves-count')).toHaveTextContent('3');

      fireEvent.click(
        screen.getByRole('button', { name: /switch mode/i })
      );
      expect(screen.getByTestId('moves-count')).toHaveTextContent('0');

      // Move 3: worker error triggers synchronous fallback cleanly
      fireEvent.click(
        screen.getByRole('button', { name: /play single-player mode against ai/i })
      );
      fireEvent.click(screen.getByTestId('col-indicator-3'));
      act(() => {
        jest.advanceTimersByTime(300);
      });
      expect(workers).toHaveLength(3);
      act(() => {
        workers[2].onerror(new Error('worker failed'));
      });
      expect(workers[2].terminate).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('moves-count')).toHaveTextContent('2');
    } finally {
      jest.useRealTimers();
    }
  });

  test('supports post-game undo rolling back win/draw scores in 2P and AI modes', () => {
    // 2P win -> undo rolls back winner, highlights, and score
    render(<App />);
    [0, 0, 1, 1, 2, 2, 3].forEach((col) => {
      fireEvent.click(screen.getByTestId(`col-indicator-${col}`));
    });
    expect(screen.getByTestId('status-banner')).toHaveTextContent(
      'Player 1 Wins!'
    );
    expect(screen.getByLabelText('Player 1 score')).toHaveTextContent('1');

    const undoBtn = screen.getByRole('button', { name: /undo last move/i });
    expect(undoBtn).toBeEnabled();
    fireEvent.click(undoBtn);
    expect(screen.getByTestId('status-banner')).toHaveTextContent(
      "Player 1's Turn (Red)"
    );
    expect(screen.getByLabelText('Player 1 score')).toHaveTextContent('0');
    expect(screen.getByTestId('cell-5-3')).toHaveAttribute(
      'data-player',
      'empty'
    );
    expect(screen.getByTestId('cell-5-0')).toHaveAttribute(
      'data-winning',
      'false'
    );

    // 2P draw -> undo decrements draw count and resumes play
    let drawState = createInitialState();
    const drawMoves = [
      0, 2, 2, 0, 0, 2, 2, 0, 0, 2, 2, 0,
      1, 3, 3, 1, 1, 3, 3, 1, 1, 3, 3, 1,
      4, 6, 6, 4, 4, 6, 6, 4, 4, 6, 6, 4,
      5, 5, 5, 5, 5, 5,
    ];
    drawMoves.forEach((col) => {
      drawState = gameReducer(drawState, { type: ACTION_TYPES.DROP_DISC, col });
    });
    expect(drawState.isDraw).toBe(true);
    expect(drawState.scores.draws).toBe(1);
    const undoneDraw = gameReducer(drawState, { type: ACTION_TYPES.UNDO_MOVE });
    expect(undoneDraw.isDraw).toBe(false);
    expect(undoneDraw.scores.draws).toBe(0);
    expect(undoneDraw.history).toHaveLength(41);

    // AI win -> undo removes both AI's winning move and human's preceding move
    let aiWin = createInitialState({ gameMode: GAME_MODES.AI });
    [0, 2, 1, 2, 4, 2, 5, 2].forEach((col) => {
      aiWin = gameReducer(aiWin, { type: ACTION_TYPES.DROP_DISC, col });
    });
    expect(aiWin.winner).toBe(PLAYER_2);
    expect(aiWin.scores[PLAYER_2]).toBe(1);
    const undoneAiWin = gameReducer(aiWin, { type: ACTION_TYPES.UNDO_MOVE });
    expect(undoneAiWin.winner).toBeNull();
    expect(undoneAiWin.scores[PLAYER_2]).toBe(0);
    expect(undoneAiWin.history).toHaveLength(6);
    expect(undoneAiWin.currentPlayer).toBe(PLAYER_1);

    // Human win in AI mode -> undo removes only human's winning move
    let humanWin = createInitialState({ gameMode: GAME_MODES.AI });
    [0, 0, 1, 1, 2, 2, 3].forEach((col) => {
      humanWin = gameReducer(humanWin, { type: ACTION_TYPES.DROP_DISC, col });
    });
    expect(humanWin.winner).toBe(PLAYER_1);
    expect(humanWin.scores[PLAYER_1]).toBe(1);
    const undoneHumanWin = gameReducer(humanWin, {
      type: ACTION_TYPES.UNDO_MOVE,
    });
    expect(undoneHumanWin.winner).toBeNull();
    expect(undoneHumanWin.scores[PLAYER_1]).toBe(0);
    expect(undoneHumanWin.history).toHaveLength(6);
    expect(undoneHumanWin.currentPlayer).toBe(PLAYER_1);
  });

  test('supports move replay (step back/forward, auto-play/pause, keyboard, AI pause, undo lock)', () => {
    jest.useFakeTimers();
    try {
      render(<App />);

      // Replay controls hidden on empty board
      expect(
        screen.queryByRole('group', { name: /move replay controls/i })
      ).not.toBeInTheDocument();

      // Play a 7-move P1 win in 2P mode
      [0, 0, 1, 1, 2, 2, 3].forEach((col) => {
        fireEvent.click(screen.getByTestId(`col-indicator-${col}`));
      });
      expect(screen.getByTestId('status-banner')).toHaveTextContent(
        'Player 1 Wins!'
      );

      // Step backward enters replay mode at move 6/7, clears winning highlights, disables Undo
      fireEvent.click(
        screen.getByRole('button', { name: /step backward in move history/i })
      );
      expect(screen.getByTestId('replay-status')).toHaveTextContent(
        'Replay: 6 / 7'
      );
      expect(screen.getByTestId('status-banner')).toHaveTextContent(
        'Replay Mode: Move 6 of 7'
      );
      expect(screen.getByTestId('cell-5-3')).toHaveAttribute(
        'data-player',
        'empty'
      );
      expect(screen.getByTestId('cell-5-0')).toHaveAttribute(
        'data-winning',
        'false'
      );
      expect(
        screen.getByRole('button', { name: /undo last move/i })
      ).toBeDisabled();

      // Drop keys are ignored during replay; ArrowRight restores move 7/7 + winning highlight
      fireEvent.keyDown(document.body, { key: '6' });
      expect(screen.getByTestId('cell-5-5')).toHaveAttribute(
        'data-player',
        'empty'
      );
      fireEvent.keyDown(document.body, { key: 'ArrowRight' });
      expect(screen.getByTestId('replay-status')).toHaveTextContent(
        'Replay: 7 / 7'
      );
      expect(screen.getByTestId('cell-5-3')).toHaveAttribute('data-player', '1');
      expect(screen.getByTestId('cell-5-0')).toHaveAttribute(
        'data-winning',
        'true'
      );

      // Auto-replay starts from move 0 and advances on timer; Pause stops it
      fireEvent.click(screen.getByRole('button', { name: /play auto-replay/i }));
      expect(screen.getByTestId('replay-status')).toHaveTextContent(
        'Replay: 0 / 7'
      );
      act(() => {
        jest.advanceTimersByTime(650);
      });
      expect(screen.getByTestId('replay-status')).toHaveTextContent(
        'Replay: 1 / 7'
      );
      fireEvent.click(
        screen.getByRole('button', { name: /pause auto-replay/i })
      );
      act(() => {
        jest.advanceTimersByTime(1300);
      });
      expect(screen.getByTestId('replay-status')).toHaveTextContent(
        'Replay: 1 / 7'
      );

      // Escape exits replay back to live game
      fireEvent.keyDown(document.body, { key: 'Escape' });
      expect(screen.getByTestId('status-banner')).toHaveTextContent(
        'Player 1 Wins!'
      );
      expect(
        screen.getByRole('button', { name: /undo last move/i })
      ).toBeEnabled();

      // Replay pauses AI turn when entered mid-game in vs AI mode
      fireEvent.click(
        screen.getByRole('button', { name: /play single-player mode against ai/i })
      );
      fireEvent.click(screen.getByTestId('col-indicator-3'));
      expect(screen.getByTestId('status-banner')).toHaveTextContent(
        'AI is thinking...'
      );
      fireEvent.click(
        screen.getByRole('button', { name: /step backward in move history/i })
      );
      expect(screen.getByTestId('replay-status')).toHaveTextContent(
        'Replay: 0 / 1'
      );
      act(() => {
        jest.advanceTimersByTime(500);
      });
      expect(screen.getByTestId('moves-count')).toHaveTextContent('1');

      // Exiting replay resumes AI turn cleanly
      fireEvent.click(
        screen.getByRole('button', { name: /exit replay and return to live game/i })
      );
      expect(screen.getByTestId('status-banner')).toHaveTextContent(
        'AI is thinking...'
      );
      act(() => {
        jest.advanceTimersByTime(300);
      });
      expect(screen.getByTestId('moves-count')).toHaveTextContent('2');
    } finally {
      jest.useRealTimers();
    }
  });

  test('renders aria-hidden win-line overlay on win and hides it during earlier replay steps or undo', () => {
    render(<App />);
    expect(screen.queryByTestId('win-line-overlay')).not.toBeInTheDocument();

    [0, 0, 1, 1, 2, 2, 3].forEach((col) => {
      fireEvent.click(screen.getByTestId(`col-indicator-${col}`));
    });

    const overlay = screen.getByTestId('win-line-overlay');
    const line = screen.getByTestId('win-line');
    expect(overlay).toHaveAttribute('aria-hidden', 'true');
    expect(line).toHaveAttribute('x1', '0.5');
    expect(line).toHaveAttribute('y1', '5.5');
    expect(line).toHaveAttribute('x2', '3.5');
    expect(line).toHaveAttribute('y2', '5.5');

    // Step back in replay hides win line; stepping forward restores it
    fireEvent.click(
      screen.getByRole('button', { name: /step backward in move history/i })
    );
    expect(screen.queryByTestId('win-line-overlay')).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /step forward in replay/i })
    );
    expect(screen.getByTestId('win-line-overlay')).toBeInTheDocument();

    // Exit replay and undo removes win line
    fireEvent.click(
      screen.getByRole('button', { name: /exit replay and return to live game/i })
    );
    fireEvent.click(screen.getByRole('button', { name: /undo last move/i }));
    expect(screen.queryByTestId('win-line-overlay')).not.toBeInTheDocument();
  });

  test('sets row-aware --drop-offset on latest dropped disc and clears it on previous disc', () => {
    render(<App />);

    // First drop in column 0 lands at bottom row (index 5 -> -672%)
    fireEvent.click(screen.getByTestId('col-indicator-0'));
    const firstDisc = screen
      .getByTestId('cell-5-0')
      .querySelector('.disc-token');
    expect(firstDisc).toHaveClass('disc-token--latest');
    expect(firstDisc.style.getPropertyValue('--drop-offset')).toBe('-672%');

    // Second drop in column 0 lands at row index 4 -> -560%, clearing previous disc
    fireEvent.click(screen.getByTestId('col-indicator-0'));
    const secondDisc = screen
      .getByTestId('cell-4-0')
      .querySelector('.disc-token');
    expect(secondDisc).toHaveClass('disc-token--latest');
    expect(secondDisc.style.getPropertyValue('--drop-offset')).toBe('-560%');
    expect(firstDisc).not.toHaveClass('disc-token--latest');
    expect(firstDisc.style.getPropertyValue('--drop-offset')).toBe('');
  });

  test('hydrates game state from shareable URL without polluting scores and copies share link', async () => {
    window.history.replaceState(null, '', '/?m=0011223');
    render(<App />);

    expect(screen.getByTestId('status-banner')).toHaveTextContent(
      'Player 1 Wins!'
    );
    expect(screen.getByTestId('win-line-overlay')).toBeInTheDocument();
    expect(screen.getByTestId('moves-count')).toHaveTextContent('7');
    // Saved scoreboard must remain 0 when opening a shared link
    expect(screen.getByLabelText('Player 1 score')).toHaveTextContent('0');

    // Share Link with clipboard API copies URL and shows feedback
    const originalClipboard = navigator.clipboard;
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    try {
      fireEvent.click(
        screen.getByRole('button', { name: /copy shareable link/i })
      );
      expect(await screen.findByTestId('share-status')).toHaveTextContent(
        'Link copied!'
      );
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining('?m=0011223')
      );
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        value: originalClipboard,
        configurable: true,
      });
    }
  });

  test('toggles sound mute button and persists preference in localStorage', () => {
    const { unmount } = render(<App />);

    const muteBtn = screen.getByRole('button', { name: /mute sound effects/i });
    expect(muteBtn).toHaveAttribute('aria-pressed', 'false');
    expect(muteBtn).toHaveTextContent('Sound: On');

    fireEvent.click(muteBtn);
    const unmuteBtn = screen.getByRole('button', {
      name: /unmute sound effects/i,
    });
    expect(unmuteBtn).toHaveAttribute('aria-pressed', 'true');
    expect(unmuteBtn).toHaveTextContent('Sound: Off');
    expect(window.localStorage.getItem(MUTE_STORAGE_KEY)).toBe('true');

    // Remounting reads persisted mute state
    unmount();
    render(<App />);
    expect(
      screen.getByRole('button', { name: /unmute sound effects/i })
    ).toHaveAttribute('aria-pressed', 'true');
  });
});
