import type { FullGameState, ColonyData, ShipData } from '../state.js';
import type { ResourceType, TileDefinition } from '@cosmic-arena/shared';

/**
 * Resource costs for various actions
 */
export const COSTS = {
  colonize: {
    IntellectualCapital: 1,
    Energy: 1,
    Minerals: 2,
    Fuel: 1,
  } as Record<ResourceType, number>,
  
  buildShip: {
    Minerals: 3,
    Fuel: 2,
  } as Record<ResourceType, number>,
  
  formAlliance: {
    SocialCapital: 2,
  } as Record<ResourceType, number>,
  
  initiateTrade: {
    SocialCapital: 1, // 0 if allied
  } as Record<ResourceType, number>,
  
  combatInitiate: {
    Energy: 1,
  } as Record<ResourceType, number>,
  
  colonyMaintenance: {
    Minerals: 1,
    Energy: 1,
    SocialCapital: 1,
  } as Record<ResourceType, number>,
  
  repairShip: {
    Fuel: 2,
    Minerals: 1,
  } as Record<ResourceType, number>,
  
  drawTechCard: {
    IntellectualCapital: 4,
  } as Record<ResourceType, number>,
};

/**
 * Check if a player has enough resources
 */
export function hasResources(
  state: FullGameState,
  playerId: string,
  required: Partial<Record<ResourceType, number>>
): boolean {
  const player = state.players[playerId];
  if (!player) return false;
  
  for (const [resource, amount] of Object.entries(required)) {
    const r = resource as ResourceType;
    if ((player.hand[r] || 0) < (amount || 0)) {
      return false;
    }
  }
  
  return true;
}

/**
 * Spend resources from a player's hand
 * Returns false if insufficient resources
 */
export function spendResources(
  state: FullGameState,
  playerId: string,
  cost: Partial<Record<ResourceType, number>>
): boolean {
  if (!hasResources(state, playerId, cost)) {
    return false;
  }
  
  const player = state.players[playerId];
  for (const [resource, amount] of Object.entries(cost)) {
    const r = resource as ResourceType;
    player.hand[r] = (player.hand[r] || 0) - (amount || 0);
  }
  
  return true;
}

/**
 * Add resources to a player's hand
 */
export function gainResources(
  state: FullGameState,
  playerId: string,
  resources: Partial<Record<ResourceType, number>>
): void {
  const player = state.players[playerId];
  if (!player) return;
  
  for (const [resource, amount] of Object.entries(resources)) {
    const r = resource as ResourceType;
    player.hand[r] = (player.hand[r] || 0) + (amount || 0);
  }
}

/**
 * Calculate resources gathered from a tile
 */
export function calculateTileYield(
  tile: TileDefinition,
  hasColony: boolean
): Partial<Record<ResourceType, number>> {
  const result: Partial<Record<ResourceType, number>> = {};
  
  for (const yield_ of tile.yields) {
    // Colonies get full yield, ships get 50%
    const amount = hasColony ? yield_.amount : Math.floor(yield_.amount * 0.5);
    result[yield_.type] = (result[yield_.type] || 0) + amount;
  }
  
  return result;
}

/**
 * Gather resources for a player based on their ships and colonies
 */
export function gatherResourcesForPlayer(
  state: FullGameState,
  playerId: string
): Partial<Record<ResourceType, number>> {
  const player = state.players[playerId];
  if (!player) return {};
  
  const totalGain: Partial<Record<ResourceType, number>> = {};
  
  // Gather from colonies
  for (const colony of player.colonies) {
    const tile = state.tiles[colony.tileId];
    if (tile && state.revealedTileIds.has(tile.id)) {
      const yield_ = calculateTileYield(tile, true);
      for (const [resource, amount] of Object.entries(yield_)) {
        const r = resource as ResourceType;
        totalGain[r] = (totalGain[r] || 0) + (amount || 0);
      }
    }
  }
  
  // Gather from ships (only if not on a colonized tile)
  for (const ship of player.ships) {
    const hasColonyHere = player.colonies.some(c => c.tileId === ship.tileId);
    if (hasColonyHere) continue; // Already counted via colony
    
    const tile = state.tiles[ship.tileId];
    if (tile && state.revealedTileIds.has(tile.id)) {
      const yield_ = calculateTileYield(tile, false);
      for (const [resource, amount] of Object.entries(yield_)) {
        const r = resource as ResourceType;
        totalGain[r] = (totalGain[r] || 0) + (amount || 0);
      }
    }
  }
  
  return totalGain;
}

/**
 * Calculate maintenance cost for a player
 */
export function calculateMaintenanceCost(
  state: FullGameState,
  playerId: string
): {
  colonies: Array<{ colonyId: string; cost: Partial<Record<ResourceType, number>> }>;
  ships: Array<{ shipId: string; cost: Partial<Record<ResourceType, number>> }>;
  techs: Array<{ techId: string; cost: Partial<Record<ResourceType, number>> }>;
} {
  const player = state.players[playerId];
  if (!player) return { colonies: [], ships: [], techs: [] };
  
  const result = {
    colonies: [] as Array<{ colonyId: string; cost: Partial<Record<ResourceType, number>> }>,
    ships: [] as Array<{ shipId: string; cost: Partial<Record<ResourceType, number>> }>,
    techs: [] as Array<{ techId: string; cost: Partial<Record<ResourceType, number>> }>,
  };
  
  // Colony maintenance
  for (const colony of player.colonies) {
    let cost = { ...COSTS.colonyMaintenance };
    
    // Advanced Robotics reduces mineral cost by 1
    if (player.deployedTechIds.includes('advanced_robotics')) {
      cost.Minerals = Math.max(0, (cost.Minerals || 0) - 1);
    }
    
    result.colonies.push({ colonyId: colony.id, cost });
  }
  
  // Ship maintenance (based on tile hazard)
  for (const ship of player.ships) {
    const tile = state.tiles[ship.tileId];
    if (tile?.hazardCost) {
      result.ships.push({
        shipId: ship.id,
        cost: { [tile.hazardCost.type]: tile.hazardCost.amount },
      });
    }
  }
  
  // Tech maintenance (simplified - would look up actual tech cards)
  const techUpkeep: Record<string, Partial<Record<ResourceType, number>>> = {
    quantum_computing: { IntellectualCapital: 1 },
    advanced_robotics: { Energy: 2 },
    social_media_algorithms: { IntellectualCapital: 1 },
    hyperdrive: { Fuel: 1 },
    telescopes: { Energy: 1 },
    // renewable_energy has no upkeep
  };
  
  for (const techId of player.deployedTechIds) {
    if (techUpkeep[techId]) {
      result.techs.push({ techId, cost: techUpkeep[techId] });
    }
  }
  
  return result;
}

/**
 * Get total resource count for a player (for victory condition)
 */
export function getTotalResourceCount(
  state: FullGameState,
  playerId: string
): number {
  const player = state.players[playerId];
  if (!player) return 0;
  
  return Object.values(player.hand).reduce((sum, count) => sum + count, 0);
}
