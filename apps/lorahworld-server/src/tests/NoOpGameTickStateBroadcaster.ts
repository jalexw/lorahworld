import type { IGameTickStateBroadcaster } from "@/game-loop";

export default function createNoOpGameTickStateBroadcaster(overrides: Partial<IGameTickStateBroadcaster> = {}): IGameTickStateBroadcaster {
  const broadcaster: IGameTickStateBroadcaster = {
    playerJoinedWorld: () => {},
    playerLeft: () => {},
    playerMoved: () => {},
    timeSync: () => {},
    playerSpawned: () => {},
    playerSpawnScheduled: () => {},
    playerStateUpdated: () => {},
    mobStateUpdated: () => {},
    mobDespawned: () => {},
    projectileSpawned: () => {},
    projectileRemoved: () => {},
    entityDamaged: () => {},
    blockPlaced: () => {},
    blockBroken: () => {},
    worldPlayerList: () => {},
    terrainLoaded: () => {}
  };

  return {
    ...broadcaster,
    ...overrides
  }
}
