"use client";

import { create } from "zustand";
import {
  blockCellKey,
  type BlockCellPosition,
} from "@lorahworld/common/Blocks";

/**
 * How many crack stages the breaking overlay draws, from the first hairline
 * to the block a moment from crumbling — Minecraft's ten destroy stages.
 */
export const BLOCK_CRACK_STAGE_COUNT = 10 as const satisfies number;

/** A block someone is in the middle of breaking. */
export interface IBlockBreakingEntry {
  position: BlockCellPosition;
  /** performance.now() when the break began (as far as this client knows). */
  started_at_ms: number;
  /** How long the break takes; 0 for a block that breaks instantly. */
  duration_ms: number;
}

export interface BlockBreakingStoreState {
  /** uid => the block that player is breaking. One block per player. */
  breaking: Record<string, IBlockBreakingEntry>;
}

export interface BlockBreakingStoreActions {
  /** A player began breaking a block (replacing whatever they were breaking). */
  startBreaking: (
    uid: string,
    position: BlockCellPosition,
    duration_ms: number,
    now?: number,
  ) => void;
  /** A player gave up on their block (or it broke). */
  stopBreaking: (uid: string) => void;
  /** A block is gone (broken by anyone): nobody can still be breaking it. */
  clearBreakingAtCell: (position: BlockCellPosition) => void;
  clearAll: () => void;
}

export interface BlockBreakingStore
  extends BlockBreakingStoreState,
    BlockBreakingStoreActions {}

/**
 * How far along a break is, 0..1, at the given time. Reaches 1 the moment the
 * duration is up (immediately for an instant break) and stays there until
 * the server's blockBroken removes the entry.
 */
export function blockBreakingProgress(
  entry: Pick<IBlockBreakingEntry, "started_at_ms" | "duration_ms">,
  now: number,
): number {
  if (entry.duration_ms <= 0) {
    return 1;
  }
  return Math.min(1, Math.max(0, (now - entry.started_at_ms) / entry.duration_ms));
}

/**
 * Which crack stage (0 = first hairline … BLOCK_CRACK_STAGE_COUNT - 1 = about
 * to crumble) a progress fraction shows. Stage 0 appears as soon as breaking
 * begins, so a held button always shows *something*; the last stage is
 * reached just before completion rather than at it.
 */
export function crackStageForProgress(progress: number): number {
  if (!Number.isFinite(progress)) {
    throw new RangeError("Expected 'progress' to be a finite number!");
  }
  const clamped: number = Math.min(1, Math.max(0, progress));
  return Math.min(
    BLOCK_CRACK_STAGE_COUNT - 1,
    Math.floor(clamped * BLOCK_CRACK_STAGE_COUNT),
  );
}

function sameCell(a: BlockCellPosition, b: BlockCellPosition): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

/**
 * Every block being broken right now, by the local player (started the
 * instant they press the button, paced by the shared break time) and by
 * others (from blockBreakingStarted / blockBreakingStopped events). The crack
 * overlay renders one set of cracks per entry, reading progress from the
 * frame loop; the entries themselves change only on start / stop, so React
 * re-renders stay rare.
 */
export const useBlockBreakingStore = create<BlockBreakingStore>()((set) => ({
  breaking: {},
  startBreaking: (uid, position, duration_ms, now = performance.now()) =>
    set((state): Partial<BlockBreakingStoreState> => ({
      breaking: {
        ...state.breaking,
        [uid]: { position: [...position], started_at_ms: now, duration_ms },
      },
    })),
  stopBreaking: (uid) =>
    set((state): Partial<BlockBreakingStoreState> => {
      if (!(uid in state.breaking)) {
        return state;
      }
      const breaking = { ...state.breaking };
      delete breaking[uid];
      return { breaking };
    }),
  clearBreakingAtCell: (position) =>
    set((state): Partial<BlockBreakingStoreState> => {
      let changed = false;
      const breaking = { ...state.breaking };
      for (const [uid, entry] of Object.entries(state.breaking)) {
        if (sameCell(entry.position, position)) {
          delete breaking[uid];
          changed = true;
        }
      }
      return changed ? { breaking } : state;
    }),
  clearAll: () => set({ breaking: {} }),
}));

/** The cell key of the block a player is breaking, if any (imperative lookup). */
export function getBreakingCellKey(uid: string): string | null {
  const entry = useBlockBreakingStore.getState().breaking[uid];
  return entry ? blockCellKey(...entry.position) : null;
}

export default useBlockBreakingStore;
