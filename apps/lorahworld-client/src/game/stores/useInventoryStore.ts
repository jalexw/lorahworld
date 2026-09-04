import { create } from "zustand";
import {
  HOTBAR_SLOT_COUNT,
  INVENTORY_CAPACITY,
  createEmptyInventorySlots,
  isHotbarSlotIndex,
  type IInventoryItem,
} from "@lorahworld/common/Inventory";

export interface IInventoryStore {
  /**
   * The local player's inventory as the server last announced it: a
   * fixed-length list of {@link INVENTORY_CAPACITY} slots, the first
   * {@link HOTBAR_SLOT_COUNT} of which are the hotbar. Empty slots hold null.
   * The inventory is server-authoritative — every change (a pickup, a block
   * placed, a menu reorder) arrives as a fresh `inventoryUpdated` snapshot,
   * so there is no local mutation to reconcile.
   */
  slots: (IInventoryItem | null)[];
  /** Whether a snapshot has arrived since joining the current world. */
  synced: boolean;
  /** Which hotbar slot is currently equipped (0-based). */
  selectedSlotIndex: number;
  /** Equip a hotbar slot; out-of-range indices are ignored. */
  selectSlot: (index: number) => void;
  /** Replace every slot with the server's snapshot. */
  setSlots: (slots: readonly (IInventoryItem | null)[]) => void;
  /** Forget the inventory (leaving or swapping worlds). */
  clearInventory: () => void;
}

export const useInventoryStore = create<IInventoryStore>((set) => ({
  slots: createEmptyInventorySlots(),
  synced: false,
  selectedSlotIndex: 0,
  selectSlot: (index: number): void => {
    if (!isHotbarSlotIndex(index)) {
      return;
    }
    set({ selectedSlotIndex: index });
  },
  setSlots: (slots: readonly (IInventoryItem | null)[]): void => {
    if (slots.length !== INVENTORY_CAPACITY) {
      console.warn(
        `Ignoring inventory snapshot with ${slots.length} slots (expected ${INVENTORY_CAPACITY})`,
      );
      return;
    }
    set({ slots: [...slots], synced: true });
  },
  clearInventory: (): void => {
    set({ slots: createEmptyInventorySlots(), synced: false });
  },
}));

/** The item in the currently equipped hotbar slot (null when empty). */
export function useEquippedItem(): IInventoryItem | null {
  return useInventoryStore(
    (state) => state.slots[state.selectedSlotIndex] ?? null,
  );
}

export default useInventoryStore;
