# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Lorahworld is a 3D multiplayer fantasy RPG built with a Bun/Turborepo monorepo architecture. The game features real-time multiplayer via Socket.IO with a tick-based authoritative server.

## Commands

```bash
# Install dependencies
bun install

# Development (runs both client and server)
bun run dev

# Build all packages
bun run build

# Run all tests
bun run test

# Run tests for a specific workspace
bun test --cwd apps/lorahworld-server
bun test --cwd apps/lorahworld-client
bun test --cwd packages/lorahworld-common

# Run a single test file
bun test path/to/file.test.ts

# Watch mode for tests
bun test --watch --cwd apps/lorahworld-client
```

## Architecture

### Monorepo Structure
- **apps/lorahworld-client**: Next.js 15 + React 19 + React Three Fiber client (port 4268)
- **apps/lorahworld-server**: Bun + Socket.IO authoritative game server (port 4269)
- **packages/lorahworld-common**: Shared types, schemas, and game logic

### Server Game Loop (`apps/lorahworld-server/src/game-loop/`)
The server runs a tick-based authoritative game loop (default 25 ticks/sec):
1. `game-loop.ts` - Main loop orchestration, manages input queues (join, leave, player inputs)
2. `game-tick.ts` - Single tick execution: process inputs → simulate → broadcast
3. `process-inputs.ts` - Handles player join/leave/movement inputs
4. `simulate/` - Physics and game state simulation
5. `post-tick-broadcast.ts` - Sends state updates to clients via Socket.IO

### Client Architecture (`apps/lorahworld-client/src/`)
- `app/` - Next.js App Router pages
- `game/` - Three.js game rendering (Canvas, Scene, Camera, HUD)
- `contexts/` - React contexts for game state (connection, player, time sync, physics)
- `stores/` - Zustand stores for client-side state
- `hooks/` - Custom React hooks
- `lib/` - Types, utility functions and helpers used across the entire client

### Shared Package (`packages/lorahworld-common/src/`)
- `GameState/` - Server game state schema and builder (Zod validated)
- `SocketEvents/` - TypeScript interfaces for Socket.IO events (ClientToServer, ServerToClient)
- `player/` - Player types, appearance, movement data
- `Physics/` - Shared physics calculations
- `world/` - Terrain and chunk coordinate systems

### Socket.IO Events
- **Client→Server**: `playerJoin`, `playerMove`, `playerLeave`, `queryUsers`, `queryTerrain`
- **Server→Client**: `playerJoined`, `playerLeft`, `playerMoved`, `playerSpawned`, `playerStateUpdated`, `timeSync`, `terrainLoaded`

### Path Aliases
Both client and server use `@/*` to map to `./src/*`. The common package exports are accessed via `@lorahworld/common/*`.
