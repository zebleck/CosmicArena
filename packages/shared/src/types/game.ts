import { z } from 'zod';

// Game phases as per the design docs
export const GamePhase = z.enum([
  'Lobby',
  'ResourceGathering',
  'ActionPhase',
  'EventPhase',
  'Maintenance',
  'GameOver',
]);
export type GamePhase = z.infer<typeof GamePhase>;

// Game configuration
export const GameConfig = z.object({
  maxPlayers: z.number().min(2).max(6).default(4),
  turnTimeoutMs: z.number().default(120000), // 2 minutes per turn
  phaseTimeoutMs: z.number().default(60000), // 1 minute for phase decisions
});
export type GameConfig = z.infer<typeof GameConfig>;

// Core game state (public portion visible to all)
export const PublicGameState = z.object({
  gameId: z.string(),
  phase: GamePhase,
  turnNumber: z.number(),
  activePlayerId: z.string().nullable(),
  playerOrder: z.array(z.string()),
  config: GameConfig,
});
export type PublicGameState = z.infer<typeof PublicGameState>;

// Timer info for UI
export const TimerInfo = z.object({
  endsAt: z.number(), // Unix timestamp
  pausedAt: z.number().nullable(),
});
export type TimerInfo = z.infer<typeof TimerInfo>;
