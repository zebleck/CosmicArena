import type { GamePhase } from '@cosmic-arena/shared';
import type { FullGameState } from '../state.js';

/**
 * Phase transition rules
 */
export const PHASE_ORDER: GamePhase[] = [
  'ResourceGathering',
  'ActionPhase',
  'EventPhase',
  'Maintenance',
];

/**
 * Get the next phase in the turn
 */
export function getNextPhase(currentPhase: GamePhase): GamePhase {
  if (currentPhase === 'Lobby') return 'ResourceGathering';
  if (currentPhase === 'GameOver') return 'GameOver';
  
  const currentIndex = PHASE_ORDER.indexOf(currentPhase);
  if (currentIndex === -1) return 'ResourceGathering';
  
  // If at end of phases, wrap to beginning
  if (currentIndex >= PHASE_ORDER.length - 1) {
    return 'ResourceGathering';
  }
  
  return PHASE_ORDER[currentIndex + 1];
}

/**
 * Check if a phase transition is complete and we should advance
 */
export function shouldAdvancePhase(state: FullGameState): boolean {
  switch (state.phase) {
    case 'Lobby':
      // All players ready and minimum players met
      const readyPlayers = Object.values(state.players).filter(p => p.isReady);
      return readyPlayers.length >= 2 && readyPlayers.length === Object.keys(state.players).length;
      
    case 'ResourceGathering':
      // Resources gathered for all players (automatic)
      return true;
      
    case 'ActionPhase':
      // Active player has ended their turn
      // This is handled by EndPlayerTurn action
      return false;
      
    case 'EventPhase':
      // Event resolved or skipped
      return state.eventStack.length === 0 || 
             state.eventStack.every(e => e.phase === 'complete');
      
    case 'Maintenance':
      // All players have paid or penalties applied
      return true;
      
    case 'GameOver':
      return false;
      
    default:
      return false;
  }
}

/**
 * Check if it's a specific player's turn to act
 */
export function isPlayersTurn(state: FullGameState, playerId: string): boolean {
  if (state.phase === 'Lobby') return true; // Anyone can ready up
  if (state.phase === 'EventPhase') return true; // Simultaneous decisions
  if (state.phase === 'GameOver') return false;
  
  const activePlayerId = state.playerOrder[state.activePlayerIndex];
  return activePlayerId === playerId;
}

/**
 * Advance to next player in turn order
 */
export function advanceToNextPlayer(state: FullGameState): void {
  state.activePlayerIndex = (state.activePlayerIndex + 1) % state.playerOrder.length;
  
  // Skip eliminated players
  let attempts = 0;
  while (state.players[state.playerOrder[state.activePlayerIndex]]?.isEliminated) {
    state.activePlayerIndex = (state.activePlayerIndex + 1) % state.playerOrder.length;
    attempts++;
    if (attempts >= state.playerOrder.length) break; // All eliminated
  }
}

/**
 * Check if a full round has completed (all players have had their turn)
 */
export function hasCompletedRound(
  state: FullGameState,
  startingPlayerIndex: number
): boolean {
  return state.activePlayerIndex === startingPlayerIndex;
}

/**
 * Reset turn-based flags for a new turn
 */
export function resetTurnFlags(state: FullGameState, playerId: string): void {
  const player = state.players[playerId];
  if (!player) return;
  
  // Reset ship flags
  for (const ship of player.ships) {
    ship.hasMovedThisTurn = false;
    ship.hasActedThisTurn = false;
  }
  
  // Reset colony flags
  for (const colony of player.colonies) {
    colony.hasProducedShipThisTurn = false;
  }
  
  // Reset player action count
  player.actionsThisTurn = 0;
}

/**
 * Reset all players' flags for a new round
 */
export function resetRoundFlags(state: FullGameState): void {
  for (const playerId of state.playerOrder) {
    resetTurnFlags(state, playerId);
  }
}

/**
 * Get phase-specific time limit in milliseconds
 */
export function getPhaseTimeLimit(phase: GamePhase, config: { turnTimeoutMs: number; phaseTimeoutMs: number }): number {
  switch (phase) {
    case 'ActionPhase':
      return config.turnTimeoutMs;
    case 'EventPhase':
      return config.phaseTimeoutMs;
    case 'Maintenance':
      return config.phaseTimeoutMs;
    default:
      return 0; // No time limit
  }
}
