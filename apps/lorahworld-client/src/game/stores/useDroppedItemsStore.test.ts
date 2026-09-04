import { beforeEach, describe, expect, test } from "bun:test";
import type { AnnounceDroppedItemUpdatedEvent } from "@lorahworld/common/SocketEvents";
import { createInventoryItem } from "@lorahworld/common/Inventory";
import useDroppedItemsStore from "./useDroppedItemsStore";

const initialState = useDroppedItemsStore.getState();

beforeEach(() => {
  useDroppedItemsStore.setState(initialState, true);
});

function droppedEvent(
  dropped_item_id: string,
  server_tick: number,
  position: [number, number, number] = [0, 0, 0],
): AnnounceDroppedItemUpdatedEvent {
  return {
    type: "droppedItemUpdated",
    world: "lorahworld",
    dropped_item: {
      dropped_item_id,
      item: createInventoryItem("dirt_block", 0, 2),
      position,
      velocity: [0, 0, 0],
      resting: true,
      dropped_at_tick: 0,
      pickup_ready_tick: 0,
      expires_at_tick: 1000,
    },
    server_tick,
    server_timestamp: 1_000 + server_tick,
  };
}

describe("useDroppedItemsStore", () => {
  test("upserts snapshots keyed by dropped item id", () => {
    const id = crypto.randomUUID();
    useDroppedItemsStore.getState().setDroppedItem(droppedEvent(id, 1));
    useDroppedItemsStore.getState().setDroppedItem(droppedEvent(id, 2, [1, 2, 3]));
    const stored = useDroppedItemsStore.getState().dropped_items[id];
    expect(stored?.position).toEqual([1, 2, 3]);
    expect(stored?.server_tick).toBe(2);
    expect(stored?.item.item_type_id).toBe("dirt_block");
  });

  test("ignores snapshots older than the one it holds", () => {
    const id = crypto.randomUUID();
    useDroppedItemsStore.getState().setDroppedItem(droppedEvent(id, 5, [5, 0, 5]));
    useDroppedItemsStore.getState().setDroppedItem(droppedEvent(id, 3, [3, 0, 3]));
    expect(useDroppedItemsStore.getState().dropped_items[id]?.position).toEqual([
      5, 0, 5,
    ]);
  });

  test("removes and clears", () => {
    const a = crypto.randomUUID();
    const b = crypto.randomUUID();
    useDroppedItemsStore.getState().setDroppedItem(droppedEvent(a, 1));
    useDroppedItemsStore.getState().setDroppedItem(droppedEvent(b, 1));
    useDroppedItemsStore.getState().removeDroppedItem(a);
    expect(Object.keys(useDroppedItemsStore.getState().dropped_items)).toEqual([b]);
    useDroppedItemsStore.getState().removeDroppedItem("missing");
    useDroppedItemsStore.getState().clearDroppedItems();
    expect(useDroppedItemsStore.getState().dropped_items).toEqual({});
  });
});
