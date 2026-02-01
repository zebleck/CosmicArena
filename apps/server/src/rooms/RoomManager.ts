import { nanoid } from 'nanoid';
import { GameRoom } from './GameRoom.js';
import type { GameConfig } from '@cosmic-arena/shared';

/**
 * Manages all active game rooms
 */
export class RoomManager {
  private rooms: Map<string, GameRoom> = new Map();
  
  /**
   * Create a new room with a unique code
   */
  createRoom(hostId: string, hostName: string, config?: Partial<GameConfig>): GameRoom {
    // Generate 6-character room code
    let roomCode: string;
    do {
      roomCode = nanoid(6).toUpperCase();
    } while (this.rooms.has(roomCode));
    
    const room = new GameRoom(roomCode, hostId, hostName, config);
    this.rooms.set(roomCode, room);
    
    console.log(`Room ${roomCode} created by ${hostName}`);
    return room;
  }
  
  /**
   * Get a room by code
   */
  getRoom(roomCode: string): GameRoom | undefined {
    return this.rooms.get(roomCode.toUpperCase());
  }
  
  /**
   * Remove a room
   */
  removeRoom(roomCode: string): void {
    const room = this.rooms.get(roomCode);
    if (room) {
      console.log(`Room ${roomCode} removed`);
      this.rooms.delete(roomCode);
    }
  }
  
  /**
   * Get total room count
   */
  getRoomCount(): number {
    return this.rooms.size;
  }
  
  /**
   * List all rooms (for debugging)
   */
  listRooms(): Array<{ code: string; playerCount: number; phase: string }> {
    return Array.from(this.rooms.values()).map(room => ({
      code: room.roomCode,
      playerCount: room.getPlayerCount(),
      phase: room.getPhase(),
    }));
  }
  
  /**
   * Find which room a player is in
   */
  findPlayerRoom(playerId: string): GameRoom | undefined {
    for (const room of this.rooms.values()) {
      if (room.hasPlayer(playerId)) {
        return room;
      }
    }
    return undefined;
  }
  
  /**
   * Clean up empty/stale rooms
   */
  cleanupStaleRooms(maxAgeMs: number = 3600000): void {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      if (room.getPlayerCount() === 0 && now - room.getLastActivityTime() > maxAgeMs) {
        console.log(`Cleaning up stale room ${code}`);
        this.rooms.delete(code);
      }
    }
  }
}
