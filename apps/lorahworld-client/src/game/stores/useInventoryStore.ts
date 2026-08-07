import { create } from "zustand";
import {
  INVENTORY_CAPACITY,
  createInventoryItem,
  type IInventoryItem,
} from "@lorahworld/common/Inventory";

export interface IInventoryStore {
  /**
   * The local player's inventory: a fixed-length list of
   * {@link INVENTORY_CAPACITY} hotbar slots. Empty slots hold null.
   */
  slots: (IInventoryItem | null)[];
  /** Which hotbar slot is currently equipped (0-based). */
  selectedSlotIndex: number;
  /** Equip a hotbar slot; out-of-range indices are ignored. */
  selectSlot: (index: number) => void;
  /** Place an item into (or clear) a slot; out-of-range indices are ignored. */
  setSlotItem: (index: number, item: IInventoryItem | null) => void;
}

function isValidSlotIndex(index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < INVENTORY_CAPACITY;
}

function createInitialSlots(): (IInventoryItem | null)[] {
  const slots: (IInventoryItem | null)[] = new Array(INVENTORY_CAPACITY).fill(
    null,
  );
  // Until item pickups exist, every player starts with a trusty tree stick
  // (melee) and a fire staff (casts fireballs).
  slots[0] = createInventoryItem("tree_stick");
  slots[1] = createInventoryItem("fire_staff");
  return slots;
}

export const useInventoryStore = create<IInventoryStore>((set) => ({
  slots: createInitialSlots(),
  selectedSlotIndex: 0,
  selectSlot: (index: number): void => {
    if (!isValidSlotIndex(index)) {
      return;
    }
    set({ selectedSlotIndex: index });
  },
  setSlotItem: (index: number, item: IInventoryItem | null): void => {
    set((state) => {
      if (!isValidSlotIndex(index)) {
        return state;
      }
      const slots = [...state.slots];
      slots[index] = item;
      return { slots };
    });
  },
}));

/** The item in the currently equipped hotbar slot (null when empty). */
export function useEquippedItem(): IInventoryItem | null {
  return useInventoryStore(
    (state) => state.slots[state.selectedSlotIndex] ?? null,
  );
}

export default useInventoryStore;
