import type { FullGameState, ShipData, ColonyData } from '../state.js';
import type { CombatResult } from '@cosmic-arena/shared';
import { GameRNG } from '../rng.js';

/**
 * Check if a ship can initiate combat against a target
 */
export function canInitiateCombat(
  state: FullGameState,
  attackerShip: ShipData,
  targetId: string
): { valid: boolean; error?: string; targetType?: 'ship' | 'colony' } {
  // Check phase
  if (state.phase !== 'ActionPhase') {
    return { valid: false, error: 'Can only initiate combat during Action Phase' };
  }
  
  // Check if ship has already acted
  if (attackerShip.hasActedThisTurn) {
    return { valid: false, error: 'Ship has already acted this turn' };
  }
  
  // Check energy cost
  const attacker = state.players[attackerShip.ownerId];
  if (!attacker || attacker.hand.Energy < 1) {
    return { valid: false, error: 'Not enough Energy to initiate combat' };
  }
  
  // Find target
  let targetType: 'ship' | 'colony' | undefined;
  let targetOwnerId: string | undefined;
  let targetTileId: string | undefined;
  
  // Check if target is a ship
  for (const player of Object.values(state.players)) {
    const ship = player.ships.find(s => s.id === targetId);
    if (ship) {
      targetType = 'ship';
      targetOwnerId = player.id;
      targetTileId = ship.tileId;
      break;
    }
    
    const colony = player.colonies.find(c => c.id === targetId);
    if (colony) {
      targetType = 'colony';
      targetOwnerId = player.id;
      targetTileId = colony.tileId;
      break;
    }
  }
  
  if (!targetType || !targetOwnerId || !targetTileId) {
    return { valid: false, error: 'Target not found' };
  }
  
  // Check same tile
  if (attackerShip.tileId !== targetTileId) {
    return { valid: false, error: 'Target must be in the same tile' };
  }
  
  // Can't attack own assets
  if (targetOwnerId === attackerShip.ownerId) {
    return { valid: false, error: 'Cannot attack your own assets' };
  }
  
  // Check alliance
  const isAllied = state.alliances.some(
    a => a.playerIds.includes(attackerShip.ownerId) && a.playerIds.includes(targetOwnerId!)
  );
  if (isAllied) {
    return { valid: false, error: 'Cannot attack allied player (break alliance first)' };
  }
  
  // If attacking colony, must defeat any enemy ships first
  if (targetType === 'colony') {
    const enemyShipsInTile = Object.values(state.players)
      .filter(p => p.id !== attackerShip.ownerId)
      .flatMap(p => p.ships)
      .filter(s => s.tileId === attackerShip.tileId && s.ownerId === targetOwnerId);
    
    if (enemyShipsInTile.length > 0) {
      return { valid: false, error: 'Must defeat enemy ships before attacking colony' };
    }
  }
  
  return { valid: true, targetType };
}

/**
 * Calculate combat bonuses for a player
 */
export function getCombatBonus(
  state: FullGameState,
  playerId: string,
  isAttacker: boolean,
  spendFuel: boolean,
  techCardId: string | null,
  wasBetrayed: boolean = false
): number {
  let bonus = 0;
  
  // Fuel bonus (+1)
  if (spendFuel) {
    bonus += 1;
  }
  
  // Surprise attack bonus (betrayal same turn)
  if (isAttacker && wasBetrayed) {
    bonus += 1;
  }
  
  // Tech bonuses
  const player = state.players[playerId];
  if (player && techCardId) {
    // Advanced Robotics: +1 to all combat rolls
    if (player.deployedTechIds.includes('advanced_robotics')) {
      bonus += 1;
    }
    
    // Quantum Computing: reroll (handled separately)
    // Other tech effects would be added here
  }
  
  return bonus;
}

/**
 * Resolve combat and return result
 */
export function resolveCombat(
  state: FullGameState,
  rng: GameRNG,
  attackerId: string,
  attackerShipId: string,
  defenderId: string,
  targetType: 'ship' | 'colony',
  targetId: string,
  attackerSpentFuel: boolean,
  defenderSpentFuel: boolean,
  attackerTechId: string | null,
  defenderTechId: string | null
): CombatResult {
  // Roll dice
  let attackerRoll = rng.rollD6();
  let defenderRoll = rng.rollD6();
  
  // Check for Quantum Computing reroll
  const attacker = state.players[attackerId];
  const defender = state.players[defenderId];
  
  if (attacker?.deployedTechIds.includes('quantum_computing') && attackerTechId === 'quantum_computing') {
    const reroll = rng.rollD6();
    attackerRoll = Math.max(attackerRoll, reroll);
  }
  
  if (defender?.deployedTechIds.includes('quantum_computing') && defenderTechId === 'quantum_computing') {
    const reroll = rng.rollD6();
    defenderRoll = Math.max(defenderRoll, reroll);
  }
  
  // Calculate bonuses
  const attackerBonus = getCombatBonus(state, attackerId, true, attackerSpentFuel, attackerTechId);
  const defenderBonus = getCombatBonus(state, defenderId, false, defenderSpentFuel, defenderTechId);
  
  const attackerTotal = attackerRoll + attackerBonus;
  const defenderTotal = defenderRoll + defenderBonus;
  
  // Determine winner (defender wins ties)
  const winnerId = attackerTotal > defenderTotal ? attackerId : defenderId;
  const loserId = winnerId === attackerId ? defenderId : attackerId;
  
  // Determine consequence
  let consequence: string;
  if (winnerId === attackerId) {
    consequence = targetType === 'ship' ? 'ship_destroyed' : 'colony_captured';
  } else {
    consequence = 'attacker_retreats';
  }
  
  return {
    attackerId,
    defenderId,
    attackerRoll,
    defenderRoll,
    attackerBonus,
    defenderBonus,
    winnerId,
    consequence,
  };
}
