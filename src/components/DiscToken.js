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

  return <span className={classes} aria-hidden="true" />;
}

export default DiscToken;
