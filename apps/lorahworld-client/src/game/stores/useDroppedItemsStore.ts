"use client";

import type { AnnounceDroppedItemUpdatedEvent } from "@lorahworld/common/SocketEvents";
import type { ServerDroppedItemState } from "@lorahworld/common/Inventory";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

/**
 * One item stack lying (or flying) in the world, as the server last
 * announced it. Drops in motion are re-announced every tick, so the frame
 * loop dead-reckons from position + velocity × elapsed time like it does
 * for mobs; a resting drop is announced once and then sits still.
 */
export interface DroppedItemsStoreItem extends ServerDroppedItemState {
  server_tick: number;
  server_timestamp: number;
}

export interface DroppedItemsStoreState {
  dropped_items: Record<string, DroppedItemsStoreItem>;
}

export interface DroppedItemsStoreActions {
  setDroppedItem: (event: AnnounceDroppedItemUpdatedEvent) => void;
  removeDroppedItem: (dropped_item_id: string) => void;
  clearDroppedItems: () => void;
}

export interface DroppedItemsStore
  extends DroppedItemsStoreState,
    DroppedItemsStoreActions {}

export const useDroppedItemsStore = create<DroppedItemsStore>()(
  subscribeWithSelector((set) => ({
    dropped_items: {},
    setDroppedItem: (event: AnnounceDroppedItemUpdatedEvent) =>
      set((state: DroppedItemsStoreState) => {
        const id: string = event.dropped_item.dropped_item_id;
        // Drop snapshots that arrive out of order
        const existing = state.dropped_items[id];
        if (existing && existing.server_tick > event.server_tick) {
          return state;
        }
        return {
          dropped_items: {
            ...state.dropped_items,
            [id]: {
              ...event.dropped_item,
              server_tick: event.server_tick,
              server_timestamp: event.server_timestamp,
            },
          },
        };
      }),
    removeDroppedItem: (dropped_item_id: string) =>
      set((state: DroppedItemsStoreState) => {
        if (!(dropped_item_id in state.dropped_items)) {
          return state;
        }
        const dropped_items = { ...state.dropped_items };
        delete dropped_items[dropped_item_id];
        return { dropped_items };
      }),
    clearDroppedItems: () => set({ dropped_items: {} }),
  })),
);

export default useDroppedItemsStore;
