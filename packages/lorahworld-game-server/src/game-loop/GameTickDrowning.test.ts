import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  isValidGameState,
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type { WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import type { PlayerStateUpdatedEvent } from "@lorahworld/common/player";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { createHeightfieldTerrain } from "@lorahworld/common/Terrain";
import { BREATH_MAX_SECONDS, DROWNING_HIT_FRACTION } from "@lorahworld/common/physics/water/breath";
import { SWIM_FLOAT_SUBMERSION } from "@lorahworld/common/physics/water/swimming";
import { getPlayerCollisionBody } from "@lorahworld/common/player";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";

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
      name: "swimmer",
      appearance: DefaultCharacterAppearance,
    },
  };
}

/** A spawned player standing on the bed of a sea 6 deep laid all round spawn. */
function stateWithPlayerUnderTheSea(uid: string): ILorahworldServerGameState {
  const state = createDefaultGameState(DEFAULT_WORLD_ID);
  const size = server_config.chunk_size;
  const radius = server_config.chunk_render_distance + 2;
  for (let chunk_x = -radius; chunk_x <= radius; chunk_x++) {
    for (let chunk_y = -radius; chunk_y <= radius; chunk_y++) {
      const tile = createHeightfieldTerrain({
        id: crypto.randomUUID(),
        terrain_type: "SAND",
        origin_x: chunk_x * size,
        origin_z: chunk_y * size,
        width: size,
        length: size,
        heightAt: () => -6,
        water: { level: 0, frozen: false },
      });
      state.terrain.terrains[tile.id] = tile;
      state.terrain.chunks[`(${chunk_x},${chunk_y})`] = [tile.id];
    }
  }
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state,
    config: server_config,
    logger,
  });
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  const spawned = builder.exportState();
  spawned.player_positions[uid]!.position[1] = -6;
  return spawned;
}

/** Holding crouch: a swimmer dives (and keeps to the bottom). */
function diveInput(uid: string, sequence: number): ClientControlsInput {
  return {
    type: "input",
    uid,
    socket_id: "sock",
    sequence,
    timestamp: Date.now(),
    moveForward: false,
    moveBackward: false,
    moveLeft: false,
    moveRight: false,
    jump: false,
    crouch: true,
    sprint: false,
    cameraYaw: Math.PI,
  };
}

describe("Game tick drowning", () => {
  test("a player diving under the sea is told their breath running out, then drowns", () => {
    const uid = crypto.randomUUID();
    let state = stateWithPlayerUnderTheSea(uid);
    let sequence = 0;
    expect(state.player_positions[uid]!.position[1]).toBeCloseTo(-6, 6);
    const max_health = state.player_states[uid]!.max_health;
    const updates: PlayerStateUpdatedEvent[] = [];
    const broadcaster = createNoOpGameTickStateBroadcaster({
      playerStateUpdated: (event: PlayerStateUpdatedEvent) => {
        updates.push(event);
      },
    });
    const tick = (): void => {
      state = gameTick({
        state,
        inputs: [diveInput(uid, sequence++)],
        server_config,
        world_id: DEFAULT_WORLD_ID,
        world_time_epoch_ms: Date.now(),
        broadcaster,
        logger,
      }).state;
    };
    tick();
    expect(isValidGameState(state)).toBeTrue();
    expect(updates.at(-1)!.breath).toBeLessThan(BREATH_MAX_SECONDS);
    for (let i = 0; i < server_config.tickrate * (BREATH_MAX_SECONDS + 1.5); i++) {
      tick();
    }
    // Still on the bottom, diving
    expect(state.player_positions[uid]!.position[1]).toBeCloseTo(-6, 6);
    expect(state.player_positions[uid]!.swimming).toBe(true);
    const last = updates.at(-1)!;
    expect(last.breath).toBe(0);
    expect(last.health).toBeCloseTo(max_health * (1 - DROWNING_HIT_FRACTION), 6);
  });

  test("a player who lets go floats up from the bottom, swimming, and breathes again", () => {
    const uid = crypto.randomUUID();
    let state = stateWithPlayerUnderTheSea(uid);
    const updates: PlayerStateUpdatedEvent[] = [];
    const broadcaster = createNoOpGameTickStateBroadcaster({
      playerStateUpdated: (event: PlayerStateUpdatedEvent) => {
        updates.push(event);
      },
    });
    for (let i = 0; i < server_config.tickrate * 8; i++) {
      state = gameTick({
        state,
        inputs: [],
        server_config,
        world_id: DEFAULT_WORLD_ID,
        world_time_epoch_ms: Date.now(),
        broadcaster,
        logger,
      }).state;
    }
    const float_y = -SWIM_FLOAT_SUBMERSION * getPlayerCollisionBody(DefaultCharacterAppearance).height;
    expect(state.player_positions[uid]!.position[1]).toBeCloseTo(float_y, 2);
    expect(state.player_positions[uid]!.swimming).toBe(true);
    expect(state.player_states[uid]!.breath).toBeUndefined();
    expect(state.player_states[uid]!.health).toBe(state.player_states[uid]!.max_health);
  });
});
