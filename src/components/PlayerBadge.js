import React from 'react';
import { PLAYERS } from '../utils/gameLogic';
import DiscToken from './DiscToken';

/**
 * Reusable player card showing disc color, name, score, and turn/win status.
 */
export function PlayerBadge({ playerId, score, isActive, isWinner }) {
  const player = PLAYERS[playerId];
  const classes = [
    'player-badge',
    `player-badge--${player.tokenClass}`,
    isActive ? 'player-badge--active' : '',
    isWinner ? 'player-badge--winner' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} data-testid={`player-badge-${playerId}`}>
      <div className="player-badge__identity">
        <DiscToken player={playerId} size="sm" isWinning={isWinner} />
        <div className="player-badge__text">
          <span className="player-badge__name">{player.name}</span>
          <span className="player-badge__color">{player.colorLabel}</span>
        </div>
      </div>
      <div className="player-badge__score" aria-label={`${player.name} score`}>
        {score}
      </div>
    </div>
  );
}

export default PlayerBadge;
