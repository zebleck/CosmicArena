import type { TileDefinition, TileType, TileCategory, BoardRegion, ResourceYield, HazardCost } from '@cosmic-arena/shared';
import { GameRNG } from './rng.js';

/**
 * Tile template for map generation
 */
interface TileTemplate {
  type: TileType;
  category: TileCategory;
  yields: ResourceYield[];
  hazardCost: HazardCost | null;
  movementModifier: number;
  interactionType: string | null;
  imagePath: string;
}

/**
 * Tile templates based on design docs
 */
const TILE_TEMPLATES: Record<string, TileTemplate> = {
  GalacticNucleus: {
    type: 'GalacticNucleus',
    category: 'ResourceZone',
    yields: [
      { type: 'Energy', amount: 3 },
      { type: 'Minerals', amount: 3 },
      { type: 'IntellectualCapital', amount: 1 },
    ],
    hazardCost: null,
    movementModifier: 0,
    interactionType: null,
    imagePath: '/images/Tiles/Galactic Nucleus.png',
  },
  ArtifactZone: {
    type: 'ArtifactZone',
    category: 'SpecialZone',
    yields: [],
    hazardCost: null,
    movementModifier: 0,
    interactionType: 'artifact',
    imagePath: '/images/Tiles/Artifact Zone.png',
  },
  Nebula: {
    type: 'Nebula',
    category: 'ResourceZone',
    yields: [
      { type: 'Energy', amount: 1 },
      { type: 'Fuel', amount: 2 },
    ],
    hazardCost: null,
    movementModifier: -1,
    interactionType: null,
    imagePath: '/images/Tiles/Nebula.png',
  },
  BlackHole: {
    type: 'BlackHole',
    category: 'HazardZone',
    yields: [
      { type: 'Energy', amount: 2 },
      { type: 'IntellectualCapital', amount: 2 },
    ],
    hazardCost: { type: 'Fuel', amount: 2, consequence: 'ship destroyed' },
    movementModifier: 0,
    interactionType: null,
    imagePath: '/images/Tiles/Black Hole.png',
  },
  Pulsar: {
    type: 'Pulsar',
    category: 'HazardZone',
    yields: [
      { type: 'Energy', amount: 4 },
      { type: 'Minerals', amount: 1 },
    ],
    hazardCost: { type: 'Minerals', amount: 1, consequence: 'ship damaged' },
    movementModifier: 0,
    interactionType: null,
    imagePath: '/images/Tiles/Pulsar.png',
  },
  RedDwarf: {
    type: 'RedDwarf',
    category: 'ResourceZone',
    yields: [
      { type: 'Energy', amount: 1 },
      { type: 'Minerals', amount: 1 },
      { type: 'Fuel', amount: 1 },
    ],
    hazardCost: null,
    movementModifier: 0,
    interactionType: null,
    imagePath: '/images/Tiles/Red Dwarf.png',
  },
  BlueGiant: {
    type: 'BlueGiant',
    category: 'ResourceZone',
    yields: [
      { type: 'Energy', amount: 2 },
      { type: 'IntellectualCapital', amount: 1 },
    ],
    hazardCost: null,
    movementModifier: 0,
    interactionType: null,
    imagePath: '/images/Tiles/Blue Giant.png',
  },
  BinarySystem: {
    type: 'BinarySystem',
    category: 'ResourceZone',
    yields: [
      { type: 'Energy', amount: 1 },
      { type: 'Fuel', amount: 1 },
    ],
    hazardCost: null,
    movementModifier: 0,
    interactionType: null,
    imagePath: '/images/Tiles/Binary Star System.png',
  },
  WhiteDwarf: {
    type: 'WhiteDwarf',
    category: 'ResourceZone',
    yields: [
      { type: 'Energy', amount: 1 },
      { type: 'Minerals', amount: 1 },
    ],
    hazardCost: null,
    movementModifier: 0,
    interactionType: null,
    imagePath: '/images/Tiles/White Dwarf.png',
  },
  StellarNursery: {
    type: 'StellarNursery',
    category: 'ResourceZone',
    yields: [
      { type: 'Fuel', amount: 2 },
      { type: 'IntellectualCapital', amount: 1 },
    ],
    hazardCost: null,
    movementModifier: 0,
    interactionType: null,
    imagePath: '/images/Tiles/Stellar Nursery.png',
  },
  StarCluster: {
    type: 'StarCluster',
    category: 'ResourceZone',
    yields: [
      { type: 'Energy', amount: 2 },
      { type: 'Minerals', amount: 2 },
      { type: 'Fuel', amount: 2 },
    ],
    hazardCost: null,
    movementModifier: 0,
    interactionType: null,
    imagePath: '/images/Tiles/Star Cluster.png',
  },
  AsteroidField: {
    type: 'AsteroidField',
    category: 'HazardZone',
    yields: [{ type: 'Minerals', amount: 2 }],
    hazardCost: { type: 'Fuel', amount: 1, consequence: 'ship damaged' },
    movementModifier: 0,
    interactionType: null,
    imagePath: '/images/Tiles/Asteroid Field.png',
  },
  InterstellarMedium: {
    type: 'InterstellarMedium',
    category: 'EmptyZone',
    yields: [{ type: 'Fuel', amount: 1 }],
    hazardCost: null,
    movementModifier: 1,
    interactionType: null,
    imagePath: '/images/Tiles/Interstellar Medium.png',
  },
  Wormhole: {
    type: 'Wormhole',
    category: 'SpecialZone',
    yields: [],
    hazardCost: null,
    movementModifier: 0,
    interactionType: 'wormhole',
    imagePath: '/images/Tiles/Worm Hole.png',
  },
  RoguePlanet: {
    type: 'RoguePlanet',
    category: 'ResourceZone',
    yields: [
      { type: 'Minerals', amount: 2 },
      { type: 'Fuel', amount: 2 },
      { type: 'IntellectualCapital', amount: 2 },
    ],
    hazardCost: null,
    movementModifier: 0,
    interactionType: 'rogue_planet',
    imagePath: '/images/Tiles/Rogue Planet 1.png',
  },
};

