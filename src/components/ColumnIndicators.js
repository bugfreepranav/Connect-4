import React from 'react';
import { COLS, getAvailableRow } from '../utils/gameLogic';
import DiscToken from './DiscToken';

/**
 * Interactive column drop bar above the board showing next-disc hover/focus previews.
 */
export function ColumnIndicators({
  board,
  currentPlayer,
  hoveredCol,
  isRoundOver,
  onSelectCol,
  onHoverCol,
}) {
  return (
    <div className="column-indicators" aria-label="Column drop selectors">
      {Array.from({ length: COLS }, (_, col) => {
        const availableRow = getAvailableRow(board, col);
        const isDisabled = isRoundOver || availableRow === -1;
        const isActive = !isDisabled && hoveredCol === col;

        return (
          <button
            key={col}
            type="button"
            className={`column-indicator ${
              isActive ? 'column-indicator--active' : ''
            }`.trim()}
            disabled={isDisabled}
            onClick={() => onSelectCol(col)}
            onMouseEnter={() => onHoverCol(col)}
            onFocus={() => onHoverCol(col)}
            aria-label={`Drop disc in column ${col + 1}`}
            data-testid={`col-indicator-${col}`}
            data-active={isActive ? 'true' : 'false'}
          >
            {isActive ? (
              <DiscToken player={currentPlayer} size="sm" isPreview />
            ) : (
              <span className="column-indicator__arrow" aria-hidden="true">
                &#9662;
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default ColumnIndicators;
