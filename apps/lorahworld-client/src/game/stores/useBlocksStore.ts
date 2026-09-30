"use client";

import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import {
  blockCellKey,
  blockCellMinCorner,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";

/**
 * How long an optimistically applied block edit may wait for the server's
 * confirming blockPlaced / blockBroken event before it is rolled back.
 * Generous against round-trip time — a rollback should only ever mean the
 * server refused (or never received) the edit.
 */
export const PENDING_BLOCK_EDIT_TTL_MS = 4_000 as const satisfies number;

/**
 * An optimistic local edit awaiting its confirming server event. Kept beside
 * the block map (not inside it) so chunk snapshot payloads can tell "cell
 * with an edit in flight" apart from settled cells.
 */
export interface IPendingBlockEdit {
  kind: "place" | "break";
  /** Wall clock (Date.now ms) after which the edit is rolled back. */
  expires_at: number;
  /**
   * The block the edit took away — for a pending break, or a placement that
   * replaced a block (seeds sown on tilled soil) — restored if the edit
   * times out.
   */
  prev?: WorldBlockDefinition;
}

export interface BlocksStoreState {
  /** Block cell key ("x,y,z") => the block occupying that cell */
  block_map: Record<string, WorldBlockDefinition>;
  /** Cell key => optimistic edit awaiting server confirmation */
  pending_edits: Record<string, IPendingBlockEdit>;
}

export interface BlocksStoreActions {
  /**
   * Bulk-apply a chunk snapshot (terrainLoaded payload). Cells with an edit
   * in flight are skipped — the snapshot may predate the edit, and the
   * confirming event (or the rollback timeout) will settle them.
   */
  saveBlocks: (blocks: readonly WorldBlockDefinition[]) => void;
  /** Apply a confirmed blockPlaced event (also settles any pending edit). */
  applyBlockPlaced: (block: WorldBlockDefinition) => void;
  /** Apply a confirmed blockBroken event (also settles any pending edit). */
  applyBlockBroken: (position: BlockCellPosition) => void;
  /**
   * Apply a blockUpdated event: a growing block changed stage in place (a
   * crop grew, a hive filled or was harvested). Only a block the client
   * already holds is updated — growth is announced world-wide, and a hive
   * in a chunk that is not loaded must not appear without its tree (the
   * chunk brings the current stage when it streams in). Skipped for a cell
   * with an edit in flight, whose confirming event settles it.
   */
  applyBlockUpdated: (block: WorldBlockDefinition) => void;
  /**
   * Show a locally placed block immediately, before the server confirms it.
   * No-op if the cell is already occupied. Rolled back by
   * {@link BlocksStoreActions.rollbackExpiredBlockEdits} if no confirmation
   * arrives in time.
   */
  optimisticPlaceBlock: (block: WorldBlockDefinition, now?: number) => void;
  /**
   * Show a local placement that replaces the block in its cell (seeds sown
   * on tilled soil, tilled soil over a grass tuft) before the server
   * confirms it; the replaced block comes back if no confirmation arrives.
   * No-op if the cell is empty or already has an edit in flight.
   */
  optimisticReplaceBlock: (block: WorldBlockDefinition, now?: number) => void;
  /**
   * Remove a locally broken block immediately, before the server confirms.
   * No-op if the cell is empty or already has an edit in flight. A crop
   * leaves its soil behind: pass that as `leaves_behind` and it shows at
   * once (the server's blockBroken and blockPlaced follow).
   */
  optimisticBreakBlock: (
    position: BlockCellPosition,
    now?: number,
    leaves_behind?: WorldBlockDefinition,
  ) => void;
  /** Roll back optimistic edits whose confirmation never arrived. */
  rollbackExpiredBlockEdits: (now?: number) => void;
  /**
   * Forget blocks in chunks beyond a keep radius (Chebyshev, in chunks)
   * around a center chunk — the client's render-distance eviction. Cells
   * with pending edits are kept (they are near the player by definition).
   */
  evictBlocksOutsideChunkRadius: (
    center_chunk_x: number,
    center_chunk_y: number,
    keep_radius_chunks: number,
    chunk_size: number,
  ) => void;
  /**
   * Forget every block — for leaving a world entirely (e.g. it was deleted
   * and regenerated: the replacement world reuses the same world id, so its
   * blocks would otherwise mix with the stale ones cached here).
   */
  clearBlocks: () => void;
}

export interface BlocksStore extends BlocksStoreState, BlocksStoreActions {}

function withoutKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  if (!(key in record)) {
    return record;
  }
  const next = { ...record };
  delete next[key];
  return next;
}

