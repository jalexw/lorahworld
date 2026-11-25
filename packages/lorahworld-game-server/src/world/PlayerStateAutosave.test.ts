import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "@lorahworld/common/GameState";
import type { ILogger } from "@lorahworld/common/ILogger";
import { createInventoryItem } from "@lorahworld/common/Inventory";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import type { WorldJoinRequest } from "@lorahworld/common/SocketEvents";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import ServerConfigLoader from "@/tests/test-config";
import PlayerStateAutosave from "./player-state-autosave";

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: () => {},
  error: () => {},
};

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `traveller-${uid.slice(0, 4)}`,
      appearance: DefaultCharacterAppearance,
    },
    persisted_state: null,
  };
}

function worldWith(...uids: string[]) {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: DEFAULT_WORLD_ID,
    config: ServerConfigLoader.load(),
    logger,
  });
  for (const uid of uids) {
    builder.joinGame(joinRequestFor(uid));
    builder.spawnPlayerImmediate(uid);
  }
  return builder;
}

describe("PlayerStateAutosave", () => {
  test("takes nothing until an autosave is asked for, and only once per ask", () => {
    const a = crypto.randomUUID();
    const builder = worldWith(a);
    const autosave = new PlayerStateAutosave();
    expect(autosave.takeDue(builder.exportState())).toBeNull();

    autosave.request();
    expect(autosave.isRequested).toBe(true);
    const taken = autosave.takeDue(builder.exportState());
    expect(taken?.map((snapshot) => snapshot.uid)).toEqual([a]);
    expect(autosave.isRequested).toBe(false);
    expect(autosave.takeDue(builder.exportState())).toBeNull();
  });

  test("saves a player again only once what they carry has changed", () => {
    const a = crypto.randomUUID();
    const b = crypto.randomUUID();
    const builder = worldWith(a, b);
    const autosave = new PlayerStateAutosave();
    expect(autosave.collectChanged(builder.exportState())).toHaveLength(2);
    // Nobody changed: nothing to write
    expect(autosave.collectChanged(builder.exportState())).toEqual([]);

    const state = builder.exportState();
    state.player_inventories[b]!.slots[0] = createInventoryItem("berries", 1, 3);
    const changed = autosave.collectChanged(state);
    expect(changed.map((snapshot) => snapshot.uid)).toEqual([b]);
    expect(changed[0]?.state.inventory.slots[0]?.quantity).toBe(3);
    expect(autosave.collectChanged(state)).toEqual([]);
  });

  test("a player who was forgotten (they left) is saved afresh when they are back", () => {
    const a = crypto.randomUUID();
    const builder = worldWith(a);
    const autosave = new PlayerStateAutosave();
    expect(autosave.collectChanged(builder.exportState())).toHaveLength(1);
    autosave.forget([a]);
    expect(autosave.collectChanged(builder.exportState())).toHaveLength(1);
  });

  test("players no longer in the world are dropped from its bookkeeping", () => {
    const a = crypto.randomUUID();
    const autosave = new PlayerStateAutosave();
    expect(autosave.collectChanged(worldWith(a).exportState())).toHaveLength(1);
    // The world empties, then the same player is back carrying the same
    expect(autosave.collectChanged(worldWith().exportState())).toEqual([]);
    expect(autosave.collectChanged(worldWith(a).exportState())).toHaveLength(1);
  });
});
