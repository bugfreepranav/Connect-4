import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { COLS, PLAYERS, getAvailableRow } from '../utils/gameLogic';
import ColumnIndicators from './ColumnIndicators';
import GameCircle from './GameCircle';

const CENTER_COL = Math.floor(COLS / 2);

function getNextPlayableCol(board, currentCol, delta) {
  if (currentCol === null) {
    if (getAvailableRow(board, CENTER_COL) !== -1) {
      return CENTER_COL;
    }
    for (let col = 0; col < COLS; col += 1) {
      if (getAvailableRow(board, col) !== -1) {
        return col;
      }
    }
    return null;
  }

  for (let step = 1; step <= COLS; step += 1) {
    const candidate = (currentCol + delta * step + COLS) % COLS;
    if (getAvailableRow(board, candidate) !== -1) {
      return candidate;
    }
  }
  return null;
}

function isEditableTarget(target) {
  if (!target || typeof target.tagName !== 'string') {
    return false;
  }
  const tag = target.tagName.toUpperCase();
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    Boolean(target.isContentEditable)
  );
}

function isNativeInteractiveTarget(target) {
  if (!target || typeof target.tagName !== 'string') {
    return false;
  }
  const tag = target.tagName.toUpperCase();
  return tag === 'BUTTON' || tag === 'A' || isEditableTarget(target);
}

/**
 * Renders the 7x6 (42-cell) Connect Four board, ARIA grid rows/cells, and keyboard controls.
 */
export function GameBoard({ isModalOpen = false }) {
  const {
    displayBoard,
    currentPlayer,
    winner,
    displayWinningCells,
    isDraw,
    lastMove,
    isAiMode,
    aiPlayer,
    isAiTurn,
    isReplaying,
    dropDisc,
    stepReplayBack,
    stepReplayForward,
    exitReplay,
  } = useGame();

  const [hoveredCol, setHoveredCol] = useState(null);
  const boardWrapperRef = useRef(null);
  const isRoundOver = winner !== null || isDraw;
  const isBoardLocked = isRoundOver || isAiTurn || isReplaying;

  const winningKeySet = useMemo(
    () => new Set(displayWinningCells.map(([r, c]) => `${r}-${c}`)),
    [displayWinningCells]
  );

  const handleSelectCol = (col) => {
    if (!isBoardLocked) {
      dropDisc(col);
    }
  };

  useEffect(() => {
    if (isModalOpen) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        isEditableTarget(event.target)
      ) {
        return;
      }

      if (isReplaying) {
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          stepReplayBack();
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          stepReplayForward();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          exitReplay();
        }
        return;
      }

      if (isBoardLocked) {
        return;
      }

      if (event.key >= '1' && event.key <= '7') {
        const col = Number(event.key) - 1;
        if (getAvailableRow(displayBoard, col) !== -1) {
          event.preventDefault();
          setHoveredCol(col);
          dropDisc(col);
        }
        return;
      }

      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        const delta = event.key === 'ArrowRight' ? 1 : -1;
        const nextCol = getNextPlayableCol(displayBoard, hoveredCol, delta);
        if (nextCol !== null) {
          setHoveredCol(nextCol);
          boardWrapperRef.current
            ?.querySelector(`[data-testid="col-indicator-${nextCol}"]`)
            ?.focus();
        }
        return;
      }

      if (
        (event.key === 'Enter' || event.key === ' ') &&
        !isNativeInteractiveTarget(event.target) &&
        hoveredCol !== null &&
        getAvailableRow(displayBoard, hoveredCol) !== -1
      ) {
        event.preventDefault();
        dropDisc(hoveredCol);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isBoardLocked,
    isModalOpen,
    isReplaying,
    displayBoard,
    hoveredCol,
    dropDisc,
    stepReplayBack,
    stepReplayForward,
    exitReplay,
  ]);

  return (
    <section
      ref={boardWrapperRef}
      className="board-wrapper"
      aria-label="Connect Four board"
      onMouseLeave={() => setHoveredCol(null)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setHoveredCol(null);
        }
      }}
    >
      <ColumnIndicators
        board={displayBoard}
        currentPlayer={currentPlayer}
        hoveredCol={hoveredCol}
        isRoundOver={isBoardLocked}
        onSelectCol={handleSelectCol}
        onHoverCol={setHoveredCol}
      />

      <div
        className={`game-board${isReplaying ? ' game-board--replaying' : ''}`}
        role="grid"
        aria-label="6 by 7 Connect Four grid"
      >
        {displayWinningCells.length >= 2 && (
          <svg
            className="win-line-overlay"
            viewBox="0 0 7 6"
            preserveAspectRatio="none"
            aria-hidden="true"
            data-testid="win-line-overlay"
          >
            <line
              className="win-line-overlay__line"
              data-testid="win-line"
              x1={displayWinningCells[0][1] + 0.5}
              y1={displayWinningCells[0][0] + 0.5}
              x2={displayWinningCells[displayWinningCells.length - 1][1] + 0.5}
              y2={displayWinningCells[displayWinningCells.length - 1][0] + 0.5}
              pathLength={1}
            />
          </svg>
        )}
        {displayBoard.map((rowValues, rowIndex) => (
          <div key={rowIndex} className="game-board__row" role="row">
            {rowValues.map((cellValue, colIndex) => {
              const cellKey = `${rowIndex}-${colIndex}`;
              const isWinning = winningKeySet.has(cellKey);
              const isLatest =
                Boolean(lastMove) &&
                lastMove.row === rowIndex &&
                lastMove.col === colIndex;
              const isColPlayable =
                !isBoardLocked && getAvailableRow(displayBoard, colIndex) !== -1;
              const occupantName = cellValue
                ? isAiMode
                  ? cellValue === aiPlayer
                    ? 'AI'
                    : 'You'
                  : PLAYERS[cellValue].name
                : undefined;

              return (
                <div key={cellKey} className="game-board__cell" role="gridcell">
                  <GameCircle
                    row={rowIndex}
                    col={colIndex}
                    value={cellValue}
                    occupantName={occupantName}
                    isWinning={isWinning}
                    isLatest={isLatest}
                    isColumnHighlighted={isColPlayable && hoveredCol === colIndex}
                    disabled={!isColPlayable}
                    onColumnSelect={handleSelectCol}
                    onColumnHover={setHoveredCol}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}

export default GameBoard;
