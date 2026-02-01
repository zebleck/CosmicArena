import { create } from 'zustand';
import type {
  GamePhase,
  PublicPlayerState,
  PrivatePlayerState,
  PublicTileState,
  Alliance,
  ResourceType,
} from '@cosmic-arena/shared';

export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';

interface GameStore {
  // Connection state
  connectionState: ConnectionState;
  connectionError: string | null;
  
  // Room state
  roomCode: string | null;
  playerId: string | null;
  hostId: string | null;
  
  // Lobby state
  lobbyPlayers: Array<{
    id: string;
    name: string;
    isReady: boolean;
    isConnected: boolean;
  }>;
  canStartGame: boolean;
  
  // Game state
  gamePhase: GamePhase | null;
  turnNumber: number;
  activePlayerId: string | null;
  playerOrder: string[];
  
  // Players
  players: PublicPlayerState[];
  privateState: PrivatePlayerState | null;
  
  // Map
  tiles: Record<string, PublicTileState>;
  globalMovementModifier: number;
  
  // Alliances
  alliances: Alliance[];
  
  // Selected state (UI)
  selectedShipId: string | null;
  selectedTileId: string | null;
  
  // Actions
  setConnectionState: (state: ConnectionState, error?: string) => void;
  setRoomInfo: (roomCode: string, playerId: string) => void;
  clearRoom: () => void;
  updateLobby: (data: {
    hostId: string;
    players: GameStore['lobbyPlayers'];
    canStart: boolean;
  }) => void;
  updateGameState: (data: {
    phase: GamePhase;
    turnNumber: number;
    activePlayerId: string | null;
    playerOrder: string[];
    players: PublicPlayerState[];
    alliances: Alliance[];
    tiles: Record<string, PublicTileState>;
    globalMovementModifier: number;
    privateState?: PrivatePlayerState;
  }) => void;
  setSelectedShip: (shipId: string | null) => void;
  setSelectedTile: (tileId: string | null) => void;
  
  // Computed helpers
  isMyTurn: () => boolean;
  getMyPlayer: () => PublicPlayerState | null;
  getMyResources: () => Record<ResourceType, number> | null;
}

export const useGameStore = create<GameStore>((set, get) => ({
  // Initial state
  connectionState: 'disconnected',
  connectionError: null,
  roomCode: null,
  playerId: null,
  hostId: null,
  lobbyPlayers: [],
  canStartGame: false,
  gamePhase: null,
  turnNumber: 0,
  activePlayerId: null,
  playerOrder: [],
  players: [],
  privateState: null,
  tiles: {},
  globalMovementModifier: 0,
  alliances: [],
  selectedShipId: null,
  selectedTileId: null,
  
  // Actions
  setConnectionState: (state, error) => set({
    connectionState: state,
    connectionError: error || null,
  }),
  
  setRoomInfo: (roomCode, playerId) => set({
    roomCode,
    playerId,
    gamePhase: 'Lobby',
  }),
  
  clearRoom: () => set({
    roomCode: null,
    playerId: null,
    hostId: null,
    lobbyPlayers: [],
    canStartGame: false,
    gamePhase: null,
    turnNumber: 0,
    activePlayerId: null,
    playerOrder: [],
    players: [],
    privateState: null,
    tiles: {},
    alliances: [],
    selectedShipId: null,
    selectedTileId: null,
  }),
  
  updateLobby: (data) => set({
    hostId: data.hostId,
    lobbyPlayers: data.players,
    canStartGame: data.canStart,
  }),
  
  updateGameState: (data) => set({
    gamePhase: data.phase,
    turnNumber: data.turnNumber,
    activePlayerId: data.activePlayerId,
    playerOrder: data.playerOrder,
    players: data.players,
    alliances: data.alliances,
    tiles: data.tiles,
    globalMovementModifier: data.globalMovementModifier,
    privateState: data.privateState || get().privateState,
  }),
  
  setSelectedShip: (shipId) => set({ selectedShipId: shipId }),
  setSelectedTile: (tileId) => set({ selectedTileId: tileId }),
  
  // Computed helpers
  isMyTurn: () => {
    const { playerId, activePlayerId } = get();
    return playerId === activePlayerId;
  },
  
  getMyPlayer: () => {
    const { playerId, players } = get();
    return players.find(p => p.id === playerId) || null;
  },
  
  getMyResources: () => {
    const { privateState } = get();
    return privateState?.hand || null;
  },
}));
