# Cosmic Arena

A multiplayer space strategy game where players compete to achieve galactic supremacy through resource management, colonization, trade, and combat.

## Features

- **Multiplayer**: Up to 6 players in real-time sessions
- **Cross-platform**: Runs on PC and mobile browsers as a PWA
- **Strategic Depth**: Balance economic, social, and military objectives
- **Dynamic Events**: Random galactic events that affect all players
- **Trade System**: Prisoner's dilemma-style trading with cooperation/betrayal mechanics
- **Alliance System**: Form and break alliances with other players

## Tech Stack

- **Frontend**: React + Vite + Tailwind CSS + Konva (canvas rendering)
- **Backend**: Node.js + Express + Socket.IO
- **Shared**: TypeScript monorepo with Zod validation
- **Game Engine**: Deterministic reducer-based state machine

## Project Structure

```
cosmic-arena/
├── apps/
│   ├── web/          # PWA client (React + Vite)
│   └── server/       # Multiplayer server (Node.js + Socket.IO)
├── packages/
│   ├── shared/       # Shared types and message schemas
│   └── game/         # Game rules engine
├── docs/             # Game design documents
└── images/           # Game assets (tiles, cards, etc.)
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+

### Installation

```bash
# Install dependencies
npm install

# Build shared packages
npm run build -w packages/shared
npm run build -w packages/game
```

### Development

```bash
# Start the server (in one terminal)
npm run dev:server

# Start the web client (in another terminal)
npm run dev:web
```

The web client will be available at `http://localhost:5173`
The server will be running at `http://localhost:3001`

### Playing

1. Open the web client in your browser
2. Enter your name and click "Create New Game"
3. Share the room code with friends
4. Once everyone is ready, the host can start the game

## Game Rules

See the [docs/](docs/) folder for detailed game rules:

- [Main Rules](docs/Cosmic%20Arena.md)
- [Game Phases](docs/Cosmic%20Arena%20Phases.md)
- [Cards](docs/Cosmic%20Arena%20Cards.md)
- [Map & Tiles](docs/Cosmic%20Arena%20Tile%20Details.md)
- [Special Mechanics](docs/Cosmic%20Arena%20Special%20Mechanics.md)
- [Win Conditions](docs/Cosmic%20Arena%20Winning%20Condition.md)

## Architecture

### Client-Server Communication

```
Client (Intent) → Server (Validate + Apply) → Broadcast (State Update)
```

- Clients send **intents** (desired actions)
- Server validates intents against game rules
- Server applies valid actions to authoritative state
- Server broadcasts public state + private state per player

### Game State

The server maintains the authoritative game state:
- Full map (including unrevealed tiles)
- All player hands (private to each player)
- RNG seed for deterministic replay
- Action log for debugging

Clients receive filtered views:
- Only revealed tiles
- Only their own private hand
- Public player info (positions, colonies, etc.)

## Contributing

This is a prototype. Feel free to fork and experiment!

## License

Private/Proprietary - All rights reserved
