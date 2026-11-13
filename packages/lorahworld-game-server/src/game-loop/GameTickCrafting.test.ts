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
import type {
  AnnounceInventoryUpdatedEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import type { PlayerStateUpdatedEvent } from "@lorahworld/common/player";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { createWorldBlock, setWorldBlock } from "@lorahworld/common/Blocks";
import { countItemsOfType, createInventoryItem } from "@lorahworld/common/Inventory";
import { getCraftingRecipe } from "@lorahworld/common/Crafting";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: "crafter",
      appearance: DefaultCharacterAppearance,
    },
  };
}

function stateWithSpawnedPlayer(uid: string): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID),
    config: server_config,
    logger,
  });
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  const state = builder.exportState();
  state.player_positions[uid]!.position = [0.5, 0, 0.5];
  return state;
}

/** Ticks the state through the game loop, capturing what the owner is sent. */
function ticker(initial: ILorahworldServerGameState) {
  let state = initial;
  const inventories: { event: AnnounceInventoryUpdatedEvent; to_uid: string }[] = [];
  const skills: string[] = [];
  const playerStates: PlayerStateUpdatedEvent[] = [];
  const broadcaster = {
    ...createNoOpGameTickStateBroadcaster({
      inventoryUpdated: (event, to_uid) => inventories.push({ event, to_uid }),
    }),
    skillsUpdated: (_event: unknown, to_uid: string) => {
      skills.push(to_uid);
    },
    playerStateUpdated: (event: PlayerStateUpdatedEvent) => {
      playerStates.push(event);
    },
  };
  return {
    inventories,
    skills,
    playerStates,
    state: () => state,
    tick: (inputs: Parameters<typeof gameTick>[0]["inputs"]): void => {
      state = gameTick({
        state,
        inputs,
        server_config,
        world_id: DEFAULT_WORLD_ID,
        world_time_epoch_ms: Date.now(),
        broadcaster,
        logger,
      }).state;
    },
  };
}

describe("Game tick crafting and potions", () => {
  test("brewing at an alchemy table through the tick makes the potion and trains alchemy", () => {
    const uid = crypto.randomUUID();
    const initial = stateWithSpawnedPlayer(uid);
    setWorldBlock(
      initial.blocks,
      createWorldBlock("ALCHEMY_TABLE", [1, 0, 0]),
      server_config.chunk_size,
    );
    const slots = initial.player_inventories[uid]!.slots;
    slots[0] = createInventoryItem("glass_flask", 0, 1);
    slots[1] = createInventoryItem("lavender", 0, 1);
    slots[2] = createInventoryItem("honey", 0, 1);
    const run = ticker(initial);
    run.tick([{ type: "craftItem", uid, recipe_id: "clarity_potion", count: 1, timestamp: Date.now() }]);
    const state = run.state();
    expect(isValidGameState(state)).toBeTrue();
    expect(countItemsOfType(state.player_inventories[uid]!.slots, "clarity_potion")).toBeGreaterThanOrEqual(1);
    expect(countItemsOfType(state.player_inventories[uid]!.slots, "glass_flask")).toBe(0);
    expect(run.inventories.some((sent) => sent.to_uid === uid)).toBeTrue();
    expect(state.player_skills[uid]?.alchemy?.experience).toBe(
      getCraftingRecipe("clarity_potion").training!.experience,
    );
    expect(run.skills).toContain(uid);
  });

  test("a craft with its station out of reach changes nothing", () => {
    const uid = crypto.randomUUID();
    const initial = stateWithSpawnedPlayer(uid);
    const slots = initial.player_inventories[uid]!.slots;
    slots[0] = createInventoryItem("tree_stick", 0, 1);
    slots[1] = createInventoryItem("stones", 0, 1);
    const run = ticker(initial);
    run.tick([{ type: "craftItem", uid, recipe_id: "arrows", count: 1, timestamp: Date.now() }]);
    expect(countItemsOfType(run.state().player_inventories[uid]!.slots, "arrow")).toBe(0);
    expect(run.inventories.filter((sent) => sent.event.slots.some((item) => item?.item_type_id === "arrow"))).toHaveLength(0);
  });

  test("drinking a potion through the tick shows its effect on the player's state", () => {
    const uid = crypto.randomUUID();
    const initial = stateWithSpawnedPlayer(uid);
    initial.player_inventories[uid]!.slots[4] = createInventoryItem("stoneskin_potion", 0, 1);
    const run = ticker(initial);
    run.tick([{ type: "consumeInventoryItem", uid, slot: 4, timestamp: Date.now() }]);
    expect(run.state().player_inventories[uid]!.slots[4]).toBeNull();
    const latest = run.playerStates.filter((event) => event.uid === uid).at(-1);
    expect(latest?.status_effects?.some((effect) => effect.effect_id === "stoneskin")).toBeTrue();
  });
});
