import { create } from "zustand";

export interface ITouchControlsStore {
  /**
   * Whether the touch controls are in effect: the virtual joystick and the
   * action buttons are on screen, dragging the canvas looks around, and the
   * game's aim is engaged without a pointer lock (see
   * `game/controls/aim-engaged.ts`). Resolved from the player's preference
   * and the device by `useSyncTouchControlsEnabled`.
   */
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

const useTouchControlsStore = create<ITouchControlsStore>((set) => ({
  enabled: false,
  setEnabled: (enabled: boolean) => set({ enabled }),
}));

export default useTouchControlsStore;
