import { z } from "zod";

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
