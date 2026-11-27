import { create } from "zustand";

/**
 * Whether the emote menu (the G key, the touch menu's Emotes button) is
 * open. A menu dialog like the inventory (see menu-dialogs.ts): it frees
 * the mouse and pauses the controls while open.
 */
export interface IEmoteMenuStore {
  open: boolean;
  lastStateModification: number;
  setOpen: (open: boolean) => void;
  toggleEmotes: () => void;
}

const useEmoteMenuStore = create<IEmoteMenuStore>((set) => ({
  open: false,
  lastStateModification: Date.now(),
  setOpen: (open: boolean) => set({ open, lastStateModification: Date.now() }),
  toggleEmotes: () =>
    set((state) => ({ open: !state.open, lastStateModification: Date.now() })),
}));

export default useEmoteMenuStore;
