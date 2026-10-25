"use client";

// loaded-solid-columns.ts
//
// The solid cells in a lattice column of the blocks the client holds now
// (`solid-columns.ts` over the blocks store), shared by the shelter probe
// and the rain's ground splashes.

import { worldToBlockCellCoordinate } from "@lorahworld/common/Blocks";
import useBlocksStore from "@/stores/useBlocksStore";
import { createSolidColumnLookup } from "./solid-columns";

const lookup = createSolidColumnLookup();

/** The loaded solid cells (lattice y, ascending) in the column over world (x, z), if any. */
export function loadedSolidColumnAt(x: number, z: number): readonly number[] | undefined {
  return lookup(
    useBlocksStore.getState().block_chunks,
    worldToBlockCellCoordinate(x),
    worldToBlockCellCoordinate(z),
  );
}
