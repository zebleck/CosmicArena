import { useState } from 'react';
import { createRoom, joinRoom } from '../net/socket';
import { useGameStore } from '../store/gameStore';

export function HomeScreen() {
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [mode, setMode] = useState<'home' | 'create' | 'join'>('home');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  
  const { connectionState } = useGameStore();

  const handleCreate = async () => {
    if (!playerName.trim()) {
      setError('Please enter your name');
      return;
    }
    
    setLoading(true);
    setError(null);
    
    const result = await createRoom(playerName.trim());
    
    setLoading(false);
    if (!result.success) {
      setError(result.error || 'Failed to create room');
    }
  };

  const handleJoin = async () => {
    if (!playerName.trim()) {
      setError('Please enter your name');
      return;
    }
    if (!roomCode.trim() || roomCode.length !== 6) {
      setError('Please enter a valid 6-character room code');
      return;
    }
    
    setLoading(true);
    setError(null);
    
    const result = await joinRoom(roomCode.trim().toUpperCase(), playerName.trim());
    
    setLoading(false);
    if (!result.success) {
      setError(result.error || 'Failed to join room');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-cosmic-900 via-cosmic-800 to-cosmic-900">
      {/* Stars background effect */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="stars-bg opacity-30" />
      </div>
      
      {/* Main content */}
      <div className="relative z-10 w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="font-display text-4xl md:text-5xl font-bold text-white mb-2 tracking-wider">
            COSMIC ARENA
          </h1>
          <p className="text-cosmic-400 text-sm">
            A multiplayer space strategy game
          </p>
        </div>
        
        {/* Card */}
        <div className="bg-cosmic-800/50 backdrop-blur-sm border border-cosmic-700 rounded-2xl p-6 shadow-xl">
          {mode === 'home' && (
            <div className="space-y-4">
              <button
                onClick={() => setMode('create')}
                className="w-full py-4 px-6 bg-accent-primary hover:bg-accent-primary/80 text-white font-semibold rounded-xl transition-all transform hover:scale-[1.02] active:scale-[0.98]"
              >
                Create New Game
              </button>
              <button
                onClick={() => setMode('join')}
                className="w-full py-4 px-6 bg-cosmic-700 hover:bg-cosmic-600 text-white font-semibold rounded-xl transition-all transform hover:scale-[1.02] active:scale-[0.98]"
              >
                Join Game
              </button>
            </div>
          )}
          
          {mode === 'create' && (
            <div className="space-y-4">
              <button
                onClick={() => { setMode('home'); setError(null); }}
                className="text-cosmic-400 hover:text-white text-sm flex items-center gap-1"
              >
                ← Back
              </button>
              
              <h2 className="text-xl font-semibold text-white">Create New Game</h2>
              
              <div>
                <label className="block text-sm text-cosmic-400 mb-1">Your Name</label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Enter your name"
                  maxLength={20}
                  className="w-full px-4 py-3 bg-cosmic-900 border border-cosmic-600 rounded-xl text-white placeholder-cosmic-500 focus:outline-none focus:border-accent-primary transition-colors"
                />
              </div>
              
              {error && (
                <p className="text-accent-danger text-sm">{error}</p>
              )}
              
              <button
                onClick={handleCreate}
                disabled={loading}
                className="w-full py-3 px-6 bg-accent-primary hover:bg-accent-primary/80 disabled:bg-cosmic-600 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-all"
              >
                {loading ? 'Creating...' : 'Create Room'}
              </button>
            </div>
          )}
          
          {mode === 'join' && (
            <div className="space-y-4">
              <button
                onClick={() => { setMode('home'); setError(null); }}
                className="text-cosmic-400 hover:text-white text-sm flex items-center gap-1"
              >
                ← Back
              </button>
              
              <h2 className="text-xl font-semibold text-white">Join Game</h2>
              
              <div>
                <label className="block text-sm text-cosmic-400 mb-1">Your Name</label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Enter your name"
                  maxLength={20}
                  className="w-full px-4 py-3 bg-cosmic-900 border border-cosmic-600 rounded-xl text-white placeholder-cosmic-500 focus:outline-none focus:border-accent-primary transition-colors"
                />
              </div>
              
              <div>
                <label className="block text-sm text-cosmic-400 mb-1">Room Code</label>
                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="Enter 6-character code"
                  maxLength={6}
                  className="w-full px-4 py-3 bg-cosmic-900 border border-cosmic-600 rounded-xl text-white placeholder-cosmic-500 focus:outline-none focus:border-accent-primary transition-colors font-mono text-center text-lg tracking-widest"
                />
              </div>
              
              {error && (
                <p className="text-accent-danger text-sm">{error}</p>
              )}
              
              <button
                onClick={handleJoin}
                disabled={loading}
                className="w-full py-3 px-6 bg-accent-primary hover:bg-accent-primary/80 disabled:bg-cosmic-600 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-all"
              >
                {loading ? 'Joining...' : 'Join Room'}
              </button>
            </div>
          )}
        </div>
        
        {/* Connection status */}
        <div className="mt-4 text-center">
          <span className={`inline-flex items-center gap-2 text-sm ${
            connectionState === 'connected' ? 'text-accent-success' :
            connectionState === 'connecting' ? 'text-accent-warning' :
            connectionState === 'error' ? 'text-accent-danger' :
            'text-cosmic-500'
          }`}>
            <span className={`w-2 h-2 rounded-full ${
              connectionState === 'connected' ? 'bg-accent-success' :
              connectionState === 'connecting' ? 'bg-accent-warning animate-pulse' :
              connectionState === 'error' ? 'bg-accent-danger' :
              'bg-cosmic-500'
            }`} />
            {connectionState === 'connected' ? 'Connected' :
             connectionState === 'connecting' ? 'Connecting...' :
             connectionState === 'error' ? 'Connection Error' :
             'Disconnected'}
          </span>
        </div>
      </div>
    </div>
  );
}
