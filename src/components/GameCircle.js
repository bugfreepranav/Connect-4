import React from 'react';
import { PLAYERS } from '../utils/gameLogic';
import DiscToken from './DiscToken';

/**
 * Reusable single cell slot in the 42-cell Connect Four board.
 */
export function GameCircle({
  row,
  col,
  value,
  occupantName,
  isWinning = false,
  isLatest = false,
  isColumnHighlighted = false,
  disabled = false,
  onColumnSelect,
  onColumnHover,
}) {
  const occupantLabel = value
    ? `${occupantName || PLAYERS[value].name} (${PLAYERS[value].colorLabel})`
    : 'Empty';

  const classes = [
    'game-circle',
    isColumnHighlighted ? 'game-circle--col-highlight' : '',
    isWinning ? 'game-circle--winning' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={classes}
      disabled={disabled}
      onClick={() => onColumnSelect(col)}
      onMouseEnter={() => onColumnHover(col)}
      onFocus={() => onColumnHover(col)}
      aria-label={`Row ${row + 1}, Column ${col + 1}: ${occupantLabel}${
        isWinning ? ', winning disc' : ''
      }`}
      data-testid={`cell-${row}-${col}`}
      data-player={value || 'empty'}
      data-winning={isWinning ? 'true' : 'false'}
    >
      <DiscToken
        player={value}
        size="lg"
        isWinning={isWinning}
        isLatest={isLatest}
        dropRow={isLatest ? row : undefined}
      />
    </button>
  );
}

export default GameCircle;
