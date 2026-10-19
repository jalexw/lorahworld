// world-swap.test.ts
//
// Swapping worlds as the client's stores see it, event by event, through
// the same functions the socket handlers call: `worldSwapped` clears the
// stores, the old world's tail (still streaming until the server handles
// the remount's leave) arrives anyway, then the destination's `worldJoined`
// and its chunks. The server side of the ordering is pinned down in
// apps/lorahworld-server/src/world/WorldManager.test.ts ("world session
// boundary").

import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createWorldBlock } from "@lorahworld/common/Blocks";
import useTerrainStore from "@/stores/useTerrainStore";
import useBlocksStore from "@/stores/useBlocksStore";
import { blockRecordOf } from "@/stores/block-chunks";
import useBlockBreakingStore from "@/stores/useBlockBreakingStore";
import useMobsStore from "@/stores/useMobsStore";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";
import { rasterizeOverheadTerrain } from "@/game/hud/map/overhead-terrain-raster";
import { applyTerrainChunkPayload } from "./apply-terrain-chunk-payload";
import { clearWorldScopedStores } from "./clear-world-scoped-stores";
import { beginWorldSession } from "./begin-world-session";
import {
  LOCAL_PLAYER,
  chunkPayload,
  chunkTile,
  mobState,
  worldJoined,
} from "./test-fixtures";


// The world being left: two sand chunks with a log in each
const OLD_WORLD = "lorahworld";
const oldTiles = [chunkTile(0, "SAND"), chunkTile(1, "SAND")] as const;
const oldLogNear = createWorldBlock("WOOD_LOG", [3, 1, 3]);
const oldLogFar = createWorldBlock("WOOD_LOG", [13, 1, 3]);

// The destination: the same two chunks, grass, one stone in the far chunk
const NEW_WORLD = "far_realm";
const newTiles = [chunkTile(0, "GRASS"), chunkTile(1, "GRASS")] as const;
const newStone = createWorldBlock("STONE", [14, 1, 4]);

function playInOldWorld(): void {
  beginWorldSession(worldJoined(OLD_WORLD), LOCAL_PLAYER);
  applyTerrainChunkPayload(chunkPayload(oldTiles, [oldLogNear, oldLogFar]));
  useMobsStore.getState().setMobState(mobState(OLD_WORLD));
}

/** What the old world sends between worldSwapped and the server handling the leave. */
function oldWorldTail(): void {
  // The answer to a terrain query sent just before the swap
  applyTerrainChunkPayload(chunkPayload([oldTiles[1]], [oldLogFar]));
  useMobsStore.getState().setMobState(mobState(OLD_WORLD));
  useBlockBreakingStore.getState().startBreaking(LOCAL_PLAYER.uid, [13, 1, 3], 1_000);
}

function arriveInNewWorld(): void {
  applyTerrainChunkPayload(chunkPayload(newTiles, [newStone]));
}

const terrainIds = (): string[] =>
  Object.keys(useTerrainStore.getState().terrain_map).sort();
const blockCells = (): string[] =>
  Object.keys(blockRecordOf(useBlocksStore.getState().block_chunks)).sort();

// The stores are shared with every other test file in the run: start each
// test from empty stores and leave them empty
beforeEach(clearWorldScopedStores);
afterEach(clearWorldScopedStores);

describe("swapping worlds", () => {

  test("the destination starts from nothing of the old world, its in-flight tail included", () => {
    playInOldWorld();

    clearWorldScopedStores(); // worldSwapped
    oldWorldTail();
    beginWorldSession(worldJoined(NEW_WORLD), LOCAL_PLAYER);
    arriveInNewWorld();

    expect(terrainIds()).toEqual(newTiles.map((tile) => tile.id).sort());
    expect(blockCells()).toEqual(["14,1,4"]);
    expect(useMobsStore.getState().mobs).toEqual({});
    expect(useBlockBreakingStore.getState().breaking).toEqual({});
    expect(useJoinedWorldStore.getState().world).toBe(NEW_WORLD);
    expect(useTerrainStore.getState().loaded_chunks).toEqual({
      "(0,0)": true,
      "(1,0)": true,
    });
  });

  test("the minimap draws the destination alone", () => {
    playInOldWorld();
    clearWorldScopedStores();
    oldWorldTail();
    beginWorldSession(worldJoined(NEW_WORLD), LOCAL_PLAYER);
    arriveInNewWorld();

    // What useOverheadTerrainRaster rasterizes for the minimap and the map
    const raster = rasterizeOverheadTerrain(
      Object.values(useTerrainStore.getState().terrain_map),
    );
    expect(raster).toEqual(rasterizeOverheadTerrain(newTiles));
  });

  test("without the worldJoined boundary the old tail hides the destination's blocks (the reported bug)", () => {
    playInOldWorld();
    clearWorldScopedStores(); // worldSwapped — and nothing after it
    oldWorldTail();
    arriveInNewWorld();

    // The tail marked chunk (1,0) loaded, so the destination's payload for
    // it had its stone skipped and the old log stayed: drawn, but absent
    // from the server's world, so the player walks through it
    expect(blockCells()).toEqual(["13,1,3"]);
    // ...and the old chunk's sand still sits under the new grass
    expect(terrainIds()).toContain(oldTiles[1].id);
  });

  test("a trip through the lobby starts the next world from nothing", () => {
    // Leaving to the lobby clears nothing; the next join's worldJoined does
    playInOldWorld();
    beginWorldSession(worldJoined(NEW_WORLD), LOCAL_PLAYER);
    arriveInNewWorld();

    expect(terrainIds()).toEqual(newTiles.map((tile) => tile.id).sort());
    expect(blockCells()).toEqual(["14,1,4"]);
  });

  test("rejoining the same world takes its fresh payload over the stale one", () => {
    // A block broken while the player was away: their rejoin payload no
    // longer has it, and must not be skipped as already loaded
    playInOldWorld();
    beginWorldSession(worldJoined(OLD_WORLD), LOCAL_PLAYER);
    applyTerrainChunkPayload(chunkPayload(oldTiles, [oldLogNear]));

    expect(blockCells()).toEqual(["3,1,3"]);
  });
});

describe("applyTerrainChunkPayload", () => {
  test("stores a payload's terrain and blocks and marks its chunks loaded", () => {
    const applied = applyTerrainChunkPayload(
      chunkPayload(oldTiles, [oldLogNear, oldLogFar]),
    );

    expect(applied).toEqual({ terrain: 2, blocks: 2 });
    expect(blockCells()).toEqual(["13,1,3", "3,1,3"]);
    expect(useTerrainStore.getState().loaded_chunks).toEqual({
      "(0,0)": true,
      "(1,0)": true,
    });
  });

  test("skips what a loaded chunk already holds, keeping the terrain map's identity", () => {
    applyTerrainChunkPayload(chunkPayload(oldTiles, [oldLogNear]));
    const before = useTerrainStore.getState().terrain_map;

    // The server re-streams the square on a border cross: same tiles, and
    // the log since broken locally is not resurrected by the re-stream
    useBlocksStore.getState().applyBlockBroken([3, 1, 3]);
    const applied = applyTerrainChunkPayload(
      chunkPayload(oldTiles, [oldLogNear]),
    );

    expect(applied).toEqual({ terrain: 0, blocks: 0 });
    expect(useTerrainStore.getState().terrain_map).toBe(before);
    expect(blockCells()).toEqual([]);
  });
});
