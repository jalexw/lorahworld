import { create } from "zustand";

export interface IPointerLockStore {
  /** Whether the game canvas currently holds the pointer lock. */
  locked: boolean;
  setLocked: (locked: boolean) => void;
}

const usePointerLockStore = create<IPointerLockStore>((set) => ({
  locked: false,
  setLocked: (locked: boolean) => set({ locked }),
}));

export default usePointerLockStore;