/**
 * Every voxel block the client knows about, keyed by lattice cell. Fed by
 * chunk streaming (terrainLoaded events carry each chunk's blocks) and kept
 * live by blockPlaced / blockBroken events; the local player's own edits are
 * applied optimistically ahead of the server's confirmation. Uses
 * subscribeWithSelector for the same reason the terrain store does: the
 * physics engine provider subscribes to rebuild its ground sampler when
 * blocks change.
 */
export const useBlocksStore = create<BlocksStore>()(
  subscribeWithSelector((set) => ({
    block_map: {},
    pending_edits: {},
    saveBlocks: (blocks: readonly WorldBlockDefinition[]) =>
      set((state): Partial<BlocksStoreState> => {
        if (blocks.length === 0) {
          return state;
        }
        // Copy so subscribers (rendering, physics) observe the change
        const newBlockMap = { ...state.block_map };
        for (const block of blocks) {
          const [x, y, z] = block.position;
          const key = blockCellKey(x, y, z);
          if (state.pending_edits[key]) {
            continue;
          }
          newBlockMap[key] = block;
        }
        return { block_map: newBlockMap };
      }),
    applyBlockPlaced: (block: WorldBlockDefinition) =>
      set((state): Partial<BlocksStoreState> => {
        const [x, y, z] = block.position;
        const key = blockCellKey(x, y, z);
        return {
          block_map: { ...state.block_map, [key]: block },
          pending_edits: withoutKey(state.pending_edits, key),
        };
      }),
    applyBlockBroken: (position: BlockCellPosition) =>
      set((state): Partial<BlocksStoreState> => {
        const key = blockCellKey(position[0], position[1], position[2]);
        return {
          block_map: withoutKey(state.block_map, key),
          pending_edits: withoutKey(state.pending_edits, key),
        };
      }),
    applyBlockUpdated: (block: WorldBlockDefinition) =>
      set((state): Partial<BlocksStoreState> => {
        const [x, y, z] = block.position;
        const key = blockCellKey(x, y, z);
        if (!state.block_map[key] || state.pending_edits[key]) {
          return state;
        }
        return { block_map: { ...state.block_map, [key]: block } };
      }),
    optimisticReplaceBlock: (block: WorldBlockDefinition, now: number = Date.now()) =>
      set((state): Partial<BlocksStoreState> => {
        const [x, y, z] = block.position;
        const key = blockCellKey(x, y, z);
        const prev = state.block_map[key];
        if (!prev || state.pending_edits[key]) {
          return state;
        }
        return {
          block_map: { ...state.block_map, [key]: block },
          pending_edits: {
            ...state.pending_edits,
            [key]: { kind: "place", expires_at: now + PENDING_BLOCK_EDIT_TTL_MS, prev },
          },
        };
      }),
    optimisticPlaceBlock: (block: WorldBlockDefinition, now: number = Date.now()) =>
      set((state): Partial<BlocksStoreState> => {
        const [x, y, z] = block.position;
        const key = blockCellKey(x, y, z);
        if (state.block_map[key] || state.pending_edits[key]) {
          return state;
        }
        return {
          block_map: { ...state.block_map, [key]: block },
          pending_edits: {
            ...state.pending_edits,
            [key]: { kind: "place", expires_at: now + PENDING_BLOCK_EDIT_TTL_MS },
          },
        };
      }),
    optimisticBreakBlock: (
      position: BlockCellPosition,
      now: number = Date.now(),
      leaves_behind?: WorldBlockDefinition,
    ) =>
      set((state): Partial<BlocksStoreState> => {
        const key = blockCellKey(position[0], position[1], position[2]);
        const prev = state.block_map[key];
        if (!prev || state.pending_edits[key]) {
          return state;
        }
        return {
          block_map: leaves_behind
            ? { ...state.block_map, [key]: leaves_behind }
            : withoutKey(state.block_map, key),
          pending_edits: {
            ...state.pending_edits,
            [key]: {
              kind: "break",
              expires_at: now + PENDING_BLOCK_EDIT_TTL_MS,
              prev,
            },
          },
        };
      }),
    rollbackExpiredBlockEdits: (now: number = Date.now()) =>
      set((state): Partial<BlocksStoreState> => {
        let changed = false;
        const newBlockMap = { ...state.block_map };
        const newPending = { ...state.pending_edits };
        for (const [key, pending] of Object.entries(state.pending_edits)) {
          if (pending.expires_at > now) {
            continue;
          }
          changed = true;
          delete newPending[key];
          if (pending.kind === "place" && !pending.prev) {
            // The placement was never confirmed: take the block back down.
            delete newBlockMap[key];
          } else if (pending.prev) {
            // The break (or the replacing placement) was never confirmed:
            // put the block it took away back up.
            newBlockMap[key] = pending.prev;
          }
        }
        if (!changed) {
          return state;
        }
        return { block_map: newBlockMap, pending_edits: newPending };
      }),
    evictBlocksOutsideChunkRadius: (
      center_chunk_x: number,
      center_chunk_y: number,
      keep_radius_chunks: number,
      chunk_size: number,
    ) =>
      set((state): Partial<BlocksStoreState> => {
        let changed = false;
        const newBlockMap: Record<string, WorldBlockDefinition> = {};
        for (const [key, block] of Object.entries(state.block_map)) {
          if (state.pending_edits[key]) {
            newBlockMap[key] = block;
            continue;
          }
          const [x, , z] = block.position;
          // Same mapping as blockCellChunkId (chunk y is world z)
          const chunk_x = Math.floor(blockCellMinCorner(x) / chunk_size);
          const chunk_y = Math.floor(blockCellMinCorner(z) / chunk_size);
          if (
            Math.max(
              Math.abs(chunk_x - center_chunk_x),
              Math.abs(chunk_y - center_chunk_y),
            ) > keep_radius_chunks
          ) {
            changed = true;
            continue;
          }
          newBlockMap[key] = block;
        }
        if (!changed) {
          return state;
        }
        return { block_map: newBlockMap };
      }),
    clearBlocks: () => set({ block_map: {}, pending_edits: {} }),
  })),
);

/** Whether a lattice cell currently holds a block (imperative lookup). */
export function isBlockAtCell(x: number, y: number, z: number): boolean {
  return !!useBlocksStore.getState().block_map[blockCellKey(x, y, z)];
}

/** Whether a cell has an optimistic edit still awaiting the server. */
export function isPendingBlockEditAtCell(
  x: number,
  y: number,
  z: number,
): boolean {
  return !!useBlocksStore.getState().pending_edits[blockCellKey(x, y, z)];
}

export default useBlocksStore;

/**
 * Whether any optimistic *break* is still awaiting the server's blockBroken.
 * The mining controls wait for it before starting on the next block, so a
 * new start can never overtake the confirmation of the last (a player breaks
 * one block at a time server-side: a start would replace the unfinished one).
 */
export function hasPendingBlockBreak(): boolean {
  return Object.values(useBlocksStore.getState().pending_edits).some(
    (pending) => pending.kind === "break",
  );
}
