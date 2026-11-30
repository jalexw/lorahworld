"use client";

import { create } from "zustand";
import type { AnnounceFishingLineUpdatedEvent } from "@lorahworld/common/SocketEvents";
import {
  applyFishingLineUpdate,
  type IFishingLineView,
  type TFishingLineViews,
} from "./fishing-line-views";

/**
 * Every fishing line out in the controlled player's world, by angler uid
 * (the local player's own included), kept from `fishingLineUpdated`: the
 * float and line renderer draws them, the rod hides its stowed float while
 * its holder's line is out, and the controls know whether a right click
 * casts or reels in. World-scoped: cleared with the rest of the world's
 * state, and an angler's line goes when they leave.
 */
export interface IFishingLinesStore {
  lines: TFishingLineViews;
  applyUpdate: (
    event: Pick<AnnounceFishingLineUpdatedEvent, "uid" | "line" | "reason">,
    tickrate: number,
    now_ms?: number,
  ) => void;
  removeLine: (uid: string) => void;
  clearLines: () => void;
}

const useFishingLinesStore = create<IFishingLinesStore>((set) => ({
  lines: {},
  applyUpdate: (event, tickrate, now_ms = performance.now()) =>
    set((state) => {
      const lines = applyFishingLineUpdate(state.lines, event, now_ms, tickrate);
      return lines === state.lines ? state : { lines };
    }),
  removeLine: (uid: string) =>
    set((state) => {
      if (!state.lines[uid]) {
        return state;
      }
      const lines = { ...state.lines };
      delete lines[uid];
      return { lines };
    }),
  clearLines: () => set({ lines: {} }),
}));

/** The line a player has out, if any (read from the frame loop). */
export function getFishingLineView(uid: string): IFishingLineView | null {
  return useFishingLinesStore.getState().lines[uid] ?? null;
}

export default useFishingLinesStore;
