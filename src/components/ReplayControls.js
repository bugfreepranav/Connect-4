import React from 'react';
import ActionButton from './ActionButton';

/**
 * Controls for stepping through move history and auto-replaying moves.
 */
export function ReplayControls({
  totalMoves,
  replayStep,
  isReplaying,
  isAutoPlaying,
  onEnterReplay,
  onStepBack,
  onStepForward,
  onJumpToStart,
  onToggleAutoPlay,
  onExitReplay,
}) {
  if (totalMoves === 0) {
    return null;
  }

  if (!isReplaying) {
    return (
      <div
        className="replay-controls"
        role="group"
        aria-label="Move replay controls"
      >
        <ActionButton
          variant="ghost"
          onClick={onStepBack}
          ariaLabel="Step backward in move history"
        >
          &#9664; Step Back
        </ActionButton>
        <ActionButton
          variant="ghost"
          onClick={onToggleAutoPlay}
          ariaLabel="Auto-replay moves from start"
        >
          &#9654; Replay Game
        </ActionButton>
        <ActionButton
          variant="ghost"
          onClick={() => onEnterReplay(0)}
          ariaLabel="Jump to start of move replay"
        >
          Start (0/{totalMoves})
        </ActionButton>
      </div>
    );
  }

  return (
    <div
      className="replay-controls replay-controls--active"
      role="group"
      aria-label="Move replay controls"
      data-testid="replay-controls"
    >
      <span
        className="replay-controls__label"
        role="status"
        aria-live="polite"
        data-testid="replay-status"
      >
        Replay: {replayStep} / {totalMoves}
      </span>
      <div className="replay-controls__buttons">
        <ActionButton
          variant="secondary"
          onClick={onJumpToStart}
          disabled={replayStep === 0}
          ariaLabel="Jump to start of replay"
        >
          |&laquo;
        </ActionButton>
        <ActionButton
          variant="secondary"
          onClick={onStepBack}
          disabled={replayStep === 0}
          ariaLabel="Step backward in replay"
        >
          &lsaquo; Prev
        </ActionButton>
        <ActionButton
          variant="secondary"
          onClick={onToggleAutoPlay}
          ariaLabel={isAutoPlaying ? 'Pause auto-replay' : 'Play auto-replay'}
        >
          {isAutoPlaying ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton
          variant="secondary"
          onClick={onStepForward}
          disabled={replayStep >= totalMoves}
          ariaLabel="Step forward in replay"
        >
          Next &rsaquo;
        </ActionButton>
        <ActionButton
          variant="primary"
          onClick={onExitReplay}
          ariaLabel="Exit replay and return to live game"
        >
          Live
        </ActionButton>
      </div>
    </div>
  );
}

export default ReplayControls;
