import { nanoid } from 'nanoid';
import type { GameConfig, ServerUpdate, ClientIntent } from '@cosmic-arena/shared';
import {
  createInitialState,
  applyAction,
  createPlayerView,
  GameRNG,
  type FullGameState,
  type GameAction,
} from '@cosmic-arena/game';

/**
 * Connected player info
 */
interface ConnectedPlayer {
  id: string;
  name: string;
  socketId: string;
  isConnected: boolean;
}

/**
 * Represents a single game room with its state and connected players
 */
export class GameRoom {
  readonly roomCode: string;
  readonly hostId: string;
  
  private state: FullGameState;
  private rng: GameRNG;
  private connectedPlayers: Map<string, ConnectedPlayer> = new Map();
  private socketToPlayer: Map<string, string> = new Map();
  private lastActivity: number = Date.now();
  
  // Callbacks for broadcasting updates
  private broadcastCallback?: (update: ServerUpdate) => void;
  private sendToPlayerCallback?: (playerId: string, update: ServerUpdate) => void;
  
  constructor(
    roomCode: string,
    hostId: string,
    hostName: string,
    config?: Partial<GameConfig>
  ) {
    this.roomCode = roomCode;
    this.hostId = hostId;
    
    const seed = `${roomCode}-${Date.now()}`;
    this.rng = new GameRNG(seed);
    
    const fullConfig: GameConfig = {
      maxPlayers: config?.maxPlayers ?? 4,
      turnTimeoutMs: config?.turnTimeoutMs ?? 120000,
      phaseTimeoutMs: config?.phaseTimeoutMs ?? 60000,
    };
    
    this.state = createInitialState(roomCode, seed, fullConfig);
    
    // Add host as first player
    this.addPlayer(hostId, hostName, 'host-socket');
  }
  
  /**
   * Set broadcast callbacks
   */
  setCallbacks(
    broadcast: (update: ServerUpdate) => void,
    sendToPlayer: (playerId: string, update: ServerUpdate) => void
  ): void {
    this.broadcastCallback = broadcast;
    this.sendToPlayerCallback = sendToPlayer;
  }
  
  /**
   * Add a player to the room
   */
  addPlayer(playerId: string, name: string, socketId: string): { success: boolean; error?: string } {
    this.lastActivity = Date.now();
    
    if (this.state.phase !== 'Lobby') {
      return { success: false, error: 'Game already started' };
    }
    
    if (this.connectedPlayers.size >= this.state.config.maxPlayers) {
      return { success: false, error: 'Room is full' };
    }
    
    // Add to connected players
    this.connectedPlayers.set(playerId, {
      id: playerId,
      name,
      socketId,
      isConnected: true,
    });
    this.socketToPlayer.set(socketId, playerId);
    
    // Add to game state
    const result = applyAction(this.state, {
      type: 'AddPlayer',
      playerId,
      name,
      color: '#FFFFFF', // Will be assigned by reducer
    }, this.rng);
    
    if (!result.success) {
      this.connectedPlayers.delete(playerId);
      this.socketToPlayer.delete(socketId);
      return { success: false, error: result.error };
    }
    
    this.broadcastRoomUpdate();
    return { success: true };
  }
  
  /**
   * Remove a player from the room
   */
  removePlayer(playerId: string): void {
    this.lastActivity = Date.now();
    
    const player = this.connectedPlayers.get(playerId);
    if (player) {
      this.socketToPlayer.delete(player.socketId);
      this.connectedPlayers.delete(playerId);
    }
    
    if (this.state.phase === 'Lobby') {
      applyAction(this.state, { type: 'RemovePlayer', playerId }, this.rng);
    } else {
      // Mark as disconnected but keep in game
      const gamePlayer = this.state.players[playerId];
      if (gamePlayer) {
        gamePlayer.isConnected = false;
      }
    }
    
    this.broadcastRoomUpdate();
  }
  
