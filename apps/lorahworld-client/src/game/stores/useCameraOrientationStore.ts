import { create } from "zustand";
import {
  CAMERA_PITCH_LIMITS,
  MOUSE_LOOK_SENSITIVITY,
  defaultCameraSettings,
  type CameraViewMode,
} from "@/lib/CameraSettings";
import { Degrees } from "@/lib/AngleMeasurements";

/**
 * Where the mouse-look camera points before the player has moved the mouse:
 * facing -z ("north"), pitched down at the default third-person elevation —
 * the same view the fixed camera used to give.
 */
const INITIAL_YAW: number = Math.PI;
const INITIAL_PITCH: number = -new Degrees(defaultCameraSettings.yAngle)
  .radians;

/** Wrap an angle to (-PI, PI] so the yaw never grows without bound. */
function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export interface ICameraOrientationStore {
  /** Horizontal heading in radians; forward = (sin, 0, cos). */
  yaw: number;
  /** Vertical look angle in radians; positive looks up. */
  pitch: number;
  /**
   * Turn the camera by a pointer-locked mouse movement (pixels). Moving the
   * mouse right turns right; moving it up looks up. Pitch is clamped to the
   * given view mode's limits.
   */
  applyMouseLookDelta: (
    deltaXPixels: number,
    deltaYPixels: number,
    mode: CameraViewMode,
  ) => void;
  reset: () => void;
}

const useCameraOrientationStore = create<ICameraOrientationStore>((set) => ({
  yaw: INITIAL_YAW,
  pitch: INITIAL_PITCH,
  applyMouseLookDelta: (
    deltaXPixels: number,
    deltaYPixels: number,
    mode: CameraViewMode,
  ) =>
    set((state) => {
      const limits = CAMERA_PITCH_LIMITS[mode];
      return {
        yaw: wrapAngle(state.yaw - deltaXPixels * MOUSE_LOOK_SENSITIVITY),
        pitch: Math.min(
          limits.maxRadians,
          Math.max(
            limits.minRadians,
            state.pitch - deltaYPixels * MOUSE_LOOK_SENSITIVITY,
          ),
        ),
      };
    }),
  reset: () => set({ yaw: INITIAL_YAW, pitch: INITIAL_PITCH }),
}));

export default useCameraOrientationStore;
