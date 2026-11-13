import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  type ILorahworldServerGameState,
  type IPortalContact,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type { WorldJoinRequest } from "@lorahworld/common/SocketEvents";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { createWorldBlock } from "@lorahworld/common/Blocks";
import { setWorldBlock } from "@lorahworld/common/Blocks";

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
      name: "portal-tester",
      appearance: DefaultCharacterAppearance,
    },
  };
}

/** A state with one spawned player standing at the given position. */
function stateWithSpawnedPlayerAt(
  uid: string,
  position: [number, number, number],
): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID),
    config: server_config,
    logger,
  });
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  const state = builder.exportState();
  state.player_positions[uid]!.position = position;
  return state;
}

describe("Game tick portal contact reporting", () => {
  test("a player standing in a portal is reported through onPortalContacts", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayerAt(uid, [0.5, 0, 0.5]);
    setWorldBlock(
      state.blocks,
      createWorldBlock("PORTAL", [0, 0, 0], {
        portal_destination: "far_realm",
      }),
      server_config.chunk_size,
    );

    const reported: IPortalContact[] = [];
    const result = gameTick({
      state,
      inputs: [],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster(),
      hooks: {
        onPortalContacts: (contacts) => reported.push(...contacts),
      },
      logger,
    });

    expect(result.state.server_tick).toBe(state.server_tick + 1);
    expect(reported).toEqual([
      { uid, destination_world_id: "far_realm" },
    ]);
  });

  test("no hook call when nobody is inside a portal", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayerAt(uid, [10.5, 0, 10.5]);
    setWorldBlock(
      state.blocks,
      createWorldBlock("PORTAL", [0, 0, 0], {
        portal_destination: "far_realm",
      }),
      server_config.chunk_size,
    );

    let calls = 0;
    gameTick({
      state,
      inputs: [],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster(),
      hooks: {
        onPortalContacts: () => {
          calls += 1;
        },
      },
      logger,
    });
    expect(calls).toBe(0);
  });
});