/**
 * Hex grid coordinate system (axial coordinates)
 */
interface HexCoord {
  q: number; // Column
  r: number; // Row
}

/**
 * Get all hex positions for a given ring (layer)
 */
function getHexRing(center: HexCoord, radius: number): HexCoord[] {
  if (radius === 0) return [center];
  
  const results: HexCoord[] = [];
  const directions: HexCoord[] = [
    { q: 1, r: 0 },
    { q: 0, r: 1 },
    { q: -1, r: 1 },
    { q: -1, r: 0 },
    { q: 0, r: -1 },
    { q: 1, r: -1 },
  ];
  
  // Start at the "top-right" of the ring
  let hex: HexCoord = { q: center.q + radius, r: center.r - radius };
  
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < radius; j++) {
      results.push({ ...hex });
      hex = { q: hex.q + directions[i].q, r: hex.r + directions[i].r };
    }
  }
  
  return results;
}

/**
 * Get adjacent hex positions
 */
function getHexNeighbors(hex: HexCoord): HexCoord[] {
  const directions: HexCoord[] = [
    { q: 1, r: 0 },
    { q: 0, r: 1 },
    { q: -1, r: 1 },
    { q: -1, r: 0 },
    { q: 0, r: -1 },
    { q: 1, r: -1 },
  ];
  return directions.map(d => ({ q: hex.q + d.q, r: hex.r + d.r }));
}

/**
 * Convert hex coord to tile ID
 */
function hexToId(hex: HexCoord): string {
  return `tile_${hex.q}_${hex.r}`;
}

/**
 * Determine which region (mini-board) a hex belongs to
 */
function getRegion(hex: HexCoord): BoardRegion {
  // Determine region based on angle from center
  const angle = Math.atan2(hex.r + hex.q / 2, hex.q * Math.sqrt(3) / 2);
  const normalized = ((angle + Math.PI) / (2 * Math.PI)) * 4;
  const quadrant = Math.floor(normalized) % 4;
  
  const regions: BoardRegion[] = ['Right', 'Bottom', 'Left', 'Top'];
  return regions[quadrant];
}

/**
 * Generate the full game map
 */
