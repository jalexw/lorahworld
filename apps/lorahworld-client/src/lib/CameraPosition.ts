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
 * Place the camera for the controlled character. In first person the camera
 * sits at the character's eyes looking along the orientation; in third
 * person it orbits the character at the configured distance, opposite the
 * look direction, always looking back at them. Pitch is clamped to the
 * active mode's limits so the third-person camera can never dip underground.
 */
function calculateCameraPosition(
  playerPosition: Position,
  orientation: CameraOrientation,
  settings: CameraSettings,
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
    const position = new Position(
      x + Math.sin(yaw) * FIRST_PERSON_FORWARD_OFFSET,
      y + FIRST_PERSON_EYE_HEIGHT,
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
  return {
    position: new Position(
      x - lookX * distance,
      y - lookY * distance,
      z - lookZ * distance,
    ),
    lookTarget: new Position(x, y, z),
  };
}

export default calculateCameraPosition;
