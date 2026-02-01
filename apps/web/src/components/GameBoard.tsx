import { Stage, Layer, Group, RegularPolygon, Text, Image as KonvaImage, Circle } from 'react-konva';
import { useEffect, useState, useRef, useCallback } from 'react';
import { useGameStore } from '../store/gameStore';
import type { PublicTileState } from '@cosmic-arena/shared';

// Hex dimensions
const HEX_SIZE = 60;
const HEX_WIDTH = HEX_SIZE * 2;
const HEX_HEIGHT = Math.sqrt(3) * HEX_SIZE;

// Convert axial coordinates to pixel coordinates
function hexToPixel(q: number, r: number): { x: number; y: number } {
  const x = HEX_SIZE * (3 / 2 * q);
  const y = HEX_SIZE * (Math.sqrt(3) / 2 * q + Math.sqrt(3) * r);
  return { x, y };
}

// Tile colors by category
const TILE_COLORS: Record<string, string> = {
  ResourceZone: '#22c55e',
  HazardZone: '#ef4444',
  EmptyZone: '#64748b',
  SpecialZone: '#06b6d4',
  Unknown: '#374151',
};

// Tile type display names
const TILE_NAMES: Record<string, string> = {
  GalacticNucleus: 'Galactic Nucleus',
  ArtifactZone: 'Artifact Zone',
  Nebula: 'Nebula',
  BlackHole: 'Black Hole',
  Pulsar: 'Pulsar',
  RedDwarf: 'Red Dwarf',
  BlueGiant: 'Blue Giant',
  BinarySystem: 'Binary System',
  WhiteDwarf: 'White Dwarf',
  StellarNursery: 'Stellar Nursery',
  StarCluster: 'Star Cluster',
  AsteroidField: 'Asteroid Field',
  InterstellarMedium: 'Interstellar Medium',
  Wormhole: 'Wormhole',
  RoguePlanet: 'Rogue Planet',
  Unknown: '???',
};

interface HexTileProps {
  tile: PublicTileState;
  isSelected: boolean;
  hasShip: boolean;
  hasColony: boolean;
  shipColor?: string;
  colonyColor?: string;
  onClick: () => void;
}

function HexTile({ tile, isSelected, hasShip, hasColony, shipColor, colonyColor, onClick }: HexTileProps) {
  const { x, y } = hexToPixel(tile.position.x, tile.position.y);
  const category = tile.isRevealed ? getCategoryFromType(tile.type) : 'Unknown';
  const baseColor = TILE_COLORS[category];
  
  return (
    <Group x={x} y={y} onClick={onClick} onTap={onClick}>
      {/* Hex background */}
      <RegularPolygon
        sides={6}
        radius={HEX_SIZE - 2}
        fill={tile.isRevealed ? baseColor : '#1e293b'}
        stroke={isSelected ? '#fbbf24' : '#475569'}
        strokeWidth={isSelected ? 3 : 1}
        rotation={30}
        opacity={tile.isRevealed ? 0.8 : 0.4}
      />
      
      {/* Tile name */}
      <Text
        text={TILE_NAMES[tile.type] || tile.type}
        fontSize={tile.isRevealed ? 9 : 12}
        fill="#ffffff"
        align="center"
        verticalAlign="middle"
        width={HEX_SIZE * 1.5}
        height={20}
        offsetX={HEX_SIZE * 0.75}
        offsetY={tile.isRevealed ? 25 : 10}
      />
      
      {/* Resource yields */}
      {tile.isRevealed && tile.yields && tile.yields.length > 0 && (
        <Text
          text={tile.yields.map(y => `+${y.amount} ${y.type.substring(0, 3)}`).join(' ')}
          fontSize={7}
          fill="#94a3b8"
          align="center"
          width={HEX_SIZE * 1.5}
          offsetX={HEX_SIZE * 0.75}
          offsetY={-10}
        />
      )}
      
      {/* Colony indicator */}
      {hasColony && (
        <RegularPolygon
          x={-20}
          y={15}
          sides={4}
          radius={10}
          fill={colonyColor || '#ffffff'}
          stroke="#000000"
          strokeWidth={1}
          rotation={45}
        />
      )}
      
      {/* Ship indicator */}
      {hasShip && (
        <Group x={20} y={15}>
          <Circle
            radius={12}
            fill={shipColor || '#ffffff'}
            stroke="#000000"
            strokeWidth={1}
          />
          <Text
            text="🚀"
            fontSize={12}
            offsetX={6}
            offsetY={6}
          />
        </Group>
      )}
    </Group>
  );
}