export function generateMap(rng: GameRNG, numLayers: number = 3): Record<string, TileDefinition> {
  const tiles: Record<string, TileDefinition> = {};
  const center: HexCoord = { q: 0, r: 0 };
  
  // Layer 0: Galactic Nucleus (center)
  const centerTile = createTile(center, 0, TILE_TEMPLATES.GalacticNucleus);
  tiles[centerTile.id] = centerTile;
  
  // Layer 1: Inner ring (6 tiles)
  const layer1Types = rng.shuffle([
    'ArtifactZone',
    'Nebula',
    'BlackHole',
    'Pulsar',
    'StarCluster',
    'StellarNursery',
  ]);
  const layer1Hexes = getHexRing(center, 1);
  layer1Hexes.forEach((hex, i) => {
    const template = TILE_TEMPLATES[layer1Types[i]];
    const tile = createTile(hex, 1, template);
    tiles[tile.id] = tile;
  });
  
  // Layer 2: Middle ring (12 tiles)
  const layer2Types = rng.shuffle([
    'RedDwarf', 'RedDwarf',
    'BlueGiant', 'BlueGiant',
    'BinarySystem', 'BinarySystem',
    'WhiteDwarf', 'WhiteDwarf',
    'AsteroidField', 'AsteroidField',
    'StellarNursery',
    'StarCluster',
  ]);
  const layer2Hexes = getHexRing(center, 2);
  layer2Hexes.forEach((hex, i) => {
    const template = TILE_TEMPLATES[layer2Types[i]];
    const tile = createTile(hex, 2, template);
    tiles[tile.id] = tile;
  });
  
  // Layer 3: Outer ring (18 tiles)
  const layer3Types = rng.shuffle([
    'InterstellarMedium', 'InterstellarMedium', 'InterstellarMedium', 'InterstellarMedium',
    'Wormhole', 'Wormhole',
    'RedDwarf', 'RedDwarf',
    'BlueGiant',
    'BinarySystem', 'BinarySystem',
    'WhiteDwarf', 'WhiteDwarf',
    'AsteroidField', 'AsteroidField',
    'Nebula',
    'StellarNursery',
    'StarCluster',
  ]);
  const layer3Hexes = getHexRing(center, 3);
  layer3Hexes.forEach((hex, i) => {
    const template = TILE_TEMPLATES[layer3Types[i]];
    const tile = createTile(hex, 3, template);
    tiles[tile.id] = tile;
  });
  
  // Set up adjacency
  Object.values(tiles).forEach(tile => {
    const hex = idToHex(tile.id);
    const neighbors = getHexNeighbors(hex);
    tile.adjacentTileIds = neighbors
      .map(n => hexToId(n))
      .filter(id => tiles[id] !== undefined);
  });
  
  return tiles;
}

/**
 * Create a single tile definition
 */
function createTile(hex: HexCoord, layer: number, template: TileTemplate): TileDefinition {
  return {
    id: hexToId(hex),
    type: template.type,
    category: template.category,
    layer,
    region: layer === 0 ? null : getRegion(hex),
    position: { x: hex.q, y: hex.r },
    adjacentTileIds: [], // Set later
    yields: [...template.yields],
    hazardCost: template.hazardCost,
    movementModifier: template.movementModifier,
    interactionType: template.interactionType,
    imagePath: template.imagePath,
  };
}

/**
 * Convert tile ID back to hex coord
 */
function idToHex(id: string): HexCoord {
  const parts = id.split('_');
  return { q: parseInt(parts[1]), r: parseInt(parts[2]) };
}

/**
 * Get starting positions for players (outer ring tiles)
 */
export function getStartingPositions(tiles: Record<string, TileDefinition>, numPlayers: number): string[] {
  const outerTiles = Object.values(tiles)
    .filter(t => t.layer === 3 && t.category !== 'HazardZone')
    .map(t => t.id);
  
  // Distribute players evenly around the outer ring
  const spacing = Math.floor(outerTiles.length / numPlayers);
  const positions: string[] = [];
  
  for (let i = 0; i < numPlayers; i++) {
    positions.push(outerTiles[i * spacing]);
  }
  
  return positions;
}

/**
 * Find wormhole tiles for teleportation
 */
export function getWormholeTiles(tiles: Record<string, TileDefinition>): string[] {
  return Object.values(tiles)
    .filter(t => t.type === 'Wormhole')
    .map(t => t.id);
}

/**
 * Swap two regions (for Galactic Collision event)
 */
export function swapRegions(
  tiles: Record<string, TileDefinition>,
  regionA: BoardRegion,
  regionB: BoardRegion
): void {
  const tilesA = Object.values(tiles).filter(t => t.region === regionA);
  const tilesB = Object.values(tiles).filter(t => t.region === regionB);
  
  tilesA.forEach(t => t.region = regionB);
  tilesB.forEach(t => t.region = regionA);
  
  // Note: This is a simplified swap. A full implementation would
  // also need to update positions and recalculate adjacencies.
}
