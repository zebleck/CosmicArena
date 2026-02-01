import { z } from 'zod';
import { ResourceType } from './player.js';

// Technology card definition
export const TechnologyCard = z.object({
  id: z.string(),
  name: z.string(),
  offensiveCapability: z.string(),
  defensiveCapability: z.string(),
  upkeep: z.array(z.object({
    type: ResourceType,
    amount: z.number(),
  })),
  imagePath: z.string().nullable(),
});
export type TechnologyCard = z.infer<typeof TechnologyCard>;

// Event card effect types
export const EventTargetType = z.enum([
  'AllPlayers',
  'RandomPlayer',
  'TileByLayer',
  'TileByType',
  'Global',
]);
export type EventTargetType = z.infer<typeof EventTargetType>;

// Event card definition
export const EventCard = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  targetType: EventTargetType,
  effectType: z.string(), // e.g., 'resource_loss', 'tile_transform', 'movement_modifier'
  effectParams: z.record(z.string(), z.unknown()),
  imagePath: z.string().nullable(),
});
export type EventCard = z.infer<typeof EventCard>;

// Trade proposal
export const TradeProposal = z.object({
  id: z.string(),
  initiatorId: z.string(),
  targetId: z.string(),
  offeredResources: z.record(ResourceType, z.number()),
  requestedResources: z.record(ResourceType, z.number()),
  status: z.enum(['pending', 'accepted', 'rejected', 'completed']),
});
export type TradeProposal = z.infer<typeof TradeProposal>;

// Trade choice (for prisoner's dilemma)
export const TradeChoice = z.enum(['Cooperate', 'Betray']);
export type TradeChoice = z.infer<typeof TradeChoice>;

// Combat result
export const CombatResult = z.object({
  attackerId: z.string(),
  defenderId: z.string(),
  attackerRoll: z.number(),
  defenderRoll: z.number(),
  attackerBonus: z.number(),
  defenderBonus: z.number(),
  winnerId: z.string(),
  consequence: z.string(),
});
export type CombatResult = z.infer<typeof CombatResult>;
