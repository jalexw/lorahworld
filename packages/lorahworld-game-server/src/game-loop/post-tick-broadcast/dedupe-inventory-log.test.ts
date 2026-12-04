import { describe, expect, test } from "bun:test";
import type { TInventoryLogEntry } from "@lorahworld/common/Inventory";
import { dedupeInventoryLog } from "./dedupe-inventory-log";

const removed = (dropped_item_id: string): TInventoryLogEntry => ({
  kind: "droppedItemRemoved",
  dropped_item_id,
  position: [0, 0, 0],
  reason: "expired",
});

describe("dedupeInventoryLog", () => {
  test("keeps the first ask for each snapshot, in order", () => {
    const entries: TInventoryLogEntry[] = [
      { kind: "inventoryUpdated", uid: "a" },
      { kind: "equipmentUpdated", uid: "a" },
      { kind: "inventoryUpdated", uid: "a" },
      { kind: "heldItemUpdated", uid: "a" },
      { kind: "equipmentUpdated", uid: "a" },
      { kind: "heldItemUpdated", uid: "a" },
      { kind: "inventoryUpdated", uid: "b" },
    ];
    expect(dedupeInventoryLog(entries)).toEqual([
      { kind: "inventoryUpdated", uid: "a" },
      { kind: "equipmentUpdated", uid: "a" },
      { kind: "heldItemUpdated", uid: "a" },
      { kind: "inventoryUpdated", uid: "b" },
    ]);
  });

  test("tells the world and each joiner caught up apart", () => {
    const entries: TInventoryLogEntry[] = [
      { kind: "equipmentUpdated", uid: "a" },
      { kind: "equipmentUpdated", uid: "a", to_uid: "j" },
      { kind: "equipmentUpdated", uid: "a", to_uid: "j" },
      { kind: "heldItemUpdated", uid: "a", to_uid: "j" },
      { kind: "heldItemUpdated", uid: "a", to_uid: "k" },
      { kind: "heldItemUpdated", uid: "a", to_uid: "k" },
    ];
    expect(dedupeInventoryLog(entries)).toEqual([
      { kind: "equipmentUpdated", uid: "a" },
      { kind: "equipmentUpdated", uid: "a", to_uid: "j" },
      { kind: "heldItemUpdated", uid: "a", to_uid: "j" },
      { kind: "heldItemUpdated", uid: "a", to_uid: "k" },
    ]);
  });

  test("snapshots a dropped item once, but keeps every removal", () => {
    const entries: TInventoryLogEntry[] = [
      { kind: "droppedItemUpdated", dropped_item_id: "d1" },
      { kind: "droppedItemUpdated", dropped_item_id: "d1" },
      removed("d1"),
      removed("d2"),
      removed("d2"),
    ];
    expect(dedupeInventoryLog(entries)).toEqual([
      { kind: "droppedItemUpdated", dropped_item_id: "d1" },
      removed("d1"),
      removed("d2"),
      removed("d2"),
    ]);
  });
});
