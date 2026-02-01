import type { ResourceType } from '@cosmic-arena/shared';
import type { GameAction, ActionResult, GameEvent } from './actions.js';
import type { FullGameState, ShipData, ColonyData } from './state.js';
import { createPlayerData, getActivePlayer } from './state.js';
import { GameRNG } from './rng.js';
import { generateMap, getStartingPositions } from './map-generator.js';
import { canMoveShip, getMovementFuelCost } from './rules/movement.js';
import { canInitiateCombat, resolveCombat } from './rules/combat.js';
import { hasResources, spendResources, gainResources, gatherResourcesForPlayer, COSTS } from './rules/resources.js';
import { getNextPhase, advanceToNextPlayer, resetRoundFlags, resetTurnFlags } from './rules/phases.js';
import { checkEliminationVictory, updateEliminationStatus, validateVictoryClaim } from './rules/victory.js';

/**
 * Player colors for assignment
 */
const PLAYER_COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD'];

/**
 * Main game reducer - applies actions to state
 * This is the authoritative game logic.
 */
export function applyAction(
  state: FullGameState,
  action: GameAction,
  rng: GameRNG
): ActionResult {
  const events: GameEvent[] = [];
  
  try {
    switch (action.type) {
      // ========== Lobby Actions ==========
      case 'AddPlayer': {
        if (Object.keys(state.players).length >= 6) {
          return { success: false, error: 'Game is full' };
        }
        if (state.phase !== 'Lobby') {
          return { success: false, error: 'Game already started' };
        }
        
        const colorIndex = Object.keys(state.players).length;
        const player = createPlayerData(action.playerId, action.name, PLAYER_COLORS[colorIndex]);
        state.players[action.playerId] = player;
        state.playerOrder.push(action.playerId);
        break;
      }
      
      case 'RemovePlayer': {
        if (state.phase !== 'Lobby') {
          return { success: false, error: 'Cannot leave during game' };
        }
        delete state.players[action.playerId];
        state.playerOrder = state.playerOrder.filter(id => id !== action.playerId);
        break;
      }
      
      case 'SetPlayerReady': {
        const player = state.players[action.playerId];
        if (!player) return { success: false, error: 'Player not found' };
        player.isReady = action.ready;
        break;
      }
      
      case 'StartGame': {
        if (state.phase !== 'Lobby') {
          return { success: false, error: 'Game already started' };
        }
        if (Object.keys(state.players).length < 2) {
          return { success: false, error: 'Need at least 2 players' };
        }
        
        // Generate map
        state.tiles = generateMap(rng);
        
        // Shuffle player order
        state.playerOrder = rng.shuffle(state.playerOrder);
        
        // Place starting ships
        const startPositions = getStartingPositions(state.tiles, state.playerOrder.length);
        state.playerOrder.forEach((playerId, index) => {
          const player = state.players[playerId];
          const tileId = startPositions[index];
          
          // Create starting ship
          const ship: ShipData = {
            id: `ship_${playerId}_1`,
            ownerId: playerId,
            tileId,
            hasMovedThisTurn: false,
            hasActedThisTurn: false,
          };
          player.ships.push(ship);
          
          // Reveal starting tile
          state.revealedTileIds.add(tileId);
        });
        
        // Initialize decks (simplified - would load full card definitions)
        state.techDeck = rng.shuffle([
          'quantum_computing', 'advanced_robotics', 'renewable_energy',
          'social_media_algorithms', 'hyperdrive', 'telescopes',
        ]);
        state.eventDeck = rng.shuffle([
          'technological_breakthrough', 'rogue_ai', 'stellar_collapse',
          'galactic_collision', 'stellar_wind', 'gamma_ray_burst',
          'diplomatic_crisis', 'rogue_planet', 'economic_crisis',
          'cosmic_equilibrium', 'meteorite_shower',
        ]);
        
        // Start game
        state.phase = 'ResourceGathering';
        state.turnNumber = 1;
        state.activePlayerIndex = 0;
        
        events.push({
          type: 'PhaseChanged',
          newPhase: 'ResourceGathering',
          activePlayerId: state.playerOrder[0],
        });
        break;
      }
      
      // ========== Phase Transitions ==========
      case 'AdvancePhase': {
        const oldPhase = state.phase;
        state.phase = getNextPhase(oldPhase);
        
        // Handle phase entry logic
        if (state.phase === 'ResourceGathering' && oldPhase === 'Maintenance') {
          // New round
          state.turnNumber++;
          resetRoundFlags(state);
          
          // Gather resources for all players
          for (const playerId of state.playerOrder) {
            const gained = gatherResourcesForPlayer(state, playerId);
            gainResources(state, playerId, gained);
            
            // Track for sustainability
            const player = state.players[playerId];
            const gainedTypes = Object.entries(gained)
              .filter(([_, amt]) => (amt || 0) > 0)
              .map(([type]) => type as ResourceType);
            
            if (gainedTypes.length >= 3) {
              player.sustainability.consecutiveRoundsWithResourceInflow++;
            } else {
              player.sustainability.consecutiveRoundsWithResourceInflow = 0;
            }
            player.sustainability.resourceTypesGainedLastRound = gainedTypes;
            
            events.push({ type: 'ResourcesGained', playerId, resources: gained });
          }
        }
        
        if (state.phase === 'EventPhase') {
          // Draw event card
          if (state.eventDeck.length > 0) {
            const eventCardId = state.eventDeck.pop()!;
            state.eventStack.push({
              id: `event_${Date.now()}`,
              cardId: eventCardId,
              phase: 'announced',
              affectedPlayerIds: state.playerOrder,
              responses: {},
              turnsRemaining: 1,
            });
            events.push({
              type: 'EventTriggered',
              eventId: state.eventStack[state.eventStack.length - 1].id,
              eventName: eventCardId,
            });
          }
        }
        
        events.push({
          type: 'PhaseChanged',
          newPhase: state.phase,
          activePlayerId: state.playerOrder[state.activePlayerIndex],
        });
        break;
      }
      
      case 'EndPlayerTurn': {
        if (state.phase !== 'ActionPhase') {
          return { success: false, error: 'Can only end turn during Action Phase' };
        }
        
        const startingIndex = state.activePlayerIndex;
        advanceToNextPlayer(state);
        
        // If we've gone around, advance phase
        if (state.activePlayerIndex <= startingIndex) {
          state.phase = getNextPhase(state.phase);
          events.push({
            type: 'PhaseChanged',
            newPhase: state.phase,
            activePlayerId: state.playerOrder[state.activePlayerIndex],
          });
        } else {
          // Reset flags for new active player
          resetTurnFlags(state, state.playerOrder[state.activePlayerIndex]);
        }
        break;
      }
      
      // ========== Ship Actions ==========
      case 'MoveShip': {
        const player = state.players[action.playerId];
        if (!player) return { success: false, error: 'Player not found' };
        
        const ship = player.ships.find(s => s.id === action.shipId);
        if (!ship) return { success: false, error: 'Ship not found' };
        
        const check = canMoveShip(state, ship, action.targetTileId);
        if (!check.valid) return { success: false, error: check.error };
        
        // Spend fuel
        const fuelCost = getMovementFuelCost(state, ship);
        if (!spendResources(state, action.playerId, { Fuel: fuelCost })) {
          return { success: false, error: 'Not enough fuel' };
        }
        
        // Move ship
        const fromTileId = ship.tileId;
        ship.tileId = action.targetTileId;
        ship.hasMovedThisTurn = true;
        
        // Reveal tile
        if (!state.revealedTileIds.has(action.targetTileId)) {
          state.revealedTileIds.add(action.targetTileId);
          const tile = state.tiles[action.targetTileId];
          events.push({
            type: 'TileRevealed',
            tileId: action.targetTileId,
            tileType: tile?.type || 'Unknown',
            revealedBy: action.playerId,
          });
        }
        
        events.push({
          type: 'ShipMoved',
          shipId: action.shipId,
          fromTileId,
          toTileId: action.targetTileId,
        });
        break;
      }
      
      case 'Colonize': {
        const player = state.players[action.playerId];
        if (!player) return { success: false, error: 'Player not found' };
        
        const ship = player.ships.find(s => s.id === action.shipId);
        if (!ship) return { success: false, error: 'Ship not found' };
        
        if (ship.hasActedThisTurn) {
          return { success: false, error: 'Ship has already acted this turn' };
        }
        
        // Check if tile is colonizable
        const tile = state.tiles[ship.tileId];
        if (!tile) return { success: false, error: 'Invalid tile' };
        if (tile.category === 'HazardZone' || tile.category === 'SpecialZone') {
          return { success: false, error: 'Cannot colonize this tile type' };
        }
        
        // Check if already colonized
        const existingColony = Object.values(state.players)
          .flatMap(p => p.colonies)
          .find(c => c.tileId === ship.tileId);
        if (existingColony) {
          return { success: false, error: 'Tile already has a colony' };
        }
        
        // Check costs
        if (!hasResources(state, action.playerId, COSTS.colonize)) {
          return { success: false, error: 'Not enough resources to colonize' };
        }
        
        // Spend resources
        spendResources(state, action.playerId, COSTS.colonize);
        
        // Create colony
        const colony: ColonyData = {
          id: `colony_${action.playerId}_${Date.now()}`,
          ownerId: action.playerId,
          tileId: ship.tileId,
          hasProducedShipThisTurn: false,
          productionModifier: 0,
        };
        player.colonies.push(colony);
        ship.hasActedThisTurn = true;
        
        events.push({
          type: 'ColonyEstablished',
          colonyId: colony.id,
          tileId: ship.tileId,
          ownerId: action.playerId,
        });
        break;
      }
      
      case 'BuildShip': {
        const player = state.players[action.playerId];
        if (!player) return { success: false, error: 'Player not found' };
        
        const colony = player.colonies.find(c => c.id === action.colonyId);
        if (!colony) return { success: false, error: 'Colony not found' };
        
        if (colony.hasProducedShipThisTurn) {
          return { success: false, error: 'Colony has already produced this turn' };
        }
        
        if (!hasResources(state, action.playerId, COSTS.buildShip)) {
          return { success: false, error: 'Not enough resources to build ship' };
        }
        
        spendResources(state, action.playerId, COSTS.buildShip);
        
        const newShip: ShipData = {
          id: `ship_${action.playerId}_${Date.now()}`,
          ownerId: action.playerId,
          tileId: colony.tileId,
          hasMovedThisTurn: true, // Can't move on build turn
          hasActedThisTurn: true,
        };
        player.ships.push(newShip);
        colony.hasProducedShipThisTurn = true;
        break;
      }
      
      // ========== Combat Actions ==========
      case 'InitiateCombat': {
        const player = state.players[action.playerId];
        if (!player) return { success: false, error: 'Player not found' };
        
        const ship = player.ships.find(s => s.id === action.shipId);
        if (!ship) return { success: false, error: 'Ship not found' };
        
        const check = canInitiateCombat(state, ship, action.targetId);
        if (!check.valid) return { success: false, error: check.error };
        
        // Find defender
        let defenderId: string | undefined;
        for (const p of Object.values(state.players)) {
          if (p.ships.some(s => s.id === action.targetId) || 
              p.colonies.some(c => c.id === action.targetId)) {
            defenderId = p.id;
            break;
          }
        }
        if (!defenderId) return { success: false, error: 'Defender not found' };
        
        // Spend attacker energy
        spendResources(state, action.playerId, COSTS.combatInitiate);
        if (action.spendFuel) {
          spendResources(state, action.playerId, { Fuel: 1 });
        }
        
        // Store pending combat for defender response
        state.pendingCombat = {
          id: `combat_${Date.now()}`,
          attackerId: action.playerId,
          attackerShipId: action.shipId,
          defenderId,
          targetType: check.targetType!,
          targetId: action.targetId,
          attackerSpentFuel: action.spendFuel,
          attackerTechId: action.techId,
          defenderResponded: false,
        };
        
        ship.hasActedThisTurn = true;
        break;
      }
      
      case 'DefendCombat': {
        if (!state.pendingCombat) {
          return { success: false, error: 'No pending combat' };
        }
        if (state.pendingCombat.defenderId !== action.playerId) {
          return { success: false, error: 'Not the defender' };
        }
        
        const defender = state.players[action.playerId];
        if (!defender) return { success: false, error: 'Defender not found' };
        
        // Spend defender resources
        if (state.pendingCombat.targetType === 'ship') {
          spendResources(state, action.playerId, { Energy: 1 });
        } else if (action.spendMineral) {
          spendResources(state, action.playerId, { Minerals: 1 });
        }
        if (action.spendFuel) {
          spendResources(state, action.playerId, { Fuel: 1 });
        }
        
        state.pendingCombat.defenderResponded = true;
        
        // Resolve combat
        const result = resolveCombat(
          state,
          rng,
          state.pendingCombat.attackerId,
          state.pendingCombat.attackerShipId,
          state.pendingCombat.defenderId,
          state.pendingCombat.targetType,
          state.pendingCombat.targetId,
          state.pendingCombat.attackerSpentFuel,
          action.spendFuel,
          state.pendingCombat.attackerTechId,
          action.techId
        );
        
        // Apply consequences
        if (result.winnerId === state.pendingCombat.attackerId) {
          if (state.pendingCombat.targetType === 'ship') {
            // Destroy defender's ship
            const defPlayer = state.players[state.pendingCombat.defenderId];
            defPlayer.ships = defPlayer.ships.filter(s => s.id !== state.pendingCombat!.targetId);
            events.push({
              type: 'ShipDestroyed',
              shipId: state.pendingCombat.targetId,
              ownerId: state.pendingCombat.defenderId,
            });
          } else {
            // Capture colony (requires 1 Mineral + 1 Social Capital)
            // For MVP, just destroy it
            const defPlayer = state.players[state.pendingCombat.defenderId];
            defPlayer.colonies = defPlayer.colonies.filter(c => c.id !== state.pendingCombat!.targetId);
            spendResources(state, state.pendingCombat.defenderId, { SocialCapital: 2 });
            events.push({
              type: 'ColonyDestroyed',
              colonyId: state.pendingCombat.targetId,
              ownerId: state.pendingCombat.defenderId,
            });
          }
          
          // Update defender sustainability
          state.players[state.pendingCombat.defenderId].sustainability.consecutiveRoundsWithoutCombatLoss = 0;
        } else {
          // Attacker retreats (handled by player)
          state.players[state.pendingCombat.attackerId].sustainability.consecutiveRoundsWithoutCombatLoss = 0;
        }
        
        events.push({
          type: 'CombatResolved',
          winnerId: result.winnerId,
          loserId: result.winnerId === state.pendingCombat.attackerId 
            ? state.pendingCombat.defenderId 
            : state.pendingCombat.attackerId,
          attackerRoll: result.attackerRoll,
          defenderRoll: result.defenderRoll,
        });
        
        // Check for eliminations
        const eliminated = updateEliminationStatus(state);
        for (const pid of eliminated) {
          events.push({ type: 'PlayerEliminated', playerId: pid });
        }
        
        // Check for elimination victory
        const winners = checkEliminationVictory(state);
        if (winners.length > 0) {
          state.phase = 'GameOver';
          events.push({ type: 'GameOver', winnerIds: winners, victoryType: 'Elimination' });
        }
        
        state.pendingCombat = null;
        break;
      }
      
      // ========== Victory Actions ==========
      case 'ClaimVictory': {
        const result = validateVictoryClaim(state, action.playerId, action.victoryType);
        
        if (result.success) {
          state.phase = 'GameOver';
          const winnerIds = action.victoryType === 'Individual' 
            ? [action.playerId]
            : state.alliances
                .filter(a => a.playerIds.includes(action.playerId))
                .flatMap(a => a.playerIds);
          
          events.push({
            type: 'VictoryClaimed',
            playerId: action.playerId,
            victoryType: action.victoryType,
            success: true,
          });
          events.push({
            type: 'GameOver',
            winnerIds,
            victoryType: action.victoryType,
          });
        } else {
          // Apply penalty
          const player = state.players[action.playerId];
          if (player && result.penalty) {
            if (result.penalty.loseHalfResources) {
              for (const resource of Object.keys(player.hand) as ResourceType[]) {
                player.hand[resource] = Math.floor(player.hand[resource] / 2);
              }
            }
            // skipNextTurn would be tracked separately
          }
          
          events.push({
            type: 'VictoryClaimed',
            playerId: action.playerId,
            victoryType: action.victoryType,
            success: false,
          });
        }
        break;
      }
      
      // ========== Map Actions ==========
      case 'RevealTile': {
        if (!state.revealedTileIds.has(action.tileId)) {
          state.revealedTileIds.add(action.tileId);
          const tile = state.tiles[action.tileId];
          events.push({
            type: 'TileRevealed',
            tileId: action.tileId,
            tileType: tile?.type || 'Unknown',
            revealedBy: action.revealedBy,
          });
        }
        break;
      }
      
      default:
        return { success: false, error: `Unknown action type: ${(action as any).type}` };
    }
    
    // Log action
    state.actionLog.push({
      timestamp: Date.now(),
      playerId: 'playerId' in action ? (action as any).playerId : null,
      actionType: action.type,
      payload: action,
      rngCallsBefore: state.rngCallCount,
      resultSummary: 'success',
    });
    state.rngCallCount = rng.getCallCount();
    
    return { success: true, events };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

/**
 * Create a view of the state for a specific player
 * (Hides other players' private info, unrevealed tiles, etc.)
 */
export function createPlayerView(state: FullGameState, playerId: string): {
  public: any;
  private: any;
} {
  const publicPlayers = Object.values(state.players).map(p => ({
    id: p.id,
    name: p.name,
    color: p.color,
    ships: p.ships,
    colonies: p.colonies,
    deployedTechIds: p.deployedTechIds,
    allianceIds: p.allianceIds,
    isConnected: p.isConnected,
    isReady: p.isReady,
    resourceCount: Object.values(p.hand).reduce((a, b) => a + b, 0),
  }));
  
  const publicTiles: Record<string, any> = {};
  for (const [id, tile] of Object.entries(state.tiles)) {
    if (state.revealedTileIds.has(id)) {
      publicTiles[id] = {
        id: tile.id,
        type: tile.type,
        isRevealed: true,
        position: tile.position,
        layer: tile.layer,
        yields: tile.yields,
        hazardCost: tile.hazardCost,
        movementModifier: tile.movementModifier,
        imagePath: tile.imagePath,
      };
    } else {
      publicTiles[id] = {
        id: tile.id,
        type: 'Unknown',
        isRevealed: false,
        position: tile.position,
        layer: tile.layer,
      };
    }
  }
  
  const player = state.players[playerId];
  
  return {
    public: {
      gameId: state.gameId,
      phase: state.phase,
      turnNumber: state.turnNumber,
      activePlayerId: state.playerOrder[state.activePlayerIndex],
      playerOrder: state.playerOrder,
      config: state.config,
      players: publicPlayers,
      alliances: state.alliances,
      tiles: publicTiles,
      globalMovementModifier: state.globalMovementModifier,
      activeEvents: state.eventStack.filter(e => e.phase !== 'complete'),
      pendingCombat: state.pendingCombat ? {
        id: state.pendingCombat.id,
        attackerId: state.pendingCombat.attackerId,
        defenderId: state.pendingCombat.defenderId,
        targetType: state.pendingCombat.targetType,
      } : null,
    },
    private: player ? {
      hand: player.hand,
      techCards: player.techCardsInHand,
      eventCards: player.eventCardsInHand,
      sustainability: player.sustainability,
    } : null,
  };
}
