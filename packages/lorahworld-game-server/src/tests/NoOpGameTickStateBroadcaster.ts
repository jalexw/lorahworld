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
    entitiesOutOfRange: () => {},
    projectileSpawned: () => {},
    projectileRemoved: () => {},
    entityDamaged: () => {},
    entityHealed: () => {},
    spellEffectPlayed: () => {},
    blockPlaced: () => {},
    blockBroken: () => {},
    blockUpdated: () => {},
    blockBreakingStarted: () => {},
    blockBreakingStopped: () => {},
    mapEdited: () => {},
    inventoryUpdated: () => {},
    playerEquipmentUpdated: () => {},
    playerHeldItemUpdated: () => {},
    playerEmoted: () => {},
    skillsUpdated: () => {},
    droppedItemUpdated: () => {},
    droppedItemRemoved: () => {},
    worldPlayerList: () => {},
    terrainLoaded: () => {},
    serverMessage: () => {},
    dungeonStatus: () => {},
    tutorialStatus: () => {},
    npcsInWorld: () => {},
    npcDialog: () => {},
    spawnPointUpdated: () => {},
    questLog: () => {},
    fishingLineUpdated: () => {},
  };

  return {
    ...broadcaster,
    ...overrides
  }
}
