import React from 'react';
import ActionButton from './ActionButton';

/**
 * Action bar for undo, round restart, score reset, rules modal, and share link.
 */
export function GameControls({
  canUndo,
  isRoundOver,
  onUndo,
  onNewRound,
  onResetGame,
  onOpenRules,
  onShareLink,
  shareFeedback = '',
  isMuted = false,
  onToggleMute,
}) {
  return (
    <div className="game-controls-wrapper">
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
        {onShareLink && (
          <ActionButton
            variant="ghost"
            onClick={onShareLink}
            ariaLabel="Copy shareable link to current game"
          >
            Share Link
          </ActionButton>
        )}
        {onToggleMute && (
          <ActionButton
            variant={isMuted ? 'secondary' : 'ghost'}
            onClick={onToggleMute}
            ariaLabel={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            ariaPressed={isMuted}
          >
            {isMuted ? 'Sound: Off' : 'Sound: On'}
          </ActionButton>
        )}
      </div>
      {shareFeedback && (
        <p
          className="share-status"
          role="status"
          aria-live="polite"
          data-testid="share-status"
        >
          {shareFeedback}
        </p>
      )}
    </div>
  );
}

export default GameControls;
