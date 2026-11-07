// useAutoPixelRatioStore.ts
//
// The pixel ratio the "Auto" resolution has picked for the game canvas
// (`game/resolution/AdaptiveResolutionDriver.tsx`) — null until it has
// picked one, when the canvas draws at the screen's full (capped) ratio.
// The canvas's `dpr` prop follows this (`game/resolution/useCanvasPixelRatio.ts`),
// so react-three-fiber applies the change and never undoes it on a later
// render. Not persisted: every game starts from the full ratio.

import { create } from "zustand";

export interface IAutoPixelRatioStore {
  ratio: number | null;
  setRatio: (ratio: number | null) => void;
}

const useAutoPixelRatioStore = create<IAutoPixelRatioStore>()((set) => ({
  ratio: null,
  setRatio: (ratio: number | null) => set({ ratio }),
}));

export default useAutoPixelRatioStore;
