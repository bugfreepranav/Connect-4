import React, { useMemo, useState } from 'react';
import { useGame } from '../context/GameContext';
import { getAvailableRow } from '../utils/gameLogic';
import ColumnIndicators from './ColumnIndicators';
import GameCircle from './GameCircle';

/**
 * Renders the 7x6 (42-cell) Connect Four board and interactive column indicators.
 */
export function GameBoard() {
  const {
    board,
    currentPlayer,
    winner,
    winningCells,
    isDraw,
    lastMove,
    isAiTurn,
    dropDisc,
  } = useGame();

  const [hoveredCol, setHoveredCol] = useState(null);
  const isRoundOver = winner !== null || isDraw;
  const isBoardLocked = isRoundOver || isAiTurn;

  const winningKeySet = useMemo(
    () => new Set(winningCells.map(([r, c]) => `${r}-${c}`)),
    [winningCells]
  );

  const handleSelectCol = (col) => {
    if (!isBoardLocked) {
      dropDisc(col);
    }
  };

  return (
    <section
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
        board={board}
        currentPlayer={currentPlayer}
        hoveredCol={hoveredCol}
        isRoundOver={isBoardLocked}
        onSelectCol={handleSelectCol}
        onHoverCol={setHoveredCol}
      />

      <div className="game-board" role="grid" aria-label="6 by 7 Connect Four grid">
        {board.map((rowValues, rowIndex) =>
          rowValues.map((cellValue, colIndex) => {
            const cellKey = `${rowIndex}-${colIndex}`;
            const isWinning = winningKeySet.has(cellKey);
            const isLatest =
              Boolean(lastMove) &&
              lastMove.row === rowIndex &&
              lastMove.col === colIndex;
            const isColPlayable =
              !isBoardLocked && getAvailableRow(board, colIndex) !== -1;

            return (
              <GameCircle
                key={cellKey}
                row={rowIndex}
                col={colIndex}
                value={cellValue}
                isWinning={isWinning}
                isLatest={isLatest}
                isColumnHighlighted={isColPlayable && hoveredCol === colIndex}
                disabled={!isColPlayable}
                onColumnSelect={handleSelectCol}
                onColumnHover={setHoveredCol}
              />
            );
          })
        )}
      </div>
    </section>
  );
}

export default GameBoard;
