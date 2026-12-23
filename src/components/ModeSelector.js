import React from 'react';
import { AI_DIFFICULTIES, GAME_MODES } from '../utils/aiPlayer';
import ActionButton from './ActionButton';

const DIFFICULTY_LIST = Object.values(AI_DIFFICULTIES);

/**
 * Mode switcher for 2-player vs single-player AI, difficulty levels, and mid-game switch confirmation.
 */
export function ModeSelector({
  gameMode,
  aiDifficulty,
  pendingGameMode = null,
  onModeChange,
  onConfirmModeChange,
  onCancelModeChange,
  onDifficultyChange,
}) {
  const isAiMode = gameMode === GAME_MODES.AI;
  const pendingLabel =
    pendingGameMode === GAME_MODES.AI ? 'vs AI' : '2 Players';

  return (
    <section className="mode-selector" aria-label="Game mode and difficulty">
      <div className="mode-selector__group" role="group" aria-label="Game mode">
        <ActionButton
          variant={gameMode === GAME_MODES.PVP ? 'primary' : 'secondary'}
          onClick={() => onModeChange(GAME_MODES.PVP)}
          ariaLabel="Play two-player mode"
          ariaPressed={gameMode === GAME_MODES.PVP}
        >
          2 Players
        </ActionButton>
        <ActionButton
          variant={isAiMode ? 'primary' : 'secondary'}
          onClick={() => onModeChange(GAME_MODES.AI)}
          ariaLabel="Play single-player mode against AI"
          ariaPressed={isAiMode}
        >
          vs AI
        </ActionButton>
      </div>

      {isAiMode && (
        <div
          className="mode-selector__group"
          role="group"
          aria-label="AI difficulty"
        >
          {DIFFICULTY_LIST.map((level) => (
            <ActionButton
              key={level.id}
              variant={aiDifficulty === level.id ? 'primary' : 'ghost'}
              onClick={() => onDifficultyChange(level.id)}
              ariaLabel={`Set AI difficulty to ${level.label}`}
              ariaPressed={aiDifficulty === level.id}
            >
              {level.label}
            </ActionButton>
          ))}
        </div>
      )}

      {pendingGameMode && (
        <div
          className="mode-confirm"
          role="region"
          aria-label="Confirm mode switch"
          data-testid="mode-switch-confirm"
        >
          <span className="mode-confirm__text">
            Switch to <strong>{pendingLabel}</strong>? The current round will
            reset (saved scores are kept).
          </span>
          <div className="mode-confirm__actions">
            <ActionButton
              variant="secondary"
              onClick={onCancelModeChange}
              ariaLabel="Keep playing current round"
            >
              Keep Playing
            </ActionButton>
            <ActionButton
              variant="primary"
              onClick={onConfirmModeChange}
              ariaLabel="Switch Mode — reset current round and keep saved scores"
            >
              Switch Mode
            </ActionButton>
          </div>
        </div>
      )}
    </section>
  );
}

export default ModeSelector;
