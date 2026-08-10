import { SPELL_CAST_HEIGHT } from "@lorahworld/common/Combat";
import { CAMERA_PITCH_LIMITS, CameraSettings } from "@/lib/CameraSettings";
import Position from "@/lib/Position";

/**
 * Eye level of the first-person camera above the character's feet. The rig's
 * head joint sits at y=2.2 with the eyes just above it (see PlayerModelShape),
 * so this puts the camera where the character's eyes are.
 */
export const FIRST_PERSON_EYE_HEIGHT = 2.3;

/**
 * How far in front of the head center the first-person camera sits, so the
 * view originates at the character's face rather than inside their skull.
 */
export const FIRST_PERSON_FORWARD_OFFSET = 0.5;

/**
 * How far the first-person camera drops while the player is crouching. The
 * crouch animation folds the legs to lower the hips by ~0.24 and leans the
 * torso forward, which takes the character's eyes down by about this much —
 * so the view drops with the head instead of floating at standing height.
 */
export const FIRST_PERSON_CROUCH_EYE_DROP = 0.32;

/**
 * Height above the character's feet that the third-person camera aims from —
 * the origin of the ray the crosshair marks.
 *
 * This is deliberately {@link SPELL_CAST_HEIGHT}: a cast leaves the caster's
 * body at exactly that height and flies along the same yaw/pitch, so anchoring
 * the aim ray there makes it *the projectile's flight line*. The crosshair
 * therefore sits on the path a fireball actually takes rather than near it.
 */
export const THIRD_PERSON_AIM_HEIGHT = SPELL_CAST_HEIGHT;

/**
 * How far to the character's right the third-person camera sits, so their body
 * does not stand between the player and what they are aiming at. The camera
 * looks past the shoulder and the character frames up left of centre, the way
 * an over-the-shoulder action camera does.
 */
export const THIRD_PERSON_SHOULDER_OFFSET = 1.6;

/**
 * How far along the aim ray the third-person camera converges — i.e. what
 * depth the crosshair reads at. Because the camera is offset from the aim ray
 * it cannot be dead-on at every range at once; converging here keeps the
 * crosshair honest at typical engagement distance (a fireball flies 25 units a
 * second), and the parallax is small at any other range.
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
 * Third person is an over-the-shoulder aiming camera: the camera hangs behind
 * the character's back and off their right shoulder, but it looks *down the
 * aim ray* rather than at the character. The ray starts at the character's
 * chest ({@link THIRD_PERSON_AIM_HEIGHT}) and runs along the look direction,
 * so the centre of the screen — where the HUD draws the crosshair — marks
 * what the player is aiming at instead of their own feet.
 *
 * Pitch is clamped to the active mode's limits, and the third-person camera is
 * additionally held above the character's feet so aiming upward cannot drive
 * it into the ground.
 *
 * @param crouchFraction - how far into the crouch the player is, from 0
 *   (standing) to 1 (fully crouched). The caller eases this so the view sinks
 *   with the crouch animation instead of snapping down.
 */
function calculateCameraPosition(
  playerPosition: Position,
  orientation: CameraOrientation,
  settings: CameraSettings,
  crouchFraction: number = 0,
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
      FIRST_PERSON_EYE_HEIGHT - FIRST_PERSON_CROUCH_EYE_DROP * crouched;
    const position = new Position(
      x + Math.sin(yaw) * FIRST_PERSON_FORWARD_OFFSET,
      y + eyeHeight,
      z + Math.cos(yaw) * FIRST_PERSON_FORWARD_OFFSET,
    );
    const lookTarget = new Position(
      position.x + lookX,
      position.y + lookY,
      position.z + lookZ,
    );
    return { position, lookTarget };
  }

  const { distance } = settings;

  // The aim ray: where attacks leave the character, running along the look
  // direction. The crosshair marks the point on it at the convergence depth.
  const aimOriginY: number = y + THIRD_PERSON_AIM_HEIGHT;
  const lookTarget = new Position(
    x + lookX * THIRD_PERSON_AIM_CONVERGENCE_DISTANCE,
    aimOriginY + lookY * THIRD_PERSON_AIM_CONVERGENCE_DISTANCE,
    z + lookZ * THIRD_PERSON_AIM_CONVERGENCE_DISTANCE,
  );

  // The camera hangs an arm's length back along the aim ray — but only until
  // that would put it underground. Past that the arm stops tilting and the
  // camera rides the floor at a fixed elevation while the view keeps rising.
  const floorElevation: number = Math.asin(
    Math.min(
      1,
      (THIRD_PERSON_AIM_HEIGHT - THIRD_PERSON_MIN_CAMERA_HEIGHT) / distance,
    ),
  );
  const armPitch: number = Math.min(pitch, floorElevation);
  const armX: number = Math.sin(yaw) * Math.cos(armPitch);
  const armY: number = Math.sin(armPitch);
  const armZ: number = Math.cos(yaw) * Math.cos(armPitch);

  // The character's right, for the shoulder offset: forward is (sin, 0, cos),
  // so right is (-cos, 0, sin) — facing north (yaw PI, -z) it points east.
  const rightX: number = -Math.cos(yaw);
  const rightZ: number = Math.sin(yaw);

  const position = new Position(
    x - armX * distance + rightX * THIRD_PERSON_SHOULDER_OFFSET,
    aimOriginY - armY * distance,
    z - armZ * distance + rightZ * THIRD_PERSON_SHOULDER_OFFSET,
  );

  return { position, lookTarget };
}

export default calculateCameraPosition;
