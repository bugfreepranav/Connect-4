import { act, fireEvent, render, screen } from '@testing-library/react';
import App from './App';
import {
  ACTION_TYPES,
  createInitialState,
  gameReducer,
} from './context/GameContext';
import { COLS, ROWS } from './utils/gameLogic';

describe('Connect Four App', () => {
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

      // Switching back to 2 Players during AI turn cancels pending AI move cleanly
      fireEvent.click(screen.getByTestId('col-indicator-2'));
      expect(screen.getByTestId('status-banner')).toHaveTextContent(
        'AI is thinking...'
      );
      fireEvent.click(
        screen.getByRole('button', { name: /play two-player mode/i })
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
});
