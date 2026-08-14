"use client";

import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import {
  blockCellKey,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";

export interface BlocksStoreState {
  /** Block cell key ("x,y,z") => the block occupying that cell */
  block_map: Record<string, WorldBlockDefinition>;
}

export interface BlocksStoreActions {
  saveBlocks: (blocks: readonly WorldBlockDefinition[]) => void;
  removeBlock: (position: BlockCellPosition) => void;
  /**
   * Forget every block — for leaving a world entirely (e.g. it was deleted
   * and regenerated: the replacement world reuses the same world id, so its
   * blocks would otherwise mix with the stale ones cached here).
   */
  clearBlocks: () => void;
}

export interface BlocksStore extends BlocksStoreState, BlocksStoreActions {}

/**
 * Every voxel block the client knows about, keyed by lattice cell. Fed by
 * chunk streaming (terrainLoaded events carry each chunk's blocks) and kept
 * live by blockPlaced / blockBroken events. Uses subscribeWithSelector for
 * the same reason the terrain store does: the physics engine provider
 * subscribes to rebuild its ground sampler when blocks change.
 */
export const useBlocksStore = create<BlocksStore>()(
  subscribeWithSelector((set) => ({
    block_map: {},
    saveBlocks: (blocks: readonly WorldBlockDefinition[]) =>
      set((state): BlocksStoreState => {
        if (blocks.length === 0) {
          return state;
        }
        // Copy so subscribers (rendering, physics) observe the change
        const newBlockMap = { ...state.block_map };
        for (const block of blocks) {
          const [x, y, z] = block.position;
          newBlockMap[blockCellKey(x, y, z)] = block;
        }
        return { block_map: newBlockMap };
      }),
    removeBlock: (position: BlockCellPosition) =>
      set((state): BlocksStoreState => {
        const key = blockCellKey(position[0], position[1], position[2]);
        if (!state.block_map[key]) {
          return state;
        }
        const newBlockMap = { ...state.block_map };
        delete newBlockMap[key];
        return { block_map: newBlockMap };
      }),
    clearBlocks: () => set({ block_map: {} }),
  })),
);

/** Whether a lattice cell currently holds a block (imperative lookup). */
export function isBlockAtCell(x: number, y: number, z: number): boolean {
  return !!useBlocksStore.getState().block_map[blockCellKey(x, y, z)];
}

export default useBlocksStore;
