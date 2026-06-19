import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import gatherPlayersWhoChangedChunks, {
  mapPlayerChunkIds,
} from "./gather-players-who-changed-chunks";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";

const CHUNK_SIZE = 10;

function makeStateWithPositions(
  positions: Record<string, [number, number, number]>,
): ILorahworldServerGameState {
  const state = structuredClone(
    LorahworldServerGameStateBuilder.defaultGameState(DEFAULT_WORLD_ID),
  );
  for (const [uid, position] of Object.entries(positions)) {
    state.player_positions[uid] = {
      uid,
      position,
      velocity: [0, 0, 0],
    };
  }
  return state;
}

describe("gatherPlayersWhoChangedChunks", () => {
  test("detects a player crossing a chunk border", () => {
    const before = makeStateWithPositions({
      alice: [9.5, 0, 5],
      bob: [3, 0, 3],
    });
    const after = makeStateWithPositions({
      alice: [10.5, 0, 5], // crossed east into chunk (1,0)
      bob: [4, 0, 3], // still inside chunk (0,0)
    });

    const changed = gatherPlayersWhoChangedChunks({
      previousChunkIds: mapPlayerChunkIds(before, CHUNK_SIZE),
      state: after,
      chunk_size: CHUNK_SIZE,
    });

    expect(changed.has("alice")).toBeTrue();
    expect(changed.has("bob")).toBeFalse();
  });

  test("treats players who just gained a position as changed", () => {
    const before = makeStateWithPositions({});
    const after = makeStateWithPositions({ alice: [0, 0, 0] });

    const changed = gatherPlayersWhoChangedChunks({
      previousChunkIds: mapPlayerChunkIds(before, CHUNK_SIZE),
      state: after,
      chunk_size: CHUNK_SIZE,
    });

    expect(changed.has("alice")).toBeTrue();
  });

  test("reports nobody when nobody moved between chunks", () => {
    const state = makeStateWithPositions({
      alice: [9.5, 0, 5],
      bob: [-3, 0, -3],
    });

    const changed = gatherPlayersWhoChangedChunks({
      previousChunkIds: mapPlayerChunkIds(state, CHUNK_SIZE),
      state,
      chunk_size: CHUNK_SIZE,
    });

    expect(changed.size).toBe(0);
  });

  test("uses negative-coordinate chunks correctly", () => {
    const before = makeStateWithPositions({ alice: [-0.5, 0, -0.5] });
    const after = makeStateWithPositions({ alice: [0.5, 0, 0.5] });

    const changed = gatherPlayersWhoChangedChunks({
      previousChunkIds: mapPlayerChunkIds(before, CHUNK_SIZE),
      state: after,
      chunk_size: CHUNK_SIZE,
    });

    expect(changed.has("alice")).toBeTrue();
  });
});
