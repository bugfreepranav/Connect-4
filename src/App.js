import React, { useState } from 'react';
import { GameProvider, useGame } from './context/GameContext';
import GameHeader from './components/GameHeader';
import ScoreBoard from './components/ScoreBoard';
import GameBoard from './components/GameBoard';
import GameControls from './components/GameControls';
import RulesModal from './components/RulesModal';
import './App.css';

function ConnectFourShell() {
  const {
    currentPlayer,
    winner,
    isDraw,
    scores,
    history,
    canUndo,
    undoMove,
    startNewRound,
    resetGame,
  } = useGame();

  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const isRoundOver = winner !== null || isDraw;

  return (
    <div className="app-shell">
      <main className="game-container">
        <GameHeader
          currentPlayer={currentPlayer}
          winner={winner}
          isDraw={isDraw}
        />

        <ScoreBoard
          scores={scores}
          currentPlayer={currentPlayer}
          winner={winner}
          isDraw={isDraw}
          moveCount={history.length}
        />

        <GameBoard />

        <GameControls
          canUndo={canUndo}
          isRoundOver={isRoundOver}
          onUndo={undoMove}
          onNewRound={startNewRound}
          onResetGame={resetGame}
          onOpenRules={() => setIsRulesOpen(true)}
        />
      </main>

      <RulesModal
        isOpen={isRulesOpen}
        onClose={() => setIsRulesOpen(false)}
      />
    </div>
  );
}

export function App() {
  return (
    <GameProvider>
      <ConnectFourShell />
    </GameProvider>
  );
}

export default App;