  /**
   * Handle player reconnection
   */
  reconnectPlayer(playerId: string, socketId: string): boolean {
    this.lastActivity = Date.now();
    
    const player = this.connectedPlayers.get(playerId);
    if (!player) return false;
    
    // Update socket mapping
    this.socketToPlayer.delete(player.socketId);
    player.socketId = socketId;
    player.isConnected = true;
    this.socketToPlayer.set(socketId, playerId);
    
    // Update game state
    const gamePlayer = this.state.players[playerId];
    if (gamePlayer) {
      gamePlayer.isConnected = true;
    }
    
    this.broadcastPlayerConnection(playerId, true);
    return true;
  }
  
  /**
   * Handle player disconnect (socket closed)
   */
  handleDisconnect(socketId: string): void {
    const playerId = this.socketToPlayer.get(socketId);
    if (!playerId) return;
    
    const player = this.connectedPlayers.get(playerId);
    if (player) {
      player.isConnected = false;
    }
    
    const gamePlayer = this.state.players[playerId];
    if (gamePlayer) {
      gamePlayer.isConnected = false;
    }
    
    this.broadcastPlayerConnection(playerId, false);
  }
  
  /**
   * Process a client intent
   */
  processIntent(socketId: string, intent: ClientIntent): { success: boolean; error?: string } {
    this.lastActivity = Date.now();
    
    const playerId = this.socketToPlayer.get(socketId);
    if (!playerId) {
      return { success: false, error: 'Player not found' };
    }
    
    let action: GameAction;
    
    // Convert intent to action
    switch (intent.type) {
      case 'SetReady':
        action = { type: 'SetPlayerReady', playerId, ready: intent.ready };
        break;
        
      case 'StartGame':
        if (playerId !== this.hostId) {
          return { success: false, error: 'Only host can start the game' };
        }
        action = { type: 'StartGame' };
        break;
        
      case 'MoveShip':
        action = { type: 'MoveShip', playerId, shipId: intent.shipId, targetTileId: intent.targetTileId };
        break;
        
      case 'Colonize':
        action = { type: 'Colonize', playerId, shipId: intent.shipId };
        break;
        
      case 'BuildShip':
        action = { type: 'BuildShip', playerId, colonyId: intent.colonyId };
        break;
        
      case 'InitiateCombat':
        action = {
          type: 'InitiateCombat',
          playerId,
          shipId: intent.attackerShipId,
          targetId: intent.targetId,
          spendFuel: intent.spendFuelForBonus,
          techId: null,
        };
        break;
        
      case 'DefendCombat':
        action = {
          type: 'DefendCombat',
          playerId,
          spendMineral: intent.spendMineralForDefense,
          spendFuel: intent.spendFuelForBonus,
          techId: intent.useTechCardId,
        };
        break;
        
      case 'EndPhase':
        action = { type: 'EndPlayerTurn' };
        break;
        
      case 'ClaimVictory':
        action = { type: 'ClaimVictory', playerId, victoryType: intent.victoryType };
        break;
        
      default:
        return { success: false, error: `Unhandled intent type: ${intent.type}` };
    }
    
    const result = applyAction(this.state, action, this.rng);
    
    if (result.success) {
      // Broadcast appropriate state update
      if (this.state.phase === 'Lobby') {
        this.broadcastRoomUpdate();
      } else {
        this.broadcastGameState();
      }
      
      // Send events
      if (result.events) {
        for (const event of result.events) {
          this.broadcastEvent(event);
        }
      }
    }
    
    return { success: result.success, error: result.error };
  }
  
  /**
   * Get current phase
   */
  getPhase(): string {
    return this.state.phase;
  }
  
  /**
   * Get player count
   */
  getPlayerCount(): number {
    return this.connectedPlayers.size;
  }
  
  /**
   * Check if player is in room
   */
  hasPlayer(playerId: string): boolean {
    return this.connectedPlayers.has(playerId);
  }
  
