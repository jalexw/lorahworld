import {
  getCharacterCrouchEyeDrop,
  getCharacterEyeHeight,
  getCharacterHeightScale,
  getSpellCastHeight,
  type TMeasuredAppearance,
} from "@lorahworld/common/player";
import { CAMERA_PITCH_LIMITS, CameraSettings } from "@/lib/CameraSettings";
import Position from "@/lib/Position";

/**
 * The body-anchored heights the camera is placed from, all derived from the
 * character's rig (their appearance's rig style and body type) at their
 * height — see `character-metrics.ts` in the common package. Nothing here
 * is a hand-typed constant, so a retuned rig or another build moves the camera with
 * it.
 */
export interface ICharacterCameraMetrics {
  /**
   * Eye level of the first-person camera above the character's feet: the
   * rig's eye sockets, so the view originates where the character's eyes
   * are drawn.
   */
  eyeHeight: number;
  /**
   * How far in front of the head centre the first-person camera sits, so
   * the view originates at the character's face rather than inside their
   * skull. Scales with the character's height like the eye level does.
   */
  forwardOffset: number;
  /**
   * How far the first-person camera drops while the player is crouching:
   * what the crouch pose (bent legs, leaning torso) takes off the eyes'
   * height, so the view sinks with the head instead of floating at
   * standing height.
   */
  crouchEyeDrop: number;
  /**
   * Height above the character's feet that the third-person camera aims
   * from — the origin of the ray the crosshair marks.
   *
   * This is deliberately the character's *spell cast height*: a cast leaves
   * the body at exactly that height and flies along the same yaw/pitch, so
   * anchoring the aim ray there makes it *the projectile's flight line*.
   * The crosshair therefore sits on the path a fireball actually takes
   * rather than near it, for short and tall characters alike.
   */
  aimHeight: number;
  /**
   * How far above the eyes the third-person camera's boom pivots when a
   * wall draws the camera in (see `CameraClearance.ts`): a little over the
   * top of the head, scaling with the character's height.
   */
  boomPivotRise: number;
}

/**
 * How far in front of the head centre the first-person camera sits, for
 * the classic rig at height 1 (see `ICharacterCameraMetrics.forwardOffset`).
 */
const FIRST_PERSON_FORWARD_OFFSET = 0.5;

/**
 * How far above the eyes the third-person boom pivots, for the classic rig
 * at height 1 (see `ICharacterCameraMetrics.boomPivotRise`).
 */
export const THIRD_PERSON_BOOM_PIVOT_RISE = 0.5;

/** The camera metrics of a character, from their appearance. */
export function getCharacterCameraMetrics(
  appearance: TMeasuredAppearance,
): ICharacterCameraMetrics {
  return {
    eyeHeight: getCharacterEyeHeight(appearance),
    forwardOffset: FIRST_PERSON_FORWARD_OFFSET * getCharacterHeightScale(appearance),
    crouchEyeDrop: getCharacterCrouchEyeDrop(appearance),
    aimHeight: getSpellCastHeight(appearance),
    boomPivotRise: THIRD_PERSON_BOOM_PIVOT_RISE * getCharacterHeightScale(appearance),
  };
}

/** The classic rig's metrics: what a caller without an appearance gets. */
const DEFAULT_CAMERA_METRICS: ICharacterCameraMetrics = getCharacterCameraMetrics(null);

/**
 * How far along the aim ray the third-person camera converges — i.e. what
 * depth the crosshair reads at. Because the camera sits off the aim ray (the
 * shoulder offset moves it to either side of the ray, the height setting
 * above its origin) it cannot be dead-on at every range at once; converging here
 * keeps the crosshair honest at typical engagement distance (a fireball
 * flies 25 units a second), and the parallax is small at any other range.
 */
export const THIRD_PERSON_AIM_CONVERGENCE_DISTANCE = 30;

/**
 * Floor for the third-person camera, above the character's feet. Aiming up
 * swings the camera down behind the character, which would otherwise bury it
 * in the ground; instead the camera stops descending here and only the view
 * keeps tilting up. It stays a full {@link CameraSettings.distance} back while
 * it does — dropping *and* closing in would leave the character's head looming
 * over the shot. The look target comes from the aim ray rather than from the
 * camera, so the crosshair keeps marking what the player aims at either way.
 */
export const THIRD_PERSON_MIN_CAMERA_HEIGHT = 0.5;

/**
 * Where the mouse-look camera points. Yaw is the horizontal heading in
 * radians where 0 faces +z and the forward vector is (sin, 0, cos) — the
 * same convention useCharacterRotationController uses for the character
 * model. Pitch is the vertical look angle in radians, positive looking up.
 */
export interface CameraOrientation {
  yaw: number;
  pitch: number;
}

export interface CameraPlacement {
  position: Position;
  lookTarget: Position;
}

