import type { FullGameState, ShipData } from '../state.js';

/**
 * Check if a ship can move to a target tile
 */
export function canMoveShip(
  state: FullGameState,
  ship: ShipData,
  targetTileId: string
): { valid: boolean; error?: string } {
  // Check phase
  if (state.phase !== 'ActionPhase') {
    return { valid: false, error: 'Can only move during Action Phase' };
  }
  
  // Check if already moved
  if (ship.hasMovedThisTurn) {
    return { valid: false, error: 'Ship has already moved this turn' };
  }
  
  // Check if target is adjacent
  const currentTile = state.tiles[ship.tileId];
  if (!currentTile) {
    return { valid: false, error: 'Ship is on invalid tile' };
  }
  
  if (!currentTile.adjacentTileIds.includes(targetTileId)) {
    return { valid: false, error: 'Target tile is not adjacent' };
  }
  
  // Check fuel cost
  const player = state.players[ship.ownerId];
  if (!player || player.hand.Fuel < 1) {
    return { valid: false, error: 'Not enough fuel to move' };
  }
  
  return { valid: true };
}

/**
 * Calculate effective movement range for a ship
 * (considering modifiers from tiles, events, tech)
 */
export function getEffectiveMovementRange(
  state: FullGameState,
  ship: ShipData
): number {
  let baseRange = 1;
  
  // Check for Hyperdrive tech
  const player = state.players[ship.ownerId];
  if (player?.deployedTechIds.includes('hyperdrive')) {
    baseRange = 3;
  }
  
  // Apply tile modifier
  const currentTile = state.tiles[ship.tileId];
  if (currentTile) {
    baseRange += currentTile.movementModifier;
  }
  
  // Apply global event modifier
  baseRange += state.globalMovementModifier;
  
  // Minimum of 0
  return Math.max(0, baseRange);
}

/**
 * Get all valid move targets for a ship
 */
export function getValidMoveTargets(
  state: FullGameState,
  ship: ShipData
): string[] {
  if (ship.hasMovedThisTurn) return [];
  if (state.phase !== 'ActionPhase') return [];
  
  const player = state.players[ship.ownerId];
  if (!player || player.hand.Fuel < 1) return [];
  
  const currentTile = state.tiles[ship.tileId];
  if (!currentTile) return [];
  
  // For MVP, just return adjacent tiles
  // Full implementation would consider movement range > 1
  return currentTile.adjacentTileIds;
}

/**
 * Calculate fuel cost for movement
 */
export function getMovementFuelCost(
  state: FullGameState,
  ship: ShipData
): number {
  const player = state.players[ship.ownerId];
  
  // Hyperdrive costs 2 fuel
  if (player?.deployedTechIds.includes('hyperdrive')) {
    return 2;
  }
  
  return 1;
}
