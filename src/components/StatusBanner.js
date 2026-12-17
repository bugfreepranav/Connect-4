import React from 'react';
import { PLAYERS } from '../utils/gameLogic';
import DiscToken from './DiscToken';

/**
 * Accessible live status banner showing turn state, winner, or draw result.
 */
export function StatusBanner({ currentPlayer, winner, isDraw }) {
  const activePlayer = winner ? PLAYERS[winner] : PLAYERS[currentPlayer];

  let message = `${activePlayer.name}'s Turn (${activePlayer.colorLabel})`;
  let stateClass = `status-banner--${activePlayer.tokenClass}`;

  if (winner) {
    message = `${activePlayer.name} Wins!`;
    stateClass = `status-banner--winner ${stateClass}`;
  } else if (isDraw) {
    message = "It's a Draw! Board Full";
    stateClass = 'status-banner--draw';
  }

  return (
    <div
      className={`status-banner ${stateClass}`}
      role="status"
      aria-live="polite"
      data-testid="status-banner"
    >
      {!isDraw && (
        <DiscToken
          player={winner || currentPlayer}
          size="sm"
          isWinning={Boolean(winner)}
        />
      )}
      <span className="status-banner__text">{message}</span>
    </div>
  );
}

export default StatusBanner;
