import { io, Socket } from 'socket.io-client';
import type { ClientIntent, ServerUpdate } from '@cosmic-arena/shared';
import { useGameStore } from '../store/gameStore';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

let socket: Socket | null = null;

/**
 * Initialize socket connection
 */
export function initSocket(): Socket {
  if (socket?.connected) return socket;
  
  const store = useGameStore.getState();
  store.setConnectionState('connecting');
  
  socket = io(SERVER_URL, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });
  
  socket.on('connect', () => {
    console.log('Connected to server');
    useGameStore.getState().setConnectionState('connected');
  });
  
  socket.on('disconnect', () => {
    console.log('Disconnected from server');
    useGameStore.getState().setConnectionState('disconnected');
  });
  
  socket.on('connect_error', (error) => {
    console.error('Connection error:', error);
    useGameStore.getState().setConnectionState('error', error.message);
  });
  
  // Handle server updates
  socket.on('update', (update: ServerUpdate) => {
    handleServerUpdate(update);
  });
  
  return socket;
}

/**
 * Get current socket instance
 */
export function getSocket(): Socket | null {
  return socket;
}

/**
 * Disconnect socket
 */
export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

/**
 * Create a new room
 */
export function createRoom(playerName: string): Promise<{ success: boolean; roomCode?: string; playerId?: string; error?: string }> {
  return new Promise((resolve) => {
    const sock = initSocket();
    sock.emit('createRoom', { playerName }, (response: any) => {
      if (response.success) {
        useGameStore.getState().setRoomInfo(response.roomCode, response.playerId);
      }
      resolve(response);
    });
  });
}

/**
 * Join an existing room
 */
export function joinRoom(roomCode: string, playerName: string): Promise<{ success: boolean; playerId?: string; error?: string }> {
  return new Promise((resolve) => {
    const sock = initSocket();
    sock.emit('joinRoom', { roomCode, playerName }, (response: any) => {
      if (response.success) {
        useGameStore.getState().setRoomInfo(response.roomCode, response.playerId);
      }
      resolve(response);
    });
  });
}

/**
 * Leave current room
 */
export function leaveRoom(): void {
  socket?.emit('leaveRoom');
  useGameStore.getState().clearRoom();
}

/**
 * Send a game intent
 */
export function sendIntent(intent: ClientIntent): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve) => {
    if (!socket) {
      resolve({ success: false, error: 'Not connected' });
      return;
    }
    socket.emit('intent', intent, (response: any) => {
      resolve(response);
    });
  });
}

/**
 * Handle server updates
 */
function handleServerUpdate(update: ServerUpdate): void {
  const store = useGameStore.getState();
  
  switch (update.type) {
    case 'RoomUpdate':
      store.updateLobby({
        hostId: update.hostId,
        players: update.players,
        canStart: update.canStart,
      });
      break;
      
    case 'GameStateUpdate':
      store.updateGameState({
        phase: update.game.phase,
        turnNumber: update.game.turnNumber,
        activePlayerId: update.game.activePlayerId,
        playerOrder: update.game.playerOrder,
        players: update.players,
        alliances: update.alliances,
        tiles: update.map.tiles,
        globalMovementModifier: update.map.globalMovementModifier,
        privateState: update.privateState,
      });
      break;
      
    case 'PhaseChange':
      store.updateGameState({
        ...store,
        phase: update.newPhase as any,
        activePlayerId: update.activePlayerId,
        turnNumber: store.turnNumber,
        playerOrder: store.playerOrder,
        players: store.players,
        alliances: store.alliances,
        tiles: store.tiles,
        globalMovementModifier: store.globalMovementModifier,
      });
      break;
      
    case 'Error':
      console.error('Server error:', update.code, update.message);
      break;
      
    case 'Victory':
      console.log('Game over! Winners:', update.winnerIds);
      break;
      
    default:
      console.log('Unhandled update:', update);
  }
}
