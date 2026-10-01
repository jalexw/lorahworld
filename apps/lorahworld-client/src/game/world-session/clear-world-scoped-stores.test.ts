import { describe, expect, test } from "bun:test";
import { createWorldBlock } from "@lorahworld/common/Blocks";
import { createEmptyInventorySlots } from "@lorahworld/common/Inventory";
import useTerrainStore from "@/stores/useTerrainStore";
import useBlocksStore from "@/stores/useBlocksStore";
import useBlockBreakingStore from "@/stores/useBlockBreakingStore";
import useMobsStore from "@/stores/useMobsStore";
import useProjectilesStore from "@/stores/useProjectilesStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import usePlayerStatesStore, {
  type PlayerStatesStoreItem,
} from "@/stores/usePlayerStatesStore";
import usePlayerSpawnDetailsStore from "@/stores/usePlayerSpawnDetailsStore";
import useDroppedItemsStore from "@/stores/useDroppedItemsStore";
import useInventoryStore from "@/stores/useInventoryStore";
import useSkillsStore from "@/stores/useSkillsStore";
import useLocalPlayerBowStore from "@/stores/useLocalPlayerBowStore";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";
import { applyTerrainChunkPayload } from "./apply-terrain-chunk-payload";
import { clearWorldScopedStores } from "./clear-world-scoped-stores";
import { beginWorldSession } from "./begin-world-session";
import { chunkPayload, chunkTile, mobState } from "./test-fixtures";

const UID = crypto.randomUUID();

/** Put something of a world into every world-scoped store. */
function fillWorldScopedStores(world: string): void {
  useJoinedWorldStore.getState().setJoinedWorld(world);
  applyTerrainChunkPayload(
    chunkPayload([chunkTile(0, "GRASS")], [createWorldBlock("DIRT", [1, 1, 1])]),
  );
  useBlockBreakingStore.getState().startBreaking(UID, [1, 1, 1], 1_000);
  useMobsStore.getState().setMobState(mobState(world));
  useProjectilesStore.setState({
    projectiles: { p1: {} as never },
  });
  usePlayerMovementsStore
    .getState()
    .setPlayerMovement(UID, 1, 1, world, [1, 2, 3], [0, 0, 0]);
  usePlayerStatesStore.getState().setPlayerState(UID, {
    server_tick: 1,
    health: 10,
    max_health: 10,
    mana: 5,
    max_mana: 5,
  } as PlayerStatesStoreItem);
  usePlayerSpawnDetailsStore.getState().setSpawnDetails(UID, world, [1, 2, 3], 1);
  useDroppedItemsStore.setState({ dropped_items: { d1: {} as never } });
  useInventoryStore.getState().setSlots(createEmptyInventorySlots());
  useSkillsStore.getState().setSkills({});
  useLocalPlayerBowStore.getState().startDraw({} as never);
}

function expectWorldScopedStoresEmpty(): void {
  expect(useTerrainStore.getState().terrain_map).toEqual({});
  expect(useTerrainStore.getState().loaded_chunks).toEqual({});
  expect(useBlocksStore.getState().block_map).toEqual({});
  expect(useBlockBreakingStore.getState().breaking).toEqual({});
  expect(useMobsStore.getState().mobs).toEqual({});
  expect(useProjectilesStore.getState().projectiles).toEqual({});
  expect(usePlayerMovementsStore.getState().player_positions).toEqual({});
  expect(usePlayerStatesStore.getState().player_states).toEqual({});
  expect(usePlayerSpawnDetailsStore.getState().player_spawn_details).toEqual({});
  expect(useDroppedItemsStore.getState().dropped_items).toEqual({});
  expect(useInventoryStore.getState().synced).toBe(false);
  expect(useSkillsStore.getState().synced).toBe(false);
  expect(useLocalPlayerBowStore.getState().draw).toBeNull();
}

describe("clearWorldScopedStores", () => {
  test("forgets everything a world left in the stores", () => {
    fillWorldScopedStores("lorahworld");
    clearWorldScopedStores();

    expectWorldScopedStoresEmpty();
    expect(useJoinedWorldStore.getState().world).toBeNull();
  });
});

describe("beginWorldSession", () => {
  test("starts the joined world from empty stores and records its id", () => {
    fillWorldScopedStores("lorahworld");
    beginWorldSession({ type: "worldJoined", world: "far_realm" });

    expectWorldScopedStoresEmpty();
    expect(useJoinedWorldStore.getState().world).toBe("far_realm");
  });
});
