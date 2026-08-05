import { z } from "zod";
import { Degrees } from "@/lib/AngleMeasurements";

/**
 * How the camera frames the controlled character:
 * - `first_person`: the camera sits at the character's eyes and looks the way
 *   the character is facing.
 * - `third_person`: the camera hangs behind the character's back and follows
 *   them as they turn.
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
    /** Third-person only: elevation angle above the horizon, in degrees. */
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
  distance: 17,
  yAngle: 28,
};

/** Radians of camera rotation per pixel of pointer-locked mouse movement. */
export const MOUSE_LOOK_SENSITIVITY = 0.0025;

/**
 * Initial look pitch per view mode, in radians (positive looks up). First
 * person starts level at the horizon; third person starts looking down at
 * the character from the classic elevated camera angle.
 */
export const INITIAL_CAMERA_PITCH: Record<CameraViewMode, number> = {
  first_person: 0,
  third_person: -new Degrees(defaultCameraSettings.yAngle).radians,
};

/**
 * Look-pitch limits per view mode, in radians (positive pitch looks up).
 * Third person keeps the pitch negative — looking down at the character —
 * so the orbiting camera always stays above them (and out of the ground).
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
    minRadians: new Degrees(-85).radians,
    maxRadians: new Degrees(-5).radians,
  },
};
