import { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { sendIntent } from '../net/socket';

export function ActionBar() {
  const { 
    gamePhase, 
    activePlayerId, 
    playerId, 
    players,
    selectedTileId,
    tiles,
  } = useGameStore();
  const [loading, setLoading] = useState(false);
  
  const isMyTurn = activePlayerId === playerId;
  const myPlayer = players.find(p => p.id === playerId);
  const selectedTile = selectedTileId ? tiles[selectedTileId] : null;
  
  // Find my ship on the selected tile
  const myShipOnSelectedTile = myPlayer?.ships.find(s => s.tileId === selectedTileId);
  
  // Find adjacent tiles for movement
  const canMove = isMyTurn && 
    gamePhase === 'ActionPhase' && 
    myShipOnSelectedTile && 
    !myShipOnSelectedTile.hasMovedThisTurn;
  
  // Can colonize if on a resource zone without a colony
  const existingColony = players.flatMap(p => p.colonies).find(c => c.tileId === selectedTileId);
  const canColonize = isMyTurn &&
    gamePhase === 'ActionPhase' &&
    myShipOnSelectedTile &&
    !myShipOnSelectedTile.hasActedThisTurn &&
    selectedTile?.isRevealed &&
    !existingColony;
  
  // Can build ship if I have a colony on the selected tile
  const myColonyOnSelectedTile = myPlayer?.colonies.find(c => c.tileId === selectedTileId);
  const canBuildShip = isMyTurn &&
    gamePhase === 'ActionPhase' &&
    myColonyOnSelectedTile &&
    !myColonyOnSelectedTile.hasProducedShipThisTurn;
  
  const handleEndTurn = async () => {
    setLoading(true);
    await sendIntent({ type: 'EndPhase' });
    setLoading(false);
  };
  
  const handleColonize = async () => {
    if (!myShipOnSelectedTile) return;
    setLoading(true);
    await sendIntent({ type: 'Colonize', shipId: myShipOnSelectedTile.id });
    setLoading(false);
  };
  
  const handleBuildShip = async () => {
    if (!myColonyOnSelectedTile) return;
    setLoading(true);
    await sendIntent({ type: 'BuildShip', colonyId: myColonyOnSelectedTile.id });
    setLoading(false);
  };
  
  if (!isMyTurn) {
    return (
      <div className="bg-cosmic-800 border-t border-cosmic-700 p-4">
        <div className="flex items-center justify-center text-cosmic-400">
          <span className="animate-pulse">Waiting for {players.find(p => p.id === activePlayerId)?.name || 'other player'}...</span>
        </div>
      </div>
    );
  }
  
  return (
    <div className="bg-cosmic-800 border-t border-cosmic-700 p-4">
      <div className="flex flex-wrap items-center justify-center gap-3">
        {/* Contextual actions based on selection */}
        {selectedTileId && (
          <div className="flex gap-2 items-center">
            {canColonize && (
              <button
                onClick={handleColonize}
                disabled={loading}
                className="px-4 py-2 bg-accent-success hover:bg-accent-success/80 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                🏠 Colonize
              </button>
            )}
            
            {canBuildShip && (
              <button
                onClick={handleBuildShip}
                disabled={loading}
                className="px-4 py-2 bg-accent-secondary hover:bg-accent-secondary/80 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                🚀 Build Ship
              </button>
            )}
            
            {canMove && (
              <span className="text-cosmic-400 text-sm">
                Click adjacent tile to move ship
              </span>
            )}
          </div>
        )}
        
        {!selectedTileId && (
          <span className="text-cosmic-400 text-sm">
            Select a tile to see available actions
          </span>
        )}
        
        {/* End turn button */}
        <button
          onClick={handleEndTurn}
          disabled={loading}
          className="px-6 py-2 bg-accent-primary hover:bg-accent-primary/80 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 ml-auto"
        >
          End Turn
        </button>
      </div>
    </div>
  );
}
