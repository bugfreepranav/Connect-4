import React from 'react';
import ActionButton from './ActionButton';

/**
 * Action bar for undo, round restart, score reset, and rules modal toggle.
 */
export function GameControls({
  canUndo,
  isRoundOver,
  onUndo,
  onNewRound,
  onResetGame,
  onOpenRules,
}) {
  return (
    <div className="game-controls" role="group" aria-label="Game controls">
      <ActionButton
        variant="secondary"
        onClick={onUndo}
        disabled={!canUndo}
        ariaLabel="Undo last move"
      >
        Undo Move
      </ActionButton>
      <ActionButton
        variant={isRoundOver ? 'primary' : 'secondary'}
        onClick={onNewRound}
        ariaLabel="Start a new round"
      >
        {isRoundOver ? 'Play Again' : 'Restart Round'}
      </ActionButton>
      <ActionButton
        variant="ghost"
        onClick={onResetGame}
        ariaLabel="Reset all scores and board"
      >
        Reset Scores
      </ActionButton>
      <ActionButton
        variant="ghost"
        onClick={onOpenRules}
        ariaLabel="How to play Connect Four"
      >
        Rules
      </ActionButton>
    </div>
  );
}

export default GameControls;
