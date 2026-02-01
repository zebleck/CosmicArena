import type { FullGameState } from '../state.js';
import { getTotalResourceCount } from './resources.js';

/**
 * Victory condition check result
 */
export interface VictoryCheck {
  eligible: boolean;
  reason?: string;
  missingConditions: string[];
}

/**
 * Check if a player meets individual victory conditions
 * 
 * From design docs:
 * 1. Universal Sustainability:
 *    - Economic: Steady inflow of at least 3 types of resources for 2 consecutive rounds
 *    - Social: At least 3 Social Capital cards in hand
 *    - Environmental: No imbalance penalties for 2 consecutive rounds
 *    - Military: No combat losses for 2 consecutive rounds
 * 2. Decisive Strategic Advantage:
 *    - Resource pool 50% larger than all other players combined
 * 3. Duration: Maintain for 2 complete rounds
 */
export function checkIndividualVictory(
  state: FullGameState,
  playerId: string
): VictoryCheck {
  const player = state.players[playerId];
  if (!player) {
    return { eligible: false, reason: 'Player not found', missingConditions: [] };
  }
  
  const missing: string[] = [];
  const sus = player.sustainability;
  
  // Economic: 3+ resource types gained for 2 rounds
  if (sus.consecutiveRoundsWithResourceInflow < 2 || sus.resourceTypesGainedLastRound.length < 3) {
    missing.push('Economic sustainability (3+ resource types for 2 rounds)');
  }
  
  // Social: 3+ Social Capital
  if (player.hand.SocialCapital < 3) {
    missing.push('Social sustainability (3+ Social Capital)');
  }
  
  // Environmental: No penalties for 2 rounds
  if (sus.consecutiveRoundsWithoutPenalties < 2) {
    missing.push('Environmental sustainability (no penalties for 2 rounds)');
  }
  
  // Military: No combat losses for 2 rounds
  if (sus.consecutiveRoundsWithoutCombatLoss < 2) {
    missing.push('Military sustainability (no combat losses for 2 rounds)');
  }
  
  // Decisive Strategic Advantage: 50% more resources than all others combined
  const playerResources = getTotalResourceCount(state, playerId);
  let otherResources = 0;
  for (const otherId of Object.keys(state.players)) {
    if (otherId !== playerId) {
      otherResources += getTotalResourceCount(state, otherId);
    }
  }
  
  if (playerResources < otherResources * 1.5) {
    missing.push('Decisive Strategic Advantage (50% more resources than others combined)');
  }
  
  if (missing.length > 0) {
    return { eligible: false, missingConditions: missing };
  }
  
  return { eligible: true, missingConditions: [] };
}

/**
 * Check if allied players meet collective victory conditions
 */
export function checkCollectiveVictory(
  state: FullGameState,
  playerIds: string[]
): VictoryCheck {
  const missing: string[] = [];
  
  // All players must be allied with each other
  for (let i = 0; i < playerIds.length; i++) {
    for (let j = i + 1; j < playerIds.length; j++) {
      const allied = state.alliances.some(
        a => a.playerIds.includes(playerIds[i]) && a.playerIds.includes(playerIds[j])
      );
      if (!allied) {
        missing.push(`Alliance between ${playerIds[i]} and ${playerIds[j]}`);
      }
    }
  }
  
  // Each player must meet sustainability requirements
  for (const playerId of playerIds) {
    const player = state.players[playerId];
    if (!player) continue;
    
    const sus = player.sustainability;
    
    if (sus.consecutiveRoundsWithResourceInflow < 2 || sus.resourceTypesGainedLastRound.length < 3) {
      missing.push(`${player.name}: Economic sustainability`);
    }
    
    if (player.hand.SocialCapital < 3) {
      missing.push(`${player.name}: Social sustainability`);
    }
    
    if (sus.consecutiveRoundsWithoutPenalties < 2) {
      missing.push(`${player.name}: Environmental sustainability`);
    }
    
    if (sus.consecutiveRoundsWithoutCombatLoss < 2) {
      missing.push(`${player.name}: Military sustainability`);
    }
  }
  
  // No betrayals among alliance members (checked via alliance break history)
  // This would need additional tracking in a full implementation
  
  if (missing.length > 0) {
    return { eligible: false, missingConditions: missing };
  }
  
  return { eligible: true, missingConditions: [] };
}

/**
 * Check for elimination victory (all other players eliminated)
 */
export function checkEliminationVictory(state: FullGameState): string[] {
  const activePlayers = Object.values(state.players).filter(p => !p.isEliminated);
  
  if (activePlayers.length === 1) {
    return [activePlayers[0].id];
  }
  
  if (activePlayers.length === 0) {
    // Draw - shouldn't happen in normal play
    return [];
  }
  
  return [];
}

/**
 * Check if a player is eliminated
 * (No ships and no colonies)
 */
export function isPlayerEliminated(state: FullGameState, playerId: string): boolean {
  const player = state.players[playerId];
  if (!player) return true;
  
  return player.ships.length === 0 && player.colonies.length === 0;
}

/**
 * Update elimination status for all players
 */
export function updateEliminationStatus(state: FullGameState): string[] {
  const newlyEliminated: string[] = [];
  
  for (const player of Object.values(state.players)) {
    if (!player.isEliminated && isPlayerEliminated(state, player.id)) {
      player.isEliminated = true;
      newlyEliminated.push(player.id);
    }
  }
  
  return newlyEliminated;
}

/**
 * Validate a victory claim (reveal resources and check)
 * Returns penalty if claim fails
 */
export function validateVictoryClaim(
  state: FullGameState,
  playerId: string,
  victoryType: 'Individual' | 'Collective',
  alliedPlayerIds?: string[]
): { success: boolean; penalty?: { loseHalfResources: boolean; skipNextTurn: boolean } } {
  let check: VictoryCheck;
  
  if (victoryType === 'Individual') {
    check = checkIndividualVictory(state, playerId);
  } else {
    const allies = alliedPlayerIds || [playerId];
    check = checkCollectiveVictory(state, allies);
  }
  
  if (check.eligible) {
    return { success: true };
  }
  
  // Failed claim - apply penalty
  return {
    success: false,
    penalty: {
      loseHalfResources: true,
      skipNextTurn: true,
    },
  };
}
