import React, { useEffect, useRef, useState } from 'react';
import { GameProvider, useGame } from './context/GameContext';
import { buildShareUrl } from './utils/shareLink';
import GameHeader from './components/GameHeader';
import ModeSelector from './components/ModeSelector';
import ScoreBoard from './components/ScoreBoard';
import GameBoard from './components/GameBoard';
import GameControls from './components/GameControls';
import ReplayControls from './components/ReplayControls';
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
    replayStep,
    isReplaying,
    isAutoPlaying,
    isMuted,
    undoMove,
    toggleMute,
    startNewRound,
    resetGame,
    setGameMode,
    confirmGameMode,
    cancelGameMode,
    setAiDifficulty,
    enterReplay,
    stepReplayBack,
    stepReplayForward,
    exitReplay,
    toggleAutoReplay,
  } = useGame();

  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');
  const shareTimerRef = useRef(null);
  const isRoundOver = winner !== null || isDraw;

  useEffect(
    () => () => {
      if (shareTimerRef.current) {
        clearTimeout(shareTimerRef.current);
      }
    },
    []
  );

  const handleShareLink = async () => {
    const url = buildShareUrl({ history, gameMode, aiDifficulty });
    try {
      window.history.replaceState(null, '', url);
    } catch {
      // Ignore history API restrictions in embedded contexts.
    }

    let message = `Share URL: ${url}`;
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      try {
        await navigator.clipboard.writeText(url);
        message = 'Link copied!';
      } catch {
        message = `Share URL: ${url}`;
      }
    }

    setShareFeedback(message);
    if (shareTimerRef.current) {
      clearTimeout(shareTimerRef.current);
    }
    shareTimerRef.current = setTimeout(() => setShareFeedback(''), 3000);
  };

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
          isReplaying={isReplaying}
          replayStep={replayStep || 0}
          totalMoves={history.length}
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

        <ReplayControls
          totalMoves={history.length}
          replayStep={replayStep || 0}
          isReplaying={isReplaying}
          isAutoPlaying={isAutoPlaying}
          onEnterReplay={enterReplay}
          onStepBack={stepReplayBack}
          onStepForward={stepReplayForward}
          onJumpToStart={() => enterReplay(0)}
          onToggleAutoPlay={toggleAutoReplay}
          onExitReplay={exitReplay}
        />

        <GameControls
          canUndo={canUndo}
          isRoundOver={isRoundOver}
          onUndo={undoMove}
          onNewRound={startNewRound}
          onResetGame={resetGame}
          onOpenRules={() => setIsRulesOpen(true)}
          onShareLink={handleShareLink}
          shareFeedback={shareFeedback}
          isMuted={isMuted}
          onToggleMute={toggleMute}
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
