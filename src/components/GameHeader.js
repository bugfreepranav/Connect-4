import React from 'react';
import StatusBanner from './StatusBanner';

/**
 * Top game header with title, board specification, and live round status.
 */
export function GameHeader({
  currentPlayer,
  winner,
  isDraw,
  isAiMode = false,
  aiPlayer,
  isAiThinking = false,
  isReplaying = false,
  replayStep = 0,
  totalMoves = 0,
}) {
  return (
    <header className="game-header">
      <div className="game-header__titles">
        <h1 className="game-header__title">Connect Four</h1>
        <p className="game-header__subtitle">
          Classic 7 &times; 6 strategy &mdash; align 4 discs to win
        </p>
      </div>
      <StatusBanner
        currentPlayer={currentPlayer}
        winner={winner}
        isDraw={isDraw}
        isAiMode={isAiMode}
        aiPlayer={aiPlayer}
        isAiThinking={isAiThinking}
        isReplaying={isReplaying}
        replayStep={replayStep}
        totalMoves={totalMoves}
      />
    </header>
  );
}

export default GameHeader;
