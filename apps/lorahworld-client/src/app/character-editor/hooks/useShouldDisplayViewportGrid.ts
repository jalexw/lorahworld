import { create } from "zustand";

export interface ShouldDisplayViewportGridStore {
  showViewportGrid: boolean;
  setShowViewportGrid: (newShowViewportGridState: boolean) => void;
}

const useShouldDisplayViewportGrid = create<ShouldDisplayViewportGridStore>(
  (set) => ({
    showViewportGrid: false,
    setShowViewportGrid: (newShowViewportGridState: boolean) =>
      set({ showViewportGrid: newShowViewportGridState }),
  }),
);

export default useShouldDisplayViewportGrid;
