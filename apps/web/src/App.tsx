import { useGameStore } from './store/gameStore';
import { LobbyScreen } from './screens/LobbyScreen';
import { GameScreen } from './screens/GameScreen';
import { HomeScreen } from './screens/HomeScreen';

function App() {
  const { connectionState, roomCode, gamePhase } = useGameStore();

  // Show home screen if not connected to a room
  if (!roomCode) {
    return <HomeScreen />;
  }

  // Show lobby if in lobby phase
  if (gamePhase === 'Lobby' || !gamePhase) {
    return <LobbyScreen />;
  }

  // Show game screen during gameplay
  return <GameScreen />;
}

export default App;
