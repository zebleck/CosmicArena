import { Server, Socket } from 'socket.io';
import { nanoid } from 'nanoid';
import type { ClientIntent, ServerUpdate } from '@cosmic-arena/shared';
import { RoomManager } from '../rooms/RoomManager.js';

/**
 * Setup all socket event handlers
 */
export function setupSocketHandlers(io: Server, roomManager: RoomManager): void {
  io.on('connection', (socket: Socket) => {
    console.log(`Client connected: ${socket.id}`);
    
    // Track which room this socket is in
    let currentRoom: string | null = null;
    let playerId: string | null = null;
    
    // Create room
    socket.on('createRoom', (data: { playerName: string }, callback) => {
      try {
        playerId = nanoid();
        const room = roomManager.createRoom(playerId, data.playerName);
        currentRoom = room.roomCode;
        
        // Join socket.io room for broadcasts
        socket.join(currentRoom);
        
        // Setup room callbacks
        room.setCallbacks(
          (update: ServerUpdate) => {
            io.to(currentRoom!).emit('update', update);
          },
          (targetPlayerId: string, update: ServerUpdate) => {
            const targetSocketId = room.getSocketIdForPlayer(targetPlayerId);
            if (targetSocketId) {
              io.to(targetSocketId).emit('update', update);
            }
          }
        );
        
        // Update socket mapping
        room.reconnectPlayer(playerId, socket.id);
        
        callback({ success: true, roomCode: currentRoom, playerId });
        console.log(`Player ${data.playerName} created room ${currentRoom}`);
        
        // Send initial room state after client has received the callback
        setTimeout(() => room.sendRoomUpdate(), 100);
      } catch (error) {
        callback({ success: false, error: String(error) });
      }
    });
    
    // Join room
    socket.on('joinRoom', (data: { roomCode: string; playerName: string }, callback) => {
      try {
        const room = roomManager.getRoom(data.roomCode);
        if (!room) {
          callback({ success: false, error: 'Room not found' });
          return;
        }
        
        playerId = nanoid();
        const result = room.addPlayer(playerId, data.playerName, socket.id);
        
        if (!result.success) {
          callback({ success: false, error: result.error });
          return;
        }
        
        currentRoom = room.roomCode;
        socket.join(currentRoom);
        
        callback({ success: true, roomCode: currentRoom, playerId });
        console.log(`Player ${data.playerName} joined room ${currentRoom}`);
        
        // Send room update after client has joined
        setTimeout(() => room.sendRoomUpdate(), 100);
      } catch (error) {
        callback({ success: false, error: String(error) });
      }
    });
    
    // Handle game intents
    socket.on('intent', (intent: ClientIntent, callback) => {
      if (!currentRoom) {
        callback({ success: false, error: 'Not in a room' });
        return;
      }
      
      const room = roomManager.getRoom(currentRoom);
      if (!room) {
        callback({ success: false, error: 'Room not found' });
        return;
      }
      
      const result = room.processIntent(socket.id, intent);
      callback(result);
    });
    
    // Leave room
    socket.on('leaveRoom', () => {
      if (currentRoom && playerId) {
        const room = roomManager.getRoom(currentRoom);
        if (room) {
          room.removePlayer(playerId);
          
          // Remove room if empty
          if (room.getPlayerCount() === 0) {
            roomManager.removeRoom(currentRoom);
          }
        }
        
        socket.leave(currentRoom);
        currentRoom = null;
        playerId = null;
      }
    });
    
    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
      
      if (currentRoom) {
        const room = roomManager.getRoom(currentRoom);
        if (room) {
          room.handleDisconnect(socket.id);
          
          // Don't remove room immediately - player might reconnect
          // Cleanup will happen via RoomManager.cleanupStaleRooms()
        }
      }
    });
    
    // Ping/pong for connection health
    socket.on('ping', (callback) => {
      callback({ pong: true, timestamp: Date.now() });
    });
  });
  
  // Periodic cleanup of stale rooms
  setInterval(() => {
    roomManager.cleanupStaleRooms();
  }, 60000); // Every minute
}
