import React, { useState } from 'react';
import { GameProvider, useGame } from './context/GameContext';
import GameHeader from './components/GameHeader';
import ModeSelector from './components/ModeSelector';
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
    gameMode,
    pendingGameMode,
    aiDifficulty,
    aiPlayer,
    isAiMode,
    isAiThinking,
    isModeSwitchPending,
    undoMove,
    startNewRound,
    resetGame,
    setGameMode,
    confirmGameMode,
    cancelGameMode,
    setAiDifficulty,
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
          isAiMode={isAiMode}
          aiPlayer={aiPlayer}
          isAiThinking={isAiThinking}
        />

        <ModeSelector
          gameMode={gameMode}
          aiDifficulty={aiDifficulty}
          pendingGameMode={pendingGameMode}
          onModeChange={setGameMode}
          onConfirmModeChange={confirmGameMode}
          onCancelModeChange={cancelGameMode}
          onDifficultyChange={setAiDifficulty}
        />

        <ScoreBoard
          scores={scores}
          currentPlayer={currentPlayer}
          winner={winner}
          isDraw={isDraw}
          moveCount={history.length}
          isAiMode={isAiMode}
          aiDifficulty={aiDifficulty}
        />

        <GameBoard isModalOpen={isRulesOpen || isModeSwitchPending} />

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
