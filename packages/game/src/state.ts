import type {
  GamePhase,
  GameConfig,
  TileDefinition,
  TileType,
  ResourceType,
  TechnologyCard,
  EventCard,
  TradeProposal,
  Alliance,
  SustainabilityTracker,
} from '@cosmic-arena/shared';

/**
 * Full server-side game state.
 * This is the authoritative state that gets projected to clients.
 */
export interface FullGameState {
  // Core identifiers
  gameId: string;
  rngSeed: string;
  rngCallCount: number; // For deterministic replay

  // Phase management
  phase: GamePhase;
  turnNumber: number;
  activePlayerIndex: number; // Index into playerOrder
  playerOrder: string[]; // Player IDs in turn order

  // Configuration
  config: GameConfig;

  // Map state (full tile definitions, including unrevealed)
  tiles: Record<string, TileDefinition>;
  revealedTileIds: Set<string>;

  // Player states
  players: Record<string, FullPlayerData>;

  // Alliances
  alliances: Alliance[];

  // Active trades
  activeTrades: TradeProposal[];
  tradeChoices: Record<string, Record<string, 'Cooperate' | 'Betray'>>; // tradeId -> playerId -> choice

  // Pending combat
  pendingCombat: PendingCombat | null;

  // Event stack (for multi-step events)
  eventStack: ActiveEvent[];

  // Global modifiers (from events)
  globalMovementModifier: number;
  activeEventModifiers: EventModifier[];

  // Decks
  techDeck: string[]; // Card IDs
  eventDeck: string[]; // Card IDs
  techDiscardPile: string[];
  eventDiscardPile: string[];

  // Action log for replay/debugging
  actionLog: LoggedAction[];
}

/**
 * Full player data (server-side)
 */
export interface FullPlayerData {
  id: string;
  name: string;
  color: string;

  // Assets
  ships: ShipData[];
  colonies: ColonyData[];

  // Cards
  hand: Record<ResourceType, number>;
  techCardsInHand: string[];
  deployedTechIds: string[];
  eventCardsInHand: string[];

  // Status
  isConnected: boolean;
  isReady: boolean;
  isEliminated: boolean;

  // Alliance references
  allianceIds: string[];

  // Win condition tracking
  sustainability: SustainabilityTracker;

  // Turn tracking
  actionsThisTurn: number;
}

/**
 * Ship data
 */
export interface ShipData {
  id: string;
  ownerId: string;
  tileId: string;
  hasMovedThisTurn: boolean;
  hasActedThisTurn: boolean;
}

/**
 * Colony data
 */
export interface ColonyData {
  id: string;
  ownerId: string;
  tileId: string;
  hasProducedShipThisTurn: boolean;
  productionModifier: number; // From tech/events
}

/**
 * Pending combat that needs defender response
 */
export interface PendingCombat {
  id: string;
  attackerId: string;
  attackerShipId: string;
  defenderId: string;
  targetType: 'ship' | 'colony';
  targetId: string;
  attackerSpentFuel: boolean;
  attackerTechId: string | null;
  defenderResponded: boolean;
}

/**
 * Active event being resolved
 */
export interface ActiveEvent {
  id: string;
  cardId: string;
  phase: 'announced' | 'awaiting_response' | 'resolving' | 'complete';
  affectedPlayerIds: string[];
  responses: Record<string, unknown>;
  turnsRemaining: number; // For multi-turn events like Rogue Planet
}

/**
 * Temporary modifier from an event
 */
export interface EventModifier {
  id: string;
  eventId: string;
  type: 'movement' | 'combat' | 'resource' | 'maintenance';
  value: number;
  turnsRemaining: number;
}

/**
 * Action logged for replay
 */
export interface LoggedAction {
  timestamp: number;
  playerId: string | null;
  actionType: string;
  payload: unknown;
  rngCallsBefore: number;
  resultSummary: string;
}

/**
 * Create initial empty state
 */
export function createInitialState(
  gameId: string,
  rngSeed: string,
  config: GameConfig
): FullGameState {
  return {
    gameId,
    rngSeed,
    rngCallCount: 0,
    phase: 'Lobby',
    turnNumber: 0,
    activePlayerIndex: 0,
    playerOrder: [],
    config,
    tiles: {},
    revealedTileIds: new Set(),
    players: {},
    alliances: [],
    activeTrades: [],
    tradeChoices: {},
    pendingCombat: null,
    eventStack: [],
    globalMovementModifier: 0,
    activeEventModifiers: [],
    techDeck: [],
    eventDeck: [],
    techDiscardPile: [],
    eventDiscardPile: [],
    actionLog: [],
  };
}

/**
 * Create initial player data
 */
export function createPlayerData(
  id: string,
  name: string,
  color: string
): FullPlayerData {
  return {
    id,
    name,
    color,
    ships: [],
    colonies: [],
    hand: {
      Fuel: 2,
      Minerals: 2,
      Energy: 2,
      IntellectualCapital: 2,
      SocialCapital: 0,
    },
    techCardsInHand: [],
    deployedTechIds: [],
    eventCardsInHand: [],
    isConnected: true,
    isReady: false,
    isEliminated: false,
    allianceIds: [],
    sustainability: {
      consecutiveRoundsWithResourceInflow: 0,
      resourceTypesGainedLastRound: [],
      consecutiveRoundsWithoutPenalties: 0,
      consecutiveRoundsWithoutCombatLoss: 0,
    },
    actionsThisTurn: 0,
  };
}

/**
 * Helper to get the active player
 */
export function getActivePlayer(state: FullGameState): FullPlayerData | null {
  if (state.playerOrder.length === 0) return null;
  const playerId = state.playerOrder[state.activePlayerIndex];
  return state.players[playerId] || null;
}

/**
 * Helper to check if a tile is adjacent to another
 */
export function areTilesAdjacent(
  state: FullGameState,
  tileIdA: string,
  tileIdB: string
): boolean {
  const tileA = state.tiles[tileIdA];
  if (!tileA) return false;
  return tileA.adjacentTileIds.includes(tileIdB);
}
