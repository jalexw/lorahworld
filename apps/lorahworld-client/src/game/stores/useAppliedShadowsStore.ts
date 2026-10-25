// useAppliedShadowsStore.ts
//
// Whether the game canvas is drawing shadows right now — which can lag the
// player's setting (`useGraphicsSettingsStore`) for the moment it takes to
// compile the shaders for the new choice before switching (see
// `shaders/ShaderWarmupController.tsx`). The canvas's `shadows` prop
// follows this, so react-three-fiber never undoes the switch, and the sky
// light starts from it when it mounts. Not persisted: a fresh game starts
// from the setting.

import { create } from "zustand";
import useGraphicsSettingsStore from "./useGraphicsSettingsStore";

export interface IAppliedShadowsStore {
  applied: boolean;
  setApplied: (applied: boolean) => void;
}

const useAppliedShadowsStore = create<IAppliedShadowsStore>()((set) => ({
  applied: useGraphicsSettingsStore.getState().shadows,
  setApplied: (applied: boolean) => set({ applied }),
}));

export default useAppliedShadowsStore;
