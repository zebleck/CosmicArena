import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { RoomManager } from './rooms/RoomManager.js';
import { setupSocketHandlers } from './socket/handlers.js';

const PORT = process.env.PORT || 3001;

const app = express();
app.use(cors());
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
});

// Room manager singleton
const roomManager = new RoomManager();

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', rooms: roomManager.getRoomCount() });
});

// API endpoint to list active rooms (for debugging)
app.get('/api/rooms', (_req, res) => {
  res.json(roomManager.listRooms());
});

// Setup socket handlers
setupSocketHandlers(io, roomManager);

httpServer.listen(PORT, () => {
  console.log(`Cosmic Arena server running on port ${PORT}`);
});
