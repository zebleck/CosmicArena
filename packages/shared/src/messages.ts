import { z } from 'zod';
import {
  PublicGameState,
  PublicPlayerState,
  PrivatePlayerState,
  MapState,
  TradeProposal,
  TradeChoice,
  CombatResult,
  ResourceType,
  Alliance,
} from './types/index.js';

// ============================================
// Client -> Server Messages (Intents)
// ============================================

// Lobby intents
export const CreateRoomIntent = z.object({
  type: z.literal('CreateRoom'),
  playerName: z.string().min(1).max(20),
});
export type CreateRoomIntent = z.infer<typeof CreateRoomIntent>;

export const JoinRoomIntent = z.object({
  type: z.literal('JoinRoom'),
  roomCode: z.string().length(6),
  playerName: z.string().min(1).max(20),
});
export type JoinRoomIntent = z.infer<typeof JoinRoomIntent>;

export const SetReadyIntent = z.object({
  type: z.literal('SetReady'),
  ready: z.boolean(),
});
export type SetReadyIntent = z.infer<typeof SetReadyIntent>;

export const StartGameIntent = z.object({
  type: z.literal('StartGame'),
});
export type StartGameIntent = z.infer<typeof StartGameIntent>;

// Game action intents
export const MoveShipIntent = z.object({
  type: z.literal('MoveShip'),
  shipId: z.string(),
  targetTileId: z.string(),
});
export type MoveShipIntent = z.infer<typeof MoveShipIntent>;

export const ColonizeIntent = z.object({
  type: z.literal('Colonize'),
  shipId: z.string(),
});
export type ColonizeIntent = z.infer<typeof ColonizeIntent>;

export const InteractWithTileIntent = z.object({
  type: z.literal('InteractWithTile'),
  shipId: z.string(),
});
export type InteractWithTileIntent = z.infer<typeof InteractWithTileIntent>;

export const InitiateCombatIntent = z.object({
  type: z.literal('InitiateCombat'),
  attackerShipId: z.string(),
  targetId: z.string(), // Ship or colony ID
  spendFuelForBonus: z.boolean(),
});
export type InitiateCombatIntent = z.infer<typeof InitiateCombatIntent>;

export const DefendCombatIntent = z.object({
  type: z.literal('DefendCombat'),
  combatId: z.string(),
  spendMineralForDefense: z.boolean(),
  spendFuelForBonus: z.boolean(),
  useTechCardId: z.string().nullable(),
});
export type DefendCombatIntent = z.infer<typeof DefendCombatIntent>;

export const BuildShipIntent = z.object({
  type: z.literal('BuildShip'),
  colonyId: z.string(),
});
export type BuildShipIntent = z.infer<typeof BuildShipIntent>;

export const DeployTechIntent = z.object({
  type: z.literal('DeployTech'),
  techCardId: z.string(),
});
export type DeployTechIntent = z.infer<typeof DeployTechIntent>;

// Trade intents
export const ProposeTradeIntent = z.object({
  type: z.literal('ProposeTrade'),
  targetPlayerId: z.string(),
  offeredResources: z.record(ResourceType, z.number()),
  requestedResources: z.record(ResourceType, z.number()),
});
export type ProposeTradeIntent = z.infer<typeof ProposeTradeIntent>;

export const RespondToTradeIntent = z.object({
  type: z.literal('RespondToTrade'),
  tradeId: z.string(),
  accept: z.boolean(),
});
export type RespondToTradeIntent = z.infer<typeof RespondToTradeIntent>;

export const SubmitTradeChoiceIntent = z.object({
  type: z.literal('SubmitTradeChoice'),
  tradeId: z.string(),
  choice: TradeChoice,
});
export type SubmitTradeChoiceIntent = z.infer<typeof SubmitTradeChoiceIntent>;

// Alliance intents
export const ProposeAllianceIntent = z.object({
  type: z.literal('ProposeAlliance'),
  targetPlayerId: z.string(),
});
export type ProposeAllianceIntent = z.infer<typeof ProposeAllianceIntent>;

export const RespondToAllianceIntent = z.object({
  type: z.literal('RespondToAlliance'),
  proposalId: z.string(),
  accept: z.boolean(),
});
export type RespondToAllianceIntent = z.infer<typeof RespondToAllianceIntent>;

export const BreakAllianceIntent = z.object({
  type: z.literal('BreakAlliance'),
  allianceId: z.string(),
});
export type BreakAllianceIntent = z.infer<typeof BreakAllianceIntent>;

// Phase control
export const EndPhaseIntent = z.object({
  type: z.literal('EndPhase'),
});
export type EndPhaseIntent = z.infer<typeof EndPhaseIntent>;

// Event response
export const EventResponseIntent = z.object({
  type: z.literal('EventResponse'),
  eventId: z.string(),
  response: z.record(z.string(), z.unknown()),
});
export type EventResponseIntent = z.infer<typeof EventResponseIntent>;

// Victory claim
export const ClaimVictoryIntent = z.object({
  type: z.literal('ClaimVictory'),
  victoryType: z.enum(['Individual', 'Collective']),
});
export type ClaimVictoryIntent = z.infer<typeof ClaimVictoryIntent>;