/**
 * Place the camera for the controlled character.
 *
 * In first person the camera sits at the character's eyes looking along the
 * orientation (dropping to their crouched eye level while they crouch).
 *
 * Third person is a follow-behind aiming camera: the camera hangs behind
 * the character — how far back, from what height, and how far out to either
 * side (the signed shoulder offset: positive over the right shoulder,
 * negative over the left, zero directly behind) are all the player's own
 * camera settings — and it looks *down the aim ray* rather than at the
 * character. The ray starts at the character's chest
 * ({@link THIRD_PERSON_AIM_HEIGHT}) and runs along the look direction, so the
 * centre of the screen — where the HUD draws the crosshair — marks what the
 * player is aiming at, well ahead of them, instead of landing on their own
 * back: the boom rides above the aim ray, so the character stands below the
 * crosshair, and a shoulder offset additionally moves them to one side of it.
 *
 * Pitch is clamped to the active mode's limits, and the third-person camera is
 * additionally held above the character's feet so aiming upward cannot drive
 * it into the ground.
 *
 * @param crouchFraction - how far into the crouch the player is, from 0
 *   (standing) to 1 (fully crouched). The caller eases this so the view sinks
 *   with the crouch animation instead of snapping down.
 * @param metrics - the character's body-anchored camera heights (see
 *   getCharacterCameraMetrics): the first-person eye level and crouch drop,
 *   the third-person aim ray's origin. The third-person camera's own
 *   distance/height/shoulder offset stay the player's absolute settings,
 *   and the ground-clearance floor stays about the ground.
 */
function calculateCameraPosition(
  playerPosition: Position,
  orientation: CameraOrientation,
  settings: CameraSettings,
  crouchFraction: number = 0,
  metrics: ICharacterCameraMetrics = DEFAULT_CAMERA_METRICS,
): CameraPlacement {
  const { x, y, z } = playerPosition;
  const { yaw } = orientation;

  const pitchLimits = CAMERA_PITCH_LIMITS[settings.mode];
  const pitch: number = Math.min(
    pitchLimits.maxRadians,
    Math.max(pitchLimits.minRadians, orientation.pitch),
  );

  // Unit look direction for the yaw/pitch orientation
  const lookX: number = Math.sin(yaw) * Math.cos(pitch);
  const lookY: number = Math.sin(pitch);
  const lookZ: number = Math.cos(yaw) * Math.cos(pitch);

  if (settings.mode === "first_person") {
    const crouched: number = Math.min(1, Math.max(0, crouchFraction));
    const eyeHeight: number =
      metrics.eyeHeight - metrics.crouchEyeDrop * crouched;
    const forwardOffset: number = metrics.forwardOffset;
    const position = new Position(
      x + Math.sin(yaw) * forwardOffset,
      y + eyeHeight,
      z + Math.cos(yaw) * forwardOffset,
    );
    const lookTarget = new Position(
      position.x + lookX,
      position.y + lookY,
      position.z + lookZ,
    );
    return { position, lookTarget };
  }

  const { distance, height } = settings;

  // The aim ray: where attacks leave the character, running along the look
  // direction. The crosshair marks the point on it at the convergence depth.
  const aimOriginY: number = y + metrics.aimHeight;
  const lookTarget = new Position(
    x + lookX * THIRD_PERSON_AIM_CONVERGENCE_DISTANCE,
    aimOriginY + lookY * THIRD_PERSON_AIM_CONVERGENCE_DISTANCE,
    z + lookZ * THIRD_PERSON_AIM_CONVERGENCE_DISTANCE,
  );

  // Over-the-shoulder framing: the whole camera boom (pivot and camera
  // alike) sits shifted sideways off the aim line, perpendicular to the yaw,
  // so the sight line to the look target passes beside the character rather
  // than through their back. Which side and how far out is the player's own
  // signed setting — positive to their right, negative to their left — and
  // zero is the classic dead-centre follow-cam.
  const shoulderX: number = -Math.cos(yaw) * settings.shoulderOffset;
  const shoulderZ: number = Math.sin(yaw) * settings.shoulderOffset;

  // The camera hangs an arm's length back from its pivot — the point at the
  // configured height above the character's feet, shifted by the shoulder
  // offset — tilting with the look pitch, but only until that would put it
  // underground. Past that the arm stops tilting and the camera rides the
  // floor at a fixed elevation while the view keeps rising.
  const pivotY: number = y + height;
  const floorElevation: number = Math.asin(
    Math.min(
      1,
      Math.max(-1, (height - THIRD_PERSON_MIN_CAMERA_HEIGHT) / distance),
    ),
  );
  const armPitch: number = Math.min(pitch, floorElevation);
  const armX: number = Math.sin(yaw) * Math.cos(armPitch);
  const armY: number = Math.sin(armPitch);
  const armZ: number = Math.cos(yaw) * Math.cos(armPitch);

  const position = new Position(
    x + shoulderX - armX * distance,
    pivotY - armY * distance,
    z + shoulderZ - armZ * distance,
  );

  return { position, lookTarget };
}

export default calculateCameraPosition;
