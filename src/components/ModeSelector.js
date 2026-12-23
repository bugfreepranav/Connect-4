import React from 'react';
import { AI_DIFFICULTIES, GAME_MODES } from '../utils/aiPlayer';
import ActionButton from './ActionButton';

const DIFFICULTY_LIST = Object.values(AI_DIFFICULTIES);

/**
 * Mode switcher for 2-player vs single-player AI and AI difficulty levels.
 */
export function ModeSelector({
  gameMode,
  aiDifficulty,
  onModeChange,
  onDifficultyChange,
}) {
  const isAiMode = gameMode === GAME_MODES.AI;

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
    </section>
  );
}

export default ModeSelector;
