import { create } from "zustand";
import {
  type CameraViewMode,
  defaultCameraSettings,
} from "@/lib/CameraSettings";

export interface ICameraViewModeStore {
  mode: CameraViewMode;
  setMode: (mode: CameraViewMode) => void;
  toggleMode: () => void;
}

const useCameraViewModeStore = create<ICameraViewModeStore>((set) => ({
  mode: defaultCameraSettings.mode,
  setMode: (mode: CameraViewMode) => set({ mode }),
  toggleMode: () =>
    set((state) => ({
      mode: state.mode === "first_person" ? "third_person" : "first_person",
    })),
}));

export default useCameraViewModeStore;
