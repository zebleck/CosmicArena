import { useState } from 'react';
import { useGameStore } from '../store/gameStore';

export function PlayerList() {
  const [isOpen, setIsOpen] = useState(false);
  const { players, activePlayerId, playerId } = useGameStore();
  
  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 bg-cosmic-700 hover:bg-cosmic-600 rounded-lg transition-colors"
      >
        <span className="text-sm text-cosmic-300">Players</span>
        <span className="text-xs bg-cosmic-600 px-2 py-0.5 rounded-full">
          {players.length}
        </span>
      </button>
      
      {isOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setIsOpen(false)}
          />
          
          {/* Dropdown */}
          <div className="absolute right-0 top-full mt-2 w-64 bg-cosmic-800 border border-cosmic-700 rounded-xl shadow-xl z-20 overflow-hidden">
            <div className="p-2 space-y-1">
              {players.map((player) => (
                <div
                  key={player.id}
                  className={`flex items-center gap-3 p-2 rounded-lg ${
                    player.id === activePlayerId ? 'bg-accent-primary/20' : ''
                  }`}
                >
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: player.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-medium text-white truncate">
                        {player.name}
                      </span>
                      {player.id === playerId && (
                        <span className="text-cosmic-500 text-xs">(You)</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-cosmic-400">
                      <span>🚀 {player.ships.length}</span>
                      <span>🏠 {player.colonies.length}</span>
                      <span>📦 {player.resourceCount}</span>
                    </div>
                  </div>
                  {player.id === activePlayerId && (
                    <span className="text-xs text-accent-primary">Active</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
