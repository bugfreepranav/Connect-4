import React from 'react';
import { PLAYERS } from '../utils/gameLogic';

/**
 * Reusable Connect Four disc visual token used across board slots, previews, and badges.
 */
export function DiscToken({
  player = null,
  size = 'md',
  isWinning = false,
  isLatest = false,
  isPreview = false,
  dropRow,
}) {
  const playerClass = player ? PLAYERS[player]?.tokenClass : 'empty';
  const classes = [
    'disc-token',
    `disc-token--${playerClass}`,
    `disc-token--${size}`,
    isWinning ? 'disc-token--winning' : '',
    isLatest ? 'disc-token--latest' : '',
    isPreview ? 'disc-token--preview' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const style =
    isLatest && Number.isInteger(dropRow) && dropRow >= 0
      ? { '--drop-offset': `-${(dropRow + 1) * 112}%` }
      : undefined;

  return <span className={classes} style={style} aria-hidden="true" />;
}

export default DiscToken;
