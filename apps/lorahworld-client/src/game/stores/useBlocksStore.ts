"use client";

import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import {
  blockCellKey,
  parseBlockCellKey,
  type BlockCellKey,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import {
  EMPTY_BLOCK_CHUNKS,
  blockAtCell,
  withBlocksSaved,
  withCellEdits,
  withChunksOutsideRadiusEvicted,
  withChunksRefreshed,
  type TBlockChunks,
} from "./block-chunks";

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
  /**
   * The blocks occupying cells, chunk by chunk (see `block-chunks/`): a
   * change copies only the chunk map and the chunks it touches, and each
   * chunk's record keeps its identity until a block in it changes.
   */
  block_chunks: TBlockChunks;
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
   * Apply a map edit's cells (a mapEdited event: a prefab set down, the
   * ground cover a terrain stroke moved): the emptied cells cleared and the
   * placed blocks put in, as one change — settling any edit in flight there.
   */
  applyMapEdit: (
    broken: readonly BlockCellPosition[],
    placed: readonly WorldBlockDefinition[],
  ) => void;
  /**
   * Re-derive what is drawn of some chunks' blocks (see
   * `withChunksRefreshed`): the terrain under them changed, so the ground
   * cover's lift onto it is worked out again.
   */
  refreshChunks: (chunk_ids: Iterable<string>) => void;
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
   * around a center chunk (at the default chunk size, which the chunk
   * record is keyed by) — the client's render-distance eviction. Cells
   * with pending edits are kept (they are near the player by definition).
   */
  evictBlocksOutsideChunkRadius: (
    center_chunk_x: number,
    center_chunk_y: number,
    keep_radius_chunks: number,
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
 * Every voxel block the client knows about, by chunk and lattice cell. Fed by
 * chunk streaming (terrainLoaded events carry each chunk's blocks) and kept
 * live by blockPlaced / blockBroken events; the local player's own edits are
 * applied optimistically ahead of the server's confirmation. Uses
 * subscribeWithSelector for the same reason the terrain store does: the
 * physics engine provider subscribes to update its world collision when
 * blocks change.
 */
export const useBlocksStore = create<BlocksStore>()(
  subscribeWithSelector((set) => ({
    block_chunks: EMPTY_BLOCK_CHUNKS,
    pending_edits: {},
    saveBlocks: (blocks: readonly WorldBlockDefinition[]) =>
      set((state): Partial<BlocksStoreState> => {
        const block_chunks = withBlocksSaved(
          state.block_chunks,
          blocks,
          (key) => key in state.pending_edits,
        );
        return block_chunks === state.block_chunks ? state : { block_chunks };
      }),
    applyBlockPlaced: (block: WorldBlockDefinition) =>
      set((state): Partial<BlocksStoreState> => {
        const [x, y, z] = block.position;
        return {
          block_chunks: withCellEdits(state.block_chunks, [[block.position, block]]),
          pending_edits: withoutKey(state.pending_edits, blockCellKey(x, y, z)),
        };
      }),
    applyBlockBroken: (position: BlockCellPosition) =>
      set((state): Partial<BlocksStoreState> => ({
        block_chunks: withCellEdits(state.block_chunks, [[position, null]]),
        pending_edits: withoutKey(
          state.pending_edits,
          blockCellKey(position[0], position[1], position[2]),
        ),
      })),
    applyBlockUpdated: (block: WorldBlockDefinition) =>
      set((state): Partial<BlocksStoreState> => {
        const [x, y, z] = block.position;
        if (!blockAtCell(state.block_chunks, x, y, z) || state.pending_edits[blockCellKey(x, y, z)]) {
          return state;
        }
        return { block_chunks: withCellEdits(state.block_chunks, [[block.position, block]]) };
      }),
    applyMapEdit: (
      broken: readonly BlockCellPosition[],
      placed: readonly WorldBlockDefinition[],
    ) =>
      set((state): Partial<BlocksStoreState> => {
        if (broken.length === 0 && placed.length === 0) {
          return state;
        }
        const edits: [BlockCellPosition, WorldBlockDefinition | null][] = [
          ...broken.map((cell): [BlockCellPosition, null] => [cell, null]),
          ...placed.map((block): [BlockCellPosition, WorldBlockDefinition] => [block.position, block]),
        ];
        let pending_edits = state.pending_edits;
        for (const [[x, y, z]] of edits) {
          pending_edits = withoutKey(pending_edits, blockCellKey(x, y, z));
        }
        return { block_chunks: withCellEdits(state.block_chunks, edits), pending_edits };
      }),
    refreshChunks: (chunk_ids: Iterable<string>) =>
      set((state): Partial<BlocksStoreState> => {
        const block_chunks = withChunksRefreshed(state.block_chunks, chunk_ids);
        return block_chunks === state.block_chunks ? state : { block_chunks };
      }),
    optimisticReplaceBlock: (block: WorldBlockDefinition, now: number = Date.now()) =>
      set((state): Partial<BlocksStoreState> => {
        const [x, y, z] = block.position;
        const key = blockCellKey(x, y, z);
        const prev = blockAtCell(state.block_chunks, x, y, z);
        if (!prev || state.pending_edits[key]) {
          return state;
        }
        return {
          block_chunks: withCellEdits(state.block_chunks, [[block.position, block]]),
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
        if (blockAtCell(state.block_chunks, x, y, z) || state.pending_edits[key]) {
          return state;
        }
        return {
          block_chunks: withCellEdits(state.block_chunks, [[block.position, block]]),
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
        const prev = blockAtCell(state.block_chunks, ...position);
        if (!prev || state.pending_edits[key]) {
          return state;
        }
        return {
          block_chunks: withCellEdits(state.block_chunks, [[position, leaves_behind ?? null]]),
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
        const expired: [string, IPendingBlockEdit][] = Object.entries(
          state.pending_edits,
        ).filter(([, pending]) => pending.expires_at <= now);
        // The sweep runs every second: with nothing expired it must cost
        // nothing (it used to copy every loaded block each time)
        if (expired.length === 0) {
          return state;
        }
        const newPending = { ...state.pending_edits };
        const edits: [BlockCellPosition, WorldBlockDefinition | null][] = [];
        for (const [key, pending] of expired) {
          delete newPending[key];
          const cell: BlockCellPosition = parseBlockCellKey(key as BlockCellKey);
          if (pending.kind === "place" && !pending.prev) {
            // The placement was never confirmed: take the block back down.
            edits.push([cell, null]);
          } else if (pending.prev) {
            // The break (or the replacing placement) was never confirmed:
            // put the block it took away back up.
            edits.push([cell, pending.prev]);
          }
        }
        return {
          block_chunks: withCellEdits(state.block_chunks, edits),
          pending_edits: newPending,
        };
      }),
    evictBlocksOutsideChunkRadius: (
      center_chunk_x: number,
      center_chunk_y: number,
      keep_radius_chunks: number,
    ) =>
      set((state): Partial<BlocksStoreState> => {
        const block_chunks = withChunksOutsideRadiusEvicted(
          state.block_chunks,
          center_chunk_x,
          center_chunk_y,
          keep_radius_chunks,
          (key) => key in state.pending_edits,
        );
        return block_chunks === state.block_chunks ? state : { block_chunks };
      }),
    clearBlocks: () => set({ block_chunks: EMPTY_BLOCK_CHUNKS, pending_edits: {} }),
  })),
);

/** The block in a lattice cell, if any (imperative lookup). */
export function getBlockAtCell(
  x: number,
  y: number,
  z: number,
): WorldBlockDefinition | undefined {
  return blockAtCell(useBlocksStore.getState().block_chunks, x, y, z);
}

/** Whether a lattice cell currently holds a block (imperative lookup). */
export function isBlockAtCell(x: number, y: number, z: number): boolean {
  return getBlockAtCell(x, y, z) !== undefined;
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
