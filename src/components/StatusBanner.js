import React from 'react';
import { PLAYERS } from '../utils/gameLogic';
import DiscToken from './DiscToken';

/**
 * Accessible live status banner showing turn state, winner, or draw result.
 */
export function StatusBanner({
  currentPlayer,
  winner,
  isDraw,
  isAiMode = false,
  aiPlayer = null,
  isAiThinking = false,
  isReplaying = false,
  replayStep = 0,
  totalMoves = 0,
}) {
  const activePlayer = winner ? PLAYERS[winner] : PLAYERS[currentPlayer];
  const isAiWinner = isAiMode && winner === aiPlayer;
  const isAiCurrent = isAiMode && currentPlayer === aiPlayer;

  let message = isAiMode
    ? isAiThinking || isAiCurrent
      ? 'AI is thinking...'
      : `Your Turn (${activePlayer.colorLabel})`
    : `${activePlayer.name}'s Turn (${activePlayer.colorLabel})`;
  let stateClass = `status-banner--${activePlayer.tokenClass}`;

  if (isReplaying) {
    message = `Replay Mode: Move ${replayStep} of ${totalMoves}`;
    stateClass = 'status-banner--replay';
  } else if (winner) {
    message = isAiMode
      ? isAiWinner
        ? 'AI Wins!'
        : 'You Win!'
      : `${activePlayer.name} Wins!`;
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
      {!isDraw && !isReplaying && (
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
