import { create } from "zustand";
import {
  CAMERA_PITCH_LIMITS,
  INITIAL_CAMERA_PITCH,
  MOUSE_LOOK_SENSITIVITY,
  type CameraViewMode,
} from "@/lib/CameraSettings";

/**
 * The heading before the player has moved the mouse: facing -z ("north"),
 * the same direction the fixed pre-mouse-look camera faced.
 */
const INITIAL_YAW: number = Math.PI;

/** Wrap an angle to (-PI, PI] so the yaw never grows without bound. */
function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export interface ICameraOrientationStore {
  /** Horizontal heading in radians; forward = (sin, 0, cos). Shared by both
   * view modes so swapping views keeps looking the same way. */
  yaw: number;
  /**
   * Vertical look angle in radians per view mode; positive looks up. Kept
   * per mode so each view remembers its own tilt: first person starts level
   * at the horizon, third person at its elevated over-the-character angle.
   */
  pitchByMode: Record<CameraViewMode, number>;
  /**
   * Turn the camera by a pointer-locked mouse movement (pixels). Moving the
   * mouse right turns right; moving it up looks up. Only the given view
   * mode's pitch is affected, clamped to that mode's limits. A finger
   * dragged across the canvas turns it the same way, at the touch
   * controls' own `sensitivity` (radians per pixel; the mouse's by default).
   */
  applyMouseLookDelta: (
    deltaXPixels: number,
    deltaYPixels: number,
    mode: CameraViewMode,
    sensitivity?: number,
  ) => void;
  reset: () => void;
}

const useCameraOrientationStore = create<ICameraOrientationStore>((set) => ({
  yaw: INITIAL_YAW,
  pitchByMode: { ...INITIAL_CAMERA_PITCH },
  applyMouseLookDelta: (
    deltaXPixels: number,
    deltaYPixels: number,
    mode: CameraViewMode,
    sensitivity: number = MOUSE_LOOK_SENSITIVITY,
  ) =>
    set((state) => {
      const limits = CAMERA_PITCH_LIMITS[mode];
      return {
        yaw: wrapAngle(state.yaw - deltaXPixels * sensitivity),
        pitchByMode: {
          ...state.pitchByMode,
          [mode]: Math.min(
            limits.maxRadians,
            Math.max(
              limits.minRadians,
              state.pitchByMode[mode] - deltaYPixels * sensitivity,
            ),
          ),
        },
      };
    }),
  reset: () =>
    set({ yaw: INITIAL_YAW, pitchByMode: { ...INITIAL_CAMERA_PITCH } }),
}));

export default useCameraOrientationStore;