// Union of all client intents
export const ClientIntent = z.discriminatedUnion('type', [
  CreateRoomIntent,
  JoinRoomIntent,
  SetReadyIntent,
  StartGameIntent,
  MoveShipIntent,
  ColonizeIntent,
  InteractWithTileIntent,
  InitiateCombatIntent,
  DefendCombatIntent,
  BuildShipIntent,
  DeployTechIntent,
  ProposeTradeIntent,
  RespondToTradeIntent,
  SubmitTradeChoiceIntent,
  ProposeAllianceIntent,
  RespondToAllianceIntent,
  BreakAllianceIntent,
  EndPhaseIntent,
  EventResponseIntent,
  ClaimVictoryIntent,
]);
export type ClientIntent = z.infer<typeof ClientIntent>;

// ============================================
// Server -> Client Messages (Updates)
// ============================================

// Error message
export const ErrorUpdate = z.object({
  type: z.literal('Error'),
  code: z.string(),
  message: z.string(),
});
export type ErrorUpdate = z.infer<typeof ErrorUpdate>;

// Room state update
export const RoomUpdate = z.object({
  type: z.literal('RoomUpdate'),
  roomCode: z.string(),
  hostId: z.string(),
  players: z.array(z.object({
    id: z.string(),
    name: z.string(),
    isReady: z.boolean(),
    isConnected: z.boolean(),
  })),
  canStart: z.boolean(),
});
export type RoomUpdate = z.infer<typeof RoomUpdate>;

// Full game state sync
export const GameStateUpdate = z.object({
  type: z.literal('GameStateUpdate'),
  game: PublicGameState,
  players: z.array(PublicPlayerState),
  alliances: z.array(Alliance),
  map: MapState,
  privateState: PrivatePlayerState.optional(), // Only for the receiving player
  timerEndsAt: z.number().nullable(),
});
export type GameStateUpdate = z.infer<typeof GameStateUpdate>;

// Partial state delta (for efficiency)
export const StateDeltaUpdate = z.object({
  type: z.literal('StateDelta'),
  changes: z.array(z.object({
    path: z.string(),
    value: z.unknown(),
  })),
});
export type StateDeltaUpdate = z.infer<typeof StateDeltaUpdate>;

// Phase change notification
export const PhaseChangeUpdate = z.object({
  type: z.literal('PhaseChange'),
  newPhase: z.string(),
  activePlayerId: z.string().nullable(),
  timerEndsAt: z.number().nullable(),
});
export type PhaseChangeUpdate = z.infer<typeof PhaseChangeUpdate>;

// Combat started notification
export const CombatStartedUpdate = z.object({
  type: z.literal('CombatStarted'),
  combatId: z.string(),
  attackerId: z.string(),
  defenderId: z.string(),
  targetType: z.enum(['ship', 'colony']),
  targetId: z.string(),
  waitingForDefender: z.boolean(),
});
export type CombatStartedUpdate = z.infer<typeof CombatStartedUpdate>;

// Combat result notification
export const CombatResultUpdate = z.object({
  type: z.literal('CombatResult'),
  result: CombatResult,
});
export type CombatResultUpdate = z.infer<typeof CombatResultUpdate>;

// Trade notification
export const TradeUpdate = z.object({
  type: z.literal('TradeUpdate'),
  trade: TradeProposal,
  phase: z.enum(['proposed', 'accepted', 'choosing', 'resolved']),
  outcome: z.object({
    initiatorCooperated: z.boolean(),
    targetCooperated: z.boolean(),
  }).optional(),
});
export type TradeUpdate = z.infer<typeof TradeUpdate>;

// Event notification
export const EventUpdate = z.object({
  type: z.literal('EventUpdate'),
  eventId: z.string(),
  eventCardId: z.string(),
  eventName: z.string(),
  description: z.string(),
  requiresResponse: z.boolean(),
  affectedPlayerIds: z.array(z.string()),
  responseOptions: z.record(z.string(), z.unknown()).optional(),
});
export type EventUpdate = z.infer<typeof EventUpdate>;

// Tile revealed notification
export const TileRevealedUpdate = z.object({
  type: z.literal('TileRevealed'),
  tileId: z.string(),
  tileType: z.string(),
  revealedBy: z.string(),
});
export type TileRevealedUpdate = z.infer<typeof TileRevealedUpdate>;

// Victory notification
export const VictoryUpdate = z.object({
  type: z.literal('Victory'),
  winnerIds: z.array(z.string()),
  victoryType: z.enum(['Individual', 'Collective', 'Elimination']),
  claimSucceeded: z.boolean().optional(), // For claim-based victory
});
export type VictoryUpdate = z.infer<typeof VictoryUpdate>;

// Player connected/disconnected
export const PlayerConnectionUpdate = z.object({
  type: z.literal('PlayerConnection'),
  playerId: z.string(),
  connected: z.boolean(),
});
export type PlayerConnectionUpdate = z.infer<typeof PlayerConnectionUpdate>;

// Union of all server updates
export const ServerUpdate = z.discriminatedUnion('type', [
  ErrorUpdate,
  RoomUpdate,
  GameStateUpdate,
  StateDeltaUpdate,
  PhaseChangeUpdate,
  CombatStartedUpdate,
  CombatResultUpdate,
  TradeUpdate,
  EventUpdate,
  TileRevealedUpdate,
  VictoryUpdate,
  PlayerConnectionUpdate,
]);
export type ServerUpdate = z.infer<typeof ServerUpdate>;
