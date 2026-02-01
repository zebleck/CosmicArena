import { useGameStore } from '../store/gameStore';
import { GameBoard } from '../components/GameBoard';
import { PlayerHUD } from '../components/PlayerHUD';
import { ActionBar } from '../components/ActionBar';
import { PhaseIndicator } from '../components/PhaseIndicator';
import { PlayerList } from '../components/PlayerList';

export function GameScreen() {
  const { gamePhase, turnNumber, activePlayerId, playerId } = useGameStore();
  const isMyTurn = activePlayerId === playerId;

  return (
    <div className="h-screen w-screen flex flex-col bg-cosmic-900 overflow-hidden">
      {/* Top bar */}
      <div className="flex-shrink-0 flex items-center justify-between px-4 py-2 bg-cosmic-800 border-b border-cosmic-700">
        <PhaseIndicator />
        <div className="text-cosmic-400 text-sm">
          Turn {turnNumber}
        </div>
        <PlayerList />
      </div>
      
      {/* Main game area */}
      <div className="flex-1 relative overflow-hidden">
        {/* Game board (canvas) */}
        <GameBoard />
        
        {/* Turn indicator overlay */}
        {isMyTurn && (
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 px-4 py-2 bg-accent-primary rounded-full text-white font-semibold animate-pulse-glow">
            Your Turn!
          </div>
        )}
        
        {/* Player HUD (resources) */}
        <div className="absolute bottom-20 left-4 right-4 md:left-auto md:right-4 md:w-80">
          <PlayerHUD />
        </div>
      </div>
      
      {/* Bottom action bar */}
      <div className="flex-shrink-0">
        <ActionBar />
      </div>
    </div>
  );
}
