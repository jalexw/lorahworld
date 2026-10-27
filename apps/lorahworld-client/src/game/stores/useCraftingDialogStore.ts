import { create } from "zustand";
import type { CraftingStationId } from "@lorahworld/common/Crafting";

/**
 * Whether the crafting dialog (the B key, the touch menu's Crafting
 * button, a right click on a crafting station) is open. Mirrors the
 * inventory store's shape — `open` and `lastStateModification` — so it
 * counts as one of the menu dialogs (see `menu-dialogs.ts`).
 * `requested_station` is the station a right click opened it at; the
 * dialog takes it on opening to land on that station's recipes.
 */
export interface ICraftingDialogStore {
  open: boolean;
  lastStateModification: number;
  requested_station: CraftingStationId | null;
  setOpen: (open: boolean) => void;
  toggleCrafting: () => void;
  openAtStation: (station: CraftingStationId) => void;
}

const useCraftingDialogStore = create<ICraftingDialogStore>((set) => ({
  open: false,
  lastStateModification: Date.now(),
  requested_station: null,
  setOpen: (open: boolean) =>
    set({ open, lastStateModification: Date.now(), ...(open ? {} : { requested_station: null }) }),
  toggleCrafting: () =>
    set((state) => ({
      open: !state.open,
      lastStateModification: Date.now(),
      requested_station: null,
    })),
  openAtStation: (station: CraftingStationId) =>
    set({ open: true, requested_station: station, lastStateModification: Date.now() }),
}));

export default useCraftingDialogStore;
