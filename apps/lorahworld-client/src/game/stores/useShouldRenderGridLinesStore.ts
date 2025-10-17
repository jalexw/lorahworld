import { create } from "zustand";

export interface IShoulderRenderGridOpenStore {
  grid: boolean;
  setGridVisible: (visible: boolean) => void;
  showGrid: () => void;
  hideGrid: () => void;
}

const useShouldRenderGridLinesStore = create<IShoulderRenderGridOpenStore>(
  (set) => ({
    grid: false,
    setGridVisible: (visible: boolean) => set({ grid: visible }),
    showGrid: () => set({ grid: true }),
    hideGrid: () => set({ grid: false }),
  }),
);

export default useShouldRenderGridLinesStore;
