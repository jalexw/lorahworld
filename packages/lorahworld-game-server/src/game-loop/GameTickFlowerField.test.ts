import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  type ILorahworldServerGameState,
  isValidGameState,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type { AnnounceBlockPlacedEvent } from "@lorahworld/common/SocketEvents";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import {
  getWorldBlock,
  isFlowerBlockType,
  type TPersistedBlockEdit,
} from "@lorahworld/common/Blocks";
import { createInventoryItem } from "@lorahworld/common/Inventory";
import { getExperienceForSkillLevel } from "@lorahworld/common/SkillTrees";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

/**
 * A spawned player on a flat meadow (one grass tile over the chunks round
 * the origin), holding a healing staff with Flower Field learned and bound.
 */
function stateWithFloristOnMeadow(uid: string): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID),
    config: server_config,
    logger,
  });
  builder.joinGame({
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: "florist",
      appearance: DefaultCharacterAppearance,
    },
  });
  builder.spawnPlayerImmediate(uid);
  const state = builder.exportState();
  state.player_positions[uid]!.position = [0.5, 0, 0.5];
  state.player_skills[uid] = {
    life_magic: { experience: getExperienceForSkillLevel(3), ranks: { flower_field: 1 } },
  };
  state.player_inventories[uid]!.slots[0] = {
    ...createInventoryItem("healing_staff", 0, 1),
    abilities: ["flower_field"],
  };
  const size = server_config.chunk_size;
  state.terrain = { terrains: {}, chunks: {} };
  for (const [chunk_x, chunk_y] of [[-1, -1], [0, -1], [-1, 0], [0, 0]] as const) {
    const id = crypto.randomUUID();
    state.terrain.terrains[id] = {
      type: "terrain",
      terrain_type: "GRASS",
      id,
      width: size,
      length: size,
      origin: [chunk_x * size, 0, chunk_y * size],
      geometry_type: "flat",
    };
    state.terrain.chunks[`(${chunk_x},${chunk_y})`] = [id];
  }
  return state;
}

describe("Game tick flower field", () => {
  test("a Flower Field cast plants flowers that are broadcast and persisted like placed blocks", () => {
    const uid = crypto.randomUUID();
    const state = stateWithFloristOnMeadow(uid);
    const placedEvents: AnnounceBlockPlacedEvent[] = [];
    const persistedEdits: TPersistedBlockEdit[] = [];
    const result = gameTick({
      state,
      inputs: [
        {
          type: "castSpell",
          uid,
          spell_id: "flower_field",
          inventory_slot: 0,
          yaw: 0,
          pitch: 0,
          timestamp: Date.now(),
        },
      ],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster({
        blockPlaced: (event) => placedEvents.push(event),
      }),
      hooks: {
        onBlockEditsApplied: (edits) => persistedEdits.push(...edits),
      },
      logger,
    });

    expect(isValidGameState(result.state)).toBeTrue();
    expect(placedEvents.length).toBeGreaterThan(0);
    expect(persistedEdits).toHaveLength(placedEvents.length);
    for (const event of placedEvents) {
      expect(event.by_uid).toBe(uid);
      expect(event.world).toBe(DEFAULT_WORLD_ID);
      expect(isFlowerBlockType(event.block.block_type)).toBeTrue();
      expect(getWorldBlock(result.state.blocks, event.block.position)?.block_type).toBe(
        event.block.block_type,
      );
    }
  });
});