function getCategoryFromType(type: string): string {
  const hazards = ['BlackHole', 'Pulsar', 'AsteroidField'];
  const specials = ['ArtifactZone', 'Wormhole'];
  const empties = ['InterstellarMedium'];
  
  if (hazards.includes(type)) return 'HazardZone';
  if (specials.includes(type)) return 'SpecialZone';
  if (empties.includes(type)) return 'EmptyZone';
  if (type === 'Unknown') return 'Unknown';
  return 'ResourceZone';
}

export function GameBoard() {
  const { tiles, players, selectedTileId, setSelectedTile, playerId } = useGameStore();
  const [stageSize, setStageSize] = useState({ width: 800, height: 600 });
  const [stagePos, setStagePos] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Update stage size on resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setStageSize({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    };
    
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);
  
  // Center the board initially
  useEffect(() => {
    if (Object.keys(tiles).length > 0) {
      setStagePos({
        x: stageSize.width / 2,
        y: stageSize.height / 2,
      });
    }
  }, [tiles, stageSize]);
  
  // Handle wheel zoom
  const handleWheel = useCallback((e: any) => {
    e.evt.preventDefault();
    
    const scaleBy = 1.1;
    const stage = e.target.getStage();
    const oldScale = stage.scaleX();
    const mousePointTo = {
      x: stage.getPointerPosition().x / oldScale - stage.x() / oldScale,
      y: stage.getPointerPosition().y / oldScale - stage.y() / oldScale,
    };
    
    const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
    const clampedScale = Math.max(0.3, Math.min(2, newScale));
    
    setScale(clampedScale);
    setStagePos({
      x: -(mousePointTo.x - stage.getPointerPosition().x / clampedScale) * clampedScale,
      y: -(mousePointTo.y - stage.getPointerPosition().y / clampedScale) * clampedScale,
    });
  }, []);
  
  // Build ship/colony lookup
  const shipsByTile: Record<string, { color: string }> = {};
  const coloniesByTile: Record<string, { color: string }> = {};
  
  for (const player of players) {
    for (const ship of player.ships) {
      shipsByTile[ship.tileId] = { color: player.color };
    }
    for (const colony of player.colonies) {
      coloniesByTile[colony.tileId] = { color: player.color };
    }
  }
  
  return (
    <div ref={containerRef} className="w-full h-full">
      <Stage
        width={stageSize.width}
        height={stageSize.height}
        x={stagePos.x}
        y={stagePos.y}
        scaleX={scale}
        scaleY={scale}
        draggable
        onWheel={handleWheel}
        onDragEnd={(e) => {
          setStagePos({
            x: e.target.x(),
            y: e.target.y(),
          });
        }}
      >
        <Layer>
          {Object.values(tiles).map((tile) => (
            <HexTile
              key={tile.id}
              tile={tile}
              isSelected={tile.id === selectedTileId}
              hasShip={!!shipsByTile[tile.id]}
              hasColony={!!coloniesByTile[tile.id]}
              shipColor={shipsByTile[tile.id]?.color}
              colonyColor={coloniesByTile[tile.id]?.color}
              onClick={() => setSelectedTile(tile.id === selectedTileId ? null : tile.id)}
            />
          ))}
        </Layer>
      </Stage>
    </div>
  );
}
