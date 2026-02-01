import { useGameStore } from '../store/gameStore';
import { sendIntent, leaveRoom } from '../net/socket';
import { useState } from 'react';

export function LobbyScreen() {
  const { roomCode, playerId, hostId, lobbyPlayers, canStartGame } = useGameStore();
  const [loading, setLoading] = useState(false);
  
  const isHost = playerId === hostId;
  const myPlayer = lobbyPlayers.find(p => p.id === playerId);
  const isReady = myPlayer?.isReady ?? false;

  const handleReady = async () => {
    setLoading(true);
    await sendIntent({ type: 'SetReady', ready: !isReady });
    setLoading(false);
  };

  const handleStart = async () => {
    if (!canStartGame) return;
    setLoading(true);
    await sendIntent({ type: 'StartGame' });
    setLoading(false);
  };

  const handleLeave = () => {
    leaveRoom();
  };

  const copyRoomCode = () => {
    if (roomCode) {
      navigator.clipboard.writeText(roomCode);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-cosmic-900 via-cosmic-800 to-cosmic-900">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="font-display text-3xl font-bold text-white mb-2">
            GAME LOBBY
          </h1>
          
          {/* Room code */}
          <button
            onClick={copyRoomCode}
            className="inline-flex items-center gap-2 px-4 py-2 bg-cosmic-800 hover:bg-cosmic-700 border border-cosmic-600 rounded-lg transition-colors group"
          >
            <span className="text-cosmic-400 text-sm">Room Code:</span>
            <span className="font-mono text-xl font-bold text-accent-primary tracking-widest">
              {roomCode}
            </span>
            <svg className="w-4 h-4 text-cosmic-500 group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </button>
          <p className="text-cosmic-500 text-xs mt-1">Click to copy</p>
        </div>
        
        {/* Players list */}
        <div className="bg-cosmic-800/50 backdrop-blur-sm border border-cosmic-700 rounded-2xl p-6 mb-4">
          <h2 className="text-sm font-semibold text-cosmic-400 uppercase tracking-wider mb-4">
            Players ({lobbyPlayers.length}/6)
          </h2>
          
          <div className="space-y-2">
            {lobbyPlayers.map((player) => (
              <div
                key={player.id}
                className={`flex items-center justify-between p-3 rounded-xl transition-colors ${
                  player.id === playerId ? 'bg-accent-primary/20 border border-accent-primary/30' : 'bg-cosmic-700/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${
                    player.isConnected ? 'bg-accent-success' : 'bg-cosmic-500'
                  }`} />
                  <span className="font-medium text-white">
                    {player.name}
                    {player.id === playerId && (
                      <span className="text-cosmic-400 text-sm ml-2">(You)</span>
                    )}
                    {player.id === hostId && (
                      <span className="text-accent-warning text-sm ml-2">★ Host</span>
                    )}
                  </span>
                </div>
                
                <span className={`text-sm font-medium px-3 py-1 rounded-full ${
                  player.isReady 
                    ? 'bg-accent-success/20 text-accent-success' 
                    : 'bg-cosmic-600 text-cosmic-400'
                }`}>
                  {player.isReady ? 'Ready' : 'Not Ready'}
                </span>
              </div>
            ))}
            
            {/* Empty slots */}
            {Array.from({ length: 6 - lobbyPlayers.length }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className="flex items-center justify-center p-3 rounded-xl bg-cosmic-700/20 border border-dashed border-cosmic-600"
              >
                <span className="text-cosmic-500 text-sm">Waiting for player...</span>
              </div>
            ))}
          </div>
        </div>
        
        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={handleReady}
            disabled={loading}
            className={`w-full py-4 px-6 font-semibold rounded-xl transition-all transform hover:scale-[1.02] active:scale-[0.98] ${
              isReady
                ? 'bg-accent-success hover:bg-accent-success/80 text-white'
                : 'bg-cosmic-700 hover:bg-cosmic-600 text-white'
            }`}
          >
            {isReady ? '✓ Ready!' : 'Ready Up'}
          </button>
          
          {isHost && (
            <button
              onClick={handleStart}
              disabled={!canStartGame || loading}
              className={`w-full py-4 px-6 font-semibold rounded-xl transition-all ${
                canStartGame
                  ? 'bg-accent-primary hover:bg-accent-primary/80 text-white transform hover:scale-[1.02] active:scale-[0.98]'
                  : 'bg-cosmic-700 text-cosmic-500 cursor-not-allowed'
              }`}
            >
              {canStartGame ? 'Start Game' : 'Waiting for all players to ready up...'}
            </button>
          )}
          
          <button
            onClick={handleLeave}
            className="w-full py-3 px-6 bg-transparent hover:bg-accent-danger/20 text-accent-danger font-medium rounded-xl transition-colors"
          >
            Leave Room
          </button>
        </div>
      </div>
    </div>
  );
}
