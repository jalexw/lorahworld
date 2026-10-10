import { z } from "zod";
import { Degrees } from "@/lib/AngleMeasurements";

/**
 * How the camera frames the controlled character:
 * - `first_person`: the camera sits at the character's eyes and looks the way
 *   the character is facing.
 * - `third_person`: the camera hangs behind the character — directly behind
 *   them by default, or out over either shoulder — looking down the
 *   character's aim ray rather than at them, so the centre-screen crosshair
 *   marks what they are aiming at. How far back, from what height, and how
 *   far to either side are the player's own settings (the game menu's
 *   Camera section).
 */
export const cameraViewModeSchema = z.enum(["first_person", "third_person"]);

export type CameraViewMode = z.infer<typeof cameraViewModeSchema>;

export const CAMERA_VIEW_MODE_LABELS: Record<CameraViewMode, string> = {
  first_person: "First-person",
  third_person: "Third-person",
};

/**
 * Player-tunable range for how far behind the character the third-person
 * camera hangs. The settings schema and the game menu's slider both read
 * this, so widening the range changes both at once.
 */
export const THIRD_PERSON_DISTANCE_RANGE = {
  min: 5,
  max: 40,
  step: 0.5,
} as const;

/**
 * Player-tunable range for the third-person camera's height above the
 * character's feet (where the camera rides while the player looks level —
 * mouse look still swings it up and down from there). The floor keeps the
 * camera above the character's knees; the ceiling is a bird's-eye survey
 * height well above their head.
 */
export const THIRD_PERSON_HEIGHT_RANGE = {
  min: 1,
  max: 8,
  step: 0.1,
} as const;

/**
 * Player-tunable range for how far the third-person camera boom is shifted
 * sideways off the aim line (perpendicular to the yaw, in world units) —
 * the over-the-shoulder framing. Positive shifts the camera to the *right*
 * of the character, negative to the *left*, and zero (the default) is the
 * classic dead-centre follow-cam directly behind them. Either extreme leans
 * far enough out for a wide peek without the aim convergence going
 * noticeably parallax-y at close range.
 */
export const THIRD_PERSON_SHOULDER_OFFSET_RANGE = {
  min: -3,
  max: 3,
  step: 0.05,
} as const;

export const cameraSettingsSchema = z
  .object({
    mode: cameraViewModeSchema,
    /** Third-person only: how far behind the character the camera hangs. */
    distance: z
      .number()
      .min(THIRD_PERSON_DISTANCE_RANGE.min)
      .max(THIRD_PERSON_DISTANCE_RANGE.max),
    /**
     * Third-person only: height above the character's feet that the camera
     * boom pivots at — the height the camera rides at while the player looks
     * level. Looking up or down still swings the camera below or above it.
     */
    height: z
      .number()
      .min(THIRD_PERSON_HEIGHT_RANGE.min)
      .max(THIRD_PERSON_HEIGHT_RANGE.max),
    /**
     * Third-person only: how far the camera boom sits to the side of the
     * aim line — the over-the-shoulder offset. Positive is over the right
     * shoulder (character left of the crosshair), negative over the left
     * (character right of it), zero directly behind. The look target stays
     * on the character's aim ray, so this reframes the shot without
     * changing what the player hits.
     */
    shoulderOffset: z
      .number()
      .min(THIRD_PERSON_SHOULDER_OFFSET_RANGE.min)
      .max(THIRD_PERSON_SHOULDER_OFFSET_RANGE.max),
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
    height: true,
    shoulderOffset: true,
    yAngle: true,
  })
  .strict();

export type CameraSettings = z.infer<typeof cameraSettingsSchema>;

export const defaultCameraSettings: CameraSettings = {
  mode: "third_person",
  // Far enough back to see the character whole and the ground ahead of
  // them, while still aiming past them rather than surveying them from
  // above — the third-person view is an aiming camera.
  distance: 9,
  // The boom rides well above the aim ray's origin (the height a cast
  // leaves the caster), so the default view looks down over the character
  // toward the crosshair and they sit low in the frame instead of
  // dead-centre. Dial it down to the cast height to ride the flight line
  // itself.
  height: 5,
  // Directly behind the character: the classic follow-cam. Players who want
  // an over-the-shoulder view pick a side with the slider.
  shoulderOffset: 0,
  yAngle: 10,
};

/** Radians of camera rotation per pixel of pointer-locked mouse movement. */
export const MOUSE_LOOK_SENSITIVITY = 0.0025;

/**
 * Radians of camera rotation per CSS pixel of a finger dragged across the
 * canvas (the touch controls' look). A thumb has far less travel than a
 * mouse — a swipe across a phone held sideways is a few hundred pixels —
 * so it turns twice as far per pixel: about a half turn per swipe.
 */
export const TOUCH_LOOK_SENSITIVITY = 0.005;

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
