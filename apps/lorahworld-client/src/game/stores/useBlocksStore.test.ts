import { beforeEach, describe, expect, test } from "bun:test";
import { createWorldBlock } from "@lorahworld/common/Blocks";
import useBlocksStore, {
  PENDING_BLOCK_EDIT_TTL_MS,
  isBlockAtCell,
} from "./useBlocksStore";

function resetStore(): void {
  useBlocksStore.setState({ block_map: {}, pending_edits: {} });
}

const T0 = 1_000_000 as const;
const AFTER_TTL = T0 + PENDING_BLOCK_EDIT_TTL_MS + 1;

describe("useBlocksStore optimistic edits", () => {
  beforeEach(resetStore);

  test("an optimistic placement shows immediately and is settled by blockPlaced", () => {
    const block = createWorldBlock("DIRT", [1, 2, 3]);
    useBlocksStore.getState().optimisticPlaceBlock(block, T0);
    expect(isBlockAtCell(1, 2, 3)).toBe(true);
    expect(useBlocksStore.getState().pending_edits["1,2,3"]).toBeDefined();

    useBlocksStore.getState().applyBlockPlaced(block);
    expect(isBlockAtCell(1, 2, 3)).toBe(true);
    expect(useBlocksStore.getState().pending_edits["1,2,3"]).toBeUndefined();

    // A later sweep must not take the confirmed block down
    useBlocksStore.getState().rollbackExpiredBlockEdits(AFTER_TTL);
    expect(isBlockAtCell(1, 2, 3)).toBe(true);
  });

  test("an unconfirmed placement rolls back after the TTL", () => {
    useBlocksStore
      .getState()
      .optimisticPlaceBlock(createWorldBlock("DIRT", [1, 2, 3]), T0);

    // Before the TTL nothing happens
    useBlocksStore.getState().rollbackExpiredBlockEdits(T0 + 100);
    expect(isBlockAtCell(1, 2, 3)).toBe(true);

    useBlocksStore.getState().rollbackExpiredBlockEdits(AFTER_TTL);
    expect(isBlockAtCell(1, 2, 3)).toBe(false);
    expect(useBlocksStore.getState().pending_edits["1,2,3"]).toBeUndefined();
  });

  test("an optimistic break hides the block and restores it if never confirmed", () => {
    const block = createWorldBlock("WOOD_LOG", [4, 1, 4]);
    useBlocksStore.getState().saveBlocks([block]);

    useBlocksStore.getState().optimisticBreakBlock([4, 1, 4], T0);
    expect(isBlockAtCell(4, 1, 4)).toBe(false);

    useBlocksStore.getState().rollbackExpiredBlockEdits(AFTER_TTL);
    expect(isBlockAtCell(4, 1, 4)).toBe(true);
    expect(useBlocksStore.getState().block_map["4,1,4"]).toEqual(block);
  });

  test("blockBroken settles an optimistic break", () => {
    const block = createWorldBlock("WOOD_LOG", [4, 1, 4]);
    useBlocksStore.getState().saveBlocks([block]);
    useBlocksStore.getState().optimisticBreakBlock([4, 1, 4], T0);

    useBlocksStore.getState().applyBlockBroken([4, 1, 4]);
    expect(isBlockAtCell(4, 1, 4)).toBe(false);

    // The settled break stays down after the TTL
    useBlocksStore.getState().rollbackExpiredBlockEdits(AFTER_TTL);
    expect(isBlockAtCell(4, 1, 4)).toBe(false);
  });

  test("optimistic placement into an occupied or pending cell is a no-op", () => {
    const existing = createWorldBlock("STONE", [0, 0, 0]);
    useBlocksStore.getState().saveBlocks([existing]);
    useBlocksStore
      .getState()
      .optimisticPlaceBlock(createWorldBlock("DIRT", [0, 0, 0]), T0);
    expect(useBlocksStore.getState().block_map["0,0,0"]).toEqual(existing);
    expect(useBlocksStore.getState().pending_edits["0,0,0"]).toBeUndefined();
  });

  test("chunk snapshots do not overwrite cells with an edit in flight", () => {
    // The player broke this block locally; a chunk payload snapshotted
    // before the break must not resurrect it
    const block = createWorldBlock("LEAVES", [7, 5, 7]);
    useBlocksStore.getState().saveBlocks([block]);
    useBlocksStore.getState().optimisticBreakBlock([7, 5, 7], T0);

    useBlocksStore.getState().saveBlocks([block]);
    expect(isBlockAtCell(7, 5, 7)).toBe(false);

    // ...and the same for a pending placement
    const placed = createWorldBlock("DIRT", [8, 1, 8]);
    useBlocksStore.getState().optimisticPlaceBlock(placed, T0);
    useBlocksStore.getState().saveBlocks([createWorldBlock("SAND", [8, 1, 8])]);
    expect(useBlocksStore.getState().block_map["8,1,8"]).toEqual(placed);
  });

  test("eviction drops blocks beyond the keep radius but keeps pending cells", () => {
    const chunk_size = 10;
    const near = createWorldBlock("DIRT", [5, 0, 5]); // chunk (0,0)
    const far = createWorldBlock("STONE", [95, 0, 95]); // chunk (9,9)
    const farPending = createWorldBlock("SAND", [85, 0, 85]); // chunk (8,8)
    useBlocksStore.getState().saveBlocks([near, far]);
    useBlocksStore.getState().optimisticPlaceBlock(farPending, T0);

    useBlocksStore
      .getState()
      .evictBlocksOutsideChunkRadius(0, 0, 3, chunk_size);

    expect(isBlockAtCell(5, 0, 5)).toBe(true);
    expect(isBlockAtCell(95, 0, 95)).toBe(false);
    // Pending edits survive eviction until they settle or expire
    expect(isBlockAtCell(85, 0, 85)).toBe(true);
  });

  test("clearBlocks forgets blocks and pending edits alike", () => {
    useBlocksStore.getState().saveBlocks([createWorldBlock("DIRT", [1, 1, 1])]);
    useBlocksStore
      .getState()
      .optimisticPlaceBlock(createWorldBlock("SAND", [2, 2, 2]), T0);
    useBlocksStore.getState().clearBlocks();
    expect(useBlocksStore.getState().block_map).toEqual({});
    expect(useBlocksStore.getState().pending_edits).toEqual({});
  });
});
