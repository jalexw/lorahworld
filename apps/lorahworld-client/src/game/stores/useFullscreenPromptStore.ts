import { create } from "zustand";

export interface IFullscreenPromptStore {
  /** The player waved the "play fullscreen" offer (or the home screen hint) away until the next visit. */
  dismissed: boolean;
  dismiss: () => void;
}

/**
 * Whether the fullscreen offer (hud/touch/FullscreenPrompt.tsx) has been
 * dismissed. One store rather than component state so dismissing it on
 * the loading screen also dismisses it in the game, and vice versa; not
 * persisted, so a new visit offers again.
 */
const useFullscreenPromptStore = create<IFullscreenPromptStore>((set) => ({
  dismissed: false,
  dismiss: () => set({ dismissed: true }),
}));

export default useFullscreenPromptStore;
