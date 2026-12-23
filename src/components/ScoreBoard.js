import React from 'react';
import { PLAYER_1, PLAYER_2, PLAYERS } from '../utils/gameLogic';
import { AI_DIFFICULTIES } from '../utils/aiPlayer';
import PlayerBadge from './PlayerBadge';

/**
 * Scoreboard displaying Player 1, Draws/Moves counter, and Player 2.
 */
export function ScoreBoard({
  scores,
  currentPlayer,
  winner,
  isDraw,
  moveCount,
  isAiMode = false,
  aiDifficulty = 'medium',
}) {
  const isRoundOver = winner !== null || isDraw;
  const difficultyLabel = (
    Object.prototype.hasOwnProperty.call(AI_DIFFICULTIES, aiDifficulty)
      ? AI_DIFFICULTIES[aiDifficulty]
      : AI_DIFFICULTIES.medium
  ).label;

  return (
    <section className="scoreboard" aria-label="Scoreboard">
      <PlayerBadge
        playerId={PLAYER_1}
        score={scores[PLAYER_1]}
        isActive={!isRoundOver && currentPlayer === PLAYER_1}
        isWinner={winner === PLAYER_1}
        displayName={isAiMode ? 'You' : undefined}
      />
      <div className="scoreboard__center">
        <div className="scoreboard__stat">
          <span className="scoreboard__label">Draws</span>
          <span className="scoreboard__value" data-testid="draws-count">
            {scores.draws}
          </span>
        </div>
        <div className="scoreboard__divider" aria-hidden="true" />
        <div className="scoreboard__stat">
          <span className="scoreboard__label">Moves</span>
          <span className="scoreboard__value" data-testid="moves-count">
            {moveCount}
          </span>
        </div>
      </div>
      <PlayerBadge
        playerId={PLAYER_2}
        score={scores[PLAYER_2]}
        isActive={!isRoundOver && currentPlayer === PLAYER_2}
        isWinner={winner === PLAYER_2}
        displayName={isAiMode ? 'AI' : undefined}
        subtitle={
          isAiMode
            ? `${PLAYERS[PLAYER_2].colorLabel} · ${difficultyLabel}`
            : undefined
        }
      />
    </section>
  );
}

export default ScoreBoard;
