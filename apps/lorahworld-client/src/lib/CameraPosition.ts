import { SPELL_CAST_HEIGHT } from "@lorahworld/common/Combat";
import { CAMERA_PITCH_LIMITS, CameraSettings } from "@/lib/CameraSettings";
import Position from "@/lib/Position";

/**
 * Eye level of the first-person camera above the character's feet, for the
 * classic rig (appearance height scale 1). The rig's head joint sits at y=2.2
 * with the eyes just above it (see PlayerModelShape), so this puts the camera
 * where the character's eyes are. The character model renders uniformly
 * scaled by the appearance's height scale, so the actual eye level is this
 * times that scale — `calculateCameraPosition` applies it.
 */
export const FIRST_PERSON_EYE_HEIGHT = 2.3;

/**
 * How far in front of the head center the first-person camera sits, so the
 * view originates at the character's face rather than inside their skull.
 * Scales with the character's height like the eye level does — a scaled head
 * puts the face proportionally further out.
 */
export const FIRST_PERSON_FORWARD_OFFSET = 0.5;

/**
 * How far the first-person camera drops while the player is crouching, at
 * height scale 1. The crouch animation folds the legs to lower the hips by
 * ~0.24 and leans the torso forward, which takes the character's eyes down by
 * about this much — so the view drops with the head instead of floating at
 * standing height. The animation plays inside the scaled rig, so the actual
 * drop scales with the character's height too.
 */
export const FIRST_PERSON_CROUCH_EYE_DROP = 0.32;

/**
 * Height above the character's feet that the third-person camera aims from —
 * the origin of the ray the crosshair marks — at height scale 1.
 *
 * This is deliberately {@link SPELL_CAST_HEIGHT}: a cast leaves the caster's
 * body at exactly that height and flies along the same yaw/pitch, so anchoring
 * the aim ray there makes it *the projectile's flight line*. The crosshair
 * therefore sits on the path a fireball actually takes rather than near it.
 * Both scale identically with the character's appearance height (the server
 * derives its cast height the same way — see getSpellCastHeight), keeping the
 * crosshair on the flight line for short and tall characters alike.
 */
export const THIRD_PERSON_AIM_HEIGHT = SPELL_CAST_HEIGHT;

/**
 * How far along the aim ray the third-person camera converges — i.e. what
 * depth the crosshair reads at. Because the camera sits off the aim ray (the
 * shoulder offset moves it to the right of the ray, the height setting above
 * its origin) it cannot be dead-on at every range at once; converging here
 * keeps the crosshair honest at typical engagement distance (a fireball
 * flies 25 units a second), and the parallax is small at any other range.
 */
export const THIRD_PERSON_AIM_CONVERGENCE_DISTANCE = 30;

/**
 * How far the third-person camera boom is shifted to the *right* of the aim
 * line (perpendicular to the yaw, in world units) — the Fortnite-style
 * over-the-shoulder framing. The camera looks from beside the character's
 * right shoulder back in toward the crosshair's convergence point, so the
 * character stands left of screen centre and the sight line to the crosshair
 * passes their shoulder instead of running through their back — without the
 * offset the camera, character and aim ray share one vertical plane and the
 * crosshair lands on the character's own torso.
 *
 * Sized so the sight line clears the widest build's deltoid at the tallest
 * appearance height scale with margin, across the whole player-tunable
 * distance range. Deliberately absolute (like the distance/height settings)
 * rather than scaled by the character: it is camera framing, not a body
 * measurement.
 */
export const THIRD_PERSON_SHOULDER_OFFSET = 1.5;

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
 * Third person is an over-the-shoulder aiming camera: the camera hangs
 * behind the character — how far back and from what height are the player's
 * own camera settings — shifted {@link THIRD_PERSON_SHOULDER_OFFSET} to the
 * right of them, and it looks *down the aim ray* rather than at the
 * character. The ray starts at the character's chest
 * ({@link THIRD_PERSON_AIM_HEIGHT}) and runs along the look direction, so the
 * centre of the screen — where the HUD draws the crosshair — marks what the
 * player is aiming at, well ahead of them, instead of landing on their own
 * back: the shoulder offset keeps the character out of the sight line, to
 * the left of the crosshair.
 *
 * Pitch is clamped to the active mode's limits, and the third-person camera is
 * additionally held above the character's feet so aiming upward cannot drive
 * it into the ground.
 *
 * @param crouchFraction - how far into the crouch the player is, from 0
 *   (standing) to 1 (fully crouched). The caller eases this so the view sinks
 *   with the crouch animation instead of snapping down.
 * @param heightScale - the character's appearance height scale (see
 *   getCharacterHeightScale). Body-anchored heights — the first-person eye
 *   level and crouch drop, the third-person aim ray's origin — scale with it;
 *   the third-person camera's own distance/height stay the player's absolute
 *   settings, and the ground-clearance floor stays about the ground.
 */
function calculateCameraPosition(
  playerPosition: Position,
  orientation: CameraOrientation,
  settings: CameraSettings,
  crouchFraction: number = 0,
  heightScale: number = 1,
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
      (FIRST_PERSON_EYE_HEIGHT - FIRST_PERSON_CROUCH_EYE_DROP * crouched) *
      heightScale;
    const forwardOffset: number = FIRST_PERSON_FORWARD_OFFSET * heightScale;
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
  const aimOriginY: number = y + THIRD_PERSON_AIM_HEIGHT * heightScale;
  const lookTarget = new Position(
    x + lookX * THIRD_PERSON_AIM_CONVERGENCE_DISTANCE,
    aimOriginY + lookY * THIRD_PERSON_AIM_CONVERGENCE_DISTANCE,
    z + lookZ * THIRD_PERSON_AIM_CONVERGENCE_DISTANCE,
  );

  // Over-the-shoulder framing: the whole camera boom (pivot and camera
  // alike) sits shifted to the right of the aim line, perpendicular to the
  // yaw, so the sight line to the look target passes the character's right
  // shoulder rather than through their back.
  const shoulderX: number = -Math.cos(yaw) * THIRD_PERSON_SHOULDER_OFFSET;
  const shoulderZ: number = Math.sin(yaw) * THIRD_PERSON_SHOULDER_OFFSET;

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
