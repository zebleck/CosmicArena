import type { ResourceType, TradeChoice } from '@cosmic-arena/shared';

/**
 * All possible game actions that can modify state.
 * These are processed by the reducer.
 */
export type GameAction =
  // Lobby actions
  | { type: 'AddPlayer'; playerId: string; name: string; color: string }
  | { type: 'RemovePlayer'; playerId: string }
  | { type: 'SetPlayerReady'; playerId: string; ready: boolean }
  | { type: 'StartGame' }
  
  // Phase transitions
  | { type: 'AdvancePhase' }
  | { type: 'EndPlayerTurn' }
  
  // Ship actions
  | { type: 'MoveShip'; playerId: string; shipId: string; targetTileId: string }
  | { type: 'Colonize'; playerId: string; shipId: string }
  | { type: 'InteractWithTile'; playerId: string; shipId: string }
  | { type: 'BuildShip'; playerId: string; colonyId: string }
  
  // Combat actions
  | { type: 'InitiateCombat'; playerId: string; shipId: string; targetId: string; spendFuel: boolean; techId: string | null }
  | { type: 'DefendCombat'; playerId: string; spendMineral: boolean; spendFuel: boolean; techId: string | null }
  | { type: 'ResolveCombat' }
  
  // Trade actions
  | { type: 'ProposeTrade'; playerId: string; targetId: string; offered: Partial<Record<ResourceType, number>>; requested: Partial<Record<ResourceType, number>> }
  | { type: 'AcceptTrade'; playerId: string; tradeId: string }
  | { type: 'RejectTrade'; playerId: string; tradeId: string }
  | { type: 'SubmitTradeChoice'; playerId: string; tradeId: string; choice: TradeChoice }
  | { type: 'ResolveTrade'; tradeId: string }
  
  // Alliance actions
  | { type: 'ProposeAlliance'; playerId: string; targetId: string }
  | { type: 'AcceptAlliance'; playerId: string; proposalId: string }
  | { type: 'RejectAlliance'; playerId: string; proposalId: string }
  | { type: 'BreakAlliance'; playerId: string; allianceId: string }
  
  // Technology actions
  | { type: 'DeployTech'; playerId: string; techCardId: string }
  | { type: 'DrawTechCard'; playerId: string }
  
  // Event actions
  | { type: 'DrawEventCard' }
  | { type: 'ResolveEvent'; eventId: string; responses: Record<string, unknown> }
  | { type: 'TickEventTimers' }
  
  // Maintenance actions
  | { type: 'PayMaintenance'; playerId: string; payments: MaintenancePayment[] }
  | { type: 'ApplyMaintenancePenalties'; playerId: string }
  
  // Resource actions
  | { type: 'GatherResources'; playerId: string }
  | { type: 'TransferResources'; fromPlayerId: string; toPlayerId: string; resources: Partial<Record<ResourceType, number>> }
  
  // Victory actions
  | { type: 'ClaimVictory'; playerId: string; victoryType: 'Individual' | 'Collective' }
  | { type: 'ValidateVictory'; playerId: string }
  | { type: 'EndGame'; winnerIds: string[]; victoryType: string }
  
  // Map actions
  | { type: 'RevealTile'; tileId: string; revealedBy: string }
  | { type: 'SwapRegions'; regionA: string; regionB: string }
  | { type: 'SpawnRoguePlanet'; tileId: string }
  | { type: 'RemoveRoguePlanet'; tileId: string }
  
  // System actions (timers, etc.)
  | { type: 'Tick'; timestamp: number }
  | { type: 'ForceEndTurn'; playerId: string };

/**
 * Maintenance payment structure
 */
export interface MaintenancePayment {
  entityType: 'ship' | 'colony' | 'tech';
  entityId: string;
  resources: Partial<Record<ResourceType, number>>;
}

/**
 * Action result returned by the reducer
 */
export interface ActionResult {
  success: boolean;
  error?: string;
  events?: GameEvent[];
}

/**
 * Events emitted by actions (for client notification)
 */
export type GameEvent =
  | { type: 'PhaseChanged'; newPhase: string; activePlayerId: string | null }
  | { type: 'TileRevealed'; tileId: string; tileType: string; revealedBy: string }
  | { type: 'ShipMoved'; shipId: string; fromTileId: string; toTileId: string }
  | { type: 'ShipDestroyed'; shipId: string; ownerId: string }
  | { type: 'ColonyEstablished'; colonyId: string; tileId: string; ownerId: string }
  | { type: 'ColonyDestroyed'; colonyId: string; ownerId: string }
  | { type: 'CombatResolved'; winnerId: string; loserId: string; attackerRoll: number; defenderRoll: number }
  | { type: 'TradeCompleted'; tradeId: string; initiatorCooperated: boolean; targetCooperated: boolean }
  | { type: 'AllianceFormed'; allianceId: string; playerIds: [string, string] }
  | { type: 'AllianceBroken'; allianceId: string; brokerId: string }
  | { type: 'EventTriggered'; eventId: string; eventName: string }
  | { type: 'ResourcesGained'; playerId: string; resources: Partial<Record<ResourceType, number>> }
  | { type: 'ResourcesLost'; playerId: string; resources: Partial<Record<ResourceType, number>> }
  | { type: 'VictoryClaimed'; playerId: string; victoryType: string; success: boolean }
  | { type: 'GameOver'; winnerIds: string[]; victoryType: string }
  | { type: 'PlayerEliminated'; playerId: string };
