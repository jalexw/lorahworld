import { z } from "zod";
import { Degrees } from "@/lib/AngleMeasurements";

/**
 * How the camera frames the controlled character:
 * - `first_person`: the camera sits at the character's eyes and looks the way
 *   the character is facing.
 * - `third_person`: the camera hangs behind the character's back and off their
 *   shoulder, looking down the character's aim ray rather than at them, so the
 *   centre-screen crosshair marks what they are aiming at.
 */
export const cameraViewModeSchema = z.enum(["first_person", "third_person"]);

export type CameraViewMode = z.infer<typeof cameraViewModeSchema>;

export const CAMERA_VIEW_MODE_LABELS: Record<CameraViewMode, string> = {
  first_person: "First-person",
  third_person: "Third-person",
};

export const cameraSettingsSchema = z
  .object({
    mode: cameraViewModeSchema,
    /** Third-person only: how far behind the character the camera hangs. */
    distance: z.number().min(5).max(40),
    /**
     * Third-person only: how far below the horizon the view starts out
     * looking, in degrees. Only the starting tilt — mouse look takes the
     * camera anywhere within {@link CAMERA_PITCH_LIMITS} from there.
     */
    yAngle: z.number().min(0).max(90),
  })
  .required({
    mode: true,
    distance: true,
    yAngle: true,
  })
  .strict();

export type CameraSettings = z.infer<typeof cameraSettingsSchema>;

export const defaultCameraSettings: CameraSettings = {
  mode: "third_person",
  // Close enough behind the character to aim past their shoulder rather than
  // survey them from above — the third-person view is an aiming camera.
  distance: 7,
  yAngle: 10,
};

/** Radians of camera rotation per pixel of pointer-locked mouse movement. */
export const MOUSE_LOOK_SENSITIVITY = 0.0025;

/**
 * Initial look pitch per view mode, in radians (positive looks up). First
 * person starts level at the horizon; third person starts aiming slightly
 * below it, so the ground ahead of the character is in frame.
 */
export const INITIAL_CAMERA_PITCH: Record<CameraViewMode, number> = {
  first_person: 0,
  third_person: -new Degrees(defaultCameraSettings.yAngle).radians,
};

/**
 * Look-pitch limits per view mode, in radians (positive pitch looks up).
 * Third person aims as well as frames, so it has to be able to look up at
 * something on a cliff above the player, not only down at the character —
 * `calculateCameraPosition` keeps the camera itself out of the ground. Held on
 * that floor the view tips further up than the camera moves, so the character
 * slides down the frame as the player aims higher; the ceiling is where they
 * would slide out of it altogether.
 */
export const CAMERA_PITCH_LIMITS: Record<
  CameraViewMode,
  { minRadians: number; maxRadians: number }
> = {
  first_person: {
    minRadians: new Degrees(-85).radians,
    maxRadians: new Degrees(85).radians,
  },
  third_person: {
    minRadians: new Degrees(-80).radians,
    maxRadians: new Degrees(45).radians,
  },
};
