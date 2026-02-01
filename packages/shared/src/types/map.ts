import { z } from 'zod';
import { ResourceType } from './player.js';

// Tile categories as per design docs
export const TileCategory = z.enum([
  'ResourceZone',
  'HazardZone',
  'EmptyZone',
  'SpecialZone',
]);
export type TileCategory = z.infer<typeof TileCategory>;

// Specific tile types
export const TileType = z.enum([
  // Central
  'GalacticNucleus',
  // First layer
  'ArtifactZone',
  'Nebula',
  'BlackHole',
  'Pulsar',
  // Second/third layers
  'RedDwarf',
  'BlueGiant',
  'BinarySystem',
  'WhiteDwarf',
  'StellarNursery',
  'StarCluster',
  'AsteroidField',
  // Third layer only
  'InterstellarMedium',
  'Wormhole',
  // Special
  'RoguePlanet',
  // Placeholder for unrevealed
  'Unknown',
]);
export type TileType = z.infer<typeof TileType>;

// Mini-board regions for Galactic Collision event
export const BoardRegion = z.enum(['Top', 'Right', 'Bottom', 'Left']);
export type BoardRegion = z.infer<typeof BoardRegion>;

// Resource yield definition
export const ResourceYield = z.object({
  type: ResourceType,
  amount: z.number(),
});
export type ResourceYield = z.infer<typeof ResourceYield>;

// Hazard cost definition
export const HazardCost = z.object({
  type: ResourceType,
  amount: z.number(),
  consequence: z.string(), // e.g., "ship destroyed", "damage"
});
export type HazardCost = z.infer<typeof HazardCost>;

// Full tile definition (server-side)
export const TileDefinition = z.object({
  id: z.string(),
  type: TileType,
  category: TileCategory,
  layer: z.number(), // 0 = center, 1 = first ring, 2 = second ring, etc.
  region: BoardRegion.nullable(), // For mini-board swapping
  position: z.object({ x: z.number(), y: z.number() }), // Grid coordinates
  adjacentTileIds: z.array(z.string()),
  yields: z.array(ResourceYield),
  hazardCost: HazardCost.nullable(),
  movementModifier: z.number().default(0), // +1 or -1 for certain tiles
  interactionType: z.string().nullable(), // Special interaction if any
  imagePath: z.string().nullable(), // Path to tile image
});
export type TileDefinition = z.infer<typeof TileDefinition>;

// Public tile state (what clients see)
export const PublicTileState = z.object({
  id: z.string(),
  type: TileType, // Will be 'Unknown' if not revealed
  isRevealed: z.boolean(),
  position: z.object({ x: z.number(), y: z.number() }),
  layer: z.number(),
  // Only included if revealed
  yields: z.array(ResourceYield).optional(),
  hazardCost: HazardCost.nullable().optional(),
  movementModifier: z.number().optional(),
  imagePath: z.string().nullable().optional(),
});
export type PublicTileState = z.infer<typeof PublicTileState>;

// Map state
export const MapState = z.object({
  tiles: z.record(z.string(), PublicTileState),
  // Track temporary effects from events
  globalMovementModifier: z.number().default(0),
  activeEvents: z.array(z.string()),
});
export type MapState = z.infer<typeof MapState>;