  /**
   * Get last activity timestamp
   */
  getLastActivityTime(): number {
    return this.lastActivity;
  }
  
  /**
   * Get player ID from socket ID
   */
  getPlayerIdFromSocket(socketId: string): string | undefined {
    return this.socketToPlayer.get(socketId);
  }
  
  /**
   * Get socket ID for a player
   */
  getSocketIdForPlayer(playerId: string): string | undefined {
    return this.connectedPlayers.get(playerId)?.socketId;
  }
  
  /**
   * Send current room state to all players (public method for initial sync)
   */
  sendRoomUpdate(): void {
    this.broadcastRoomUpdate();
  }
  
  /**
   * Broadcast room update (lobby state)
   */
  private broadcastRoomUpdate(): void {
    if (!this.broadcastCallback) return;
    
    const players = Array.from(this.connectedPlayers.values()).map(p => ({
      id: p.id,
      name: p.name,
      isReady: this.state.players[p.id]?.isReady ?? false,
      isConnected: p.isConnected,
    }));
    
    const allReady = players.length >= 2 && players.every(p => p.isReady);
    
    this.broadcastCallback({
      type: 'RoomUpdate',
      roomCode: this.roomCode,
      hostId: this.hostId,
      players,
      canStart: allReady,
    });
  }
  
  /**
   * Broadcast game state to all players
   */
  private broadcastGameState(): void {
    if (!this.sendToPlayerCallback) return;
    
    for (const [playerId, player] of this.connectedPlayers) {
      if (!player.isConnected) continue;
      
      const view = createPlayerView(this.state, playerId);
      
      this.sendToPlayerCallback(playerId, {
        type: 'GameStateUpdate',
        game: {
          gameId: view.public.gameId,
          phase: view.public.phase,
          turnNumber: view.public.turnNumber,
          activePlayerId: view.public.activePlayerId,
          playerOrder: view.public.playerOrder,
          config: view.public.config,
        },
        players: view.public.players,
        alliances: view.public.alliances,
        map: {
          tiles: view.public.tiles,
          globalMovementModifier: view.public.globalMovementModifier,
          activeEvents: view.public.activeEvents.map((e: any) => e.cardId),
        },
        privateState: view.private ? {
          hand: view.private.hand,
          techCards: view.private.techCards,
          eventCards: view.private.eventCards,
          pendingPrompts: [],
        } : undefined,
        timerEndsAt: null, // TODO: implement timers
      });
    }
  }
  
  /**
   * Broadcast player connection status
   */
  private broadcastPlayerConnection(playerId: string, connected: boolean): void {
    if (!this.broadcastCallback) return;
    
    this.broadcastCallback({
      type: 'PlayerConnection',
      playerId,
      connected,
    });
  }
  
  /**
   * Broadcast a game event
   */
  private broadcastEvent(event: any): void {
    if (!this.broadcastCallback) return;
    
    // Convert internal event to server update
    switch (event.type) {
      case 'PhaseChanged':
        this.broadcastCallback({
          type: 'PhaseChange',
          newPhase: event.newPhase,
          activePlayerId: event.activePlayerId,
          timerEndsAt: null,
        });
        break;
        
      case 'TileRevealed':
        this.broadcastCallback({
          type: 'TileRevealed',
          tileId: event.tileId,
          tileType: event.tileType,
          revealedBy: event.revealedBy,
        });
        break;
        
      case 'CombatResolved':
        this.broadcastCallback({
          type: 'CombatResult',
          result: {
            attackerId: '', // Would need to track this
            defenderId: '',
            attackerRoll: event.attackerRoll,
            defenderRoll: event.defenderRoll,
            attackerBonus: 0,
            defenderBonus: 0,
            winnerId: event.winnerId,
            consequence: '',
          },
        });
        break;
        
      case 'GameOver':
        this.broadcastCallback({
          type: 'Victory',
          winnerIds: event.winnerIds,
          victoryType: event.victoryType as any,
        });
        break;
    }
  }
}
