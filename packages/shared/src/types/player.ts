import { z } from 'zod';

// Resource types
export const ResourceType = z.enum([
  'Fuel',
  'Minerals',
  'Energy',
  'IntellectualCapital',
  'SocialCapital',
]);
export type ResourceType = z.infer<typeof ResourceType>;

// Resource hand (map of resource type to count)
export const ResourceHand = z.record(ResourceType, z.number());
export type ResourceHand = z.infer<typeof ResourceHand>;

// Ship entity
export const Ship = z.object({
  id: z.string(),
  ownerId: z.string(),
  tileId: z.string(),
  hasMovedThisTurn: z.boolean(),
  hasActedThisTurn: z.boolean(),
});
export type Ship = z.infer<typeof Ship>;

// Colony entity
export const Colony = z.object({
  id: z.string(),
  ownerId: z.string(),
  tileId: z.string(),
  hasProducedShipThisTurn: z.boolean(),
});
export type Colony = z.infer<typeof Colony>;

// Alliance between two players
export const Alliance = z.object({
  id: z.string(),
  playerIds: z.tuple([z.string(), z.string()]),
  formedOnTurn: z.number(),
});
export type Alliance = z.infer<typeof Alliance>;

// Public player state (visible to all)
export const PublicPlayerState = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
  ships: z.array(Ship),
  colonies: z.array(Colony),
  deployedTechIds: z.array(z.string()),
  allianceIds: z.array(z.string()),
  isConnected: z.boolean(),
  isReady: z.boolean(),
  // Visible resource counts (for UI, not actual cards)
  resourceCount: z.number(),
});
export type PublicPlayerState = z.infer<typeof PublicPlayerState>;

// Private player state (only visible to the owning player)
export const PrivatePlayerState = z.object({
  hand: ResourceHand,
  techCards: z.array(z.string()), // Tech card IDs in hand
  eventCards: z.array(z.string()), // Event card IDs in hand
  pendingPrompts: z.array(z.string()), // IDs of prompts awaiting response
});
export type PrivatePlayerState = z.infer<typeof PrivatePlayerState>;

// Full player state (server-side only)
export const FullPlayerState = PublicPlayerState.merge(PrivatePlayerState);
export type FullPlayerState = z.infer<typeof FullPlayerState>;

// Sustainability tracking for win conditions
export const SustainabilityTracker = z.object({
  consecutiveRoundsWithResourceInflow: z.number(),
  resourceTypesGainedLastRound: z.array(ResourceType),
  consecutiveRoundsWithoutPenalties: z.number(),
  consecutiveRoundsWithoutCombatLoss: z.number(),
});
export type SustainabilityTracker = z.infer<typeof SustainabilityTracker>;
