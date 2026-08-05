import { CameraSettings } from "@/lib/CameraSettings";
import Position from "@/lib/Position";
import { Degrees } from "./AngleMeasurements";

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

export interface CameraPlacement {
  position: Position;
  lookTarget: Position;
}

/**
 * Place the camera relative to the controlled character.
 *
 * `facingYRotation` is the character model's y rotation, where 0 faces +z and
 * the forward vector is (sin, 0, cos) — the same convention
 * useCharacterRotationController derives from velocity via atan2(vx, vz).
 */
function calculateCameraPosition(
  playerPosition: Position,
  facingYRotation: number,
  settings: CameraSettings,
): CameraPlacement {
  const { x, y, z } = playerPosition;
  const forwardX: number = Math.sin(facingYRotation);
  const forwardZ: number = Math.cos(facingYRotation);

  if (settings.mode === "first_person") {
    const position = new Position(
      x + forwardX * FIRST_PERSON_FORWARD_OFFSET,
      y + FIRST_PERSON_EYE_HEIGHT,
      z + forwardZ * FIRST_PERSON_FORWARD_OFFSET,
    );
    const lookTarget = new Position(
      position.x + forwardX,
      position.y,
      position.z + forwardZ,
    );
    return { position, lookTarget };
  }

  const { distance, yAngle } = settings;
  const yAngleRads: number = new Degrees(yAngle).radians;

  const cameraHeightAboveFloor: number = Math.sin(yAngleRads) * distance;
  const cameraHorizontalDistance: number = Math.cos(yAngleRads) * distance;

  return {
    position: new Position(
      x - forwardX * cameraHorizontalDistance,
      y + cameraHeightAboveFloor,
      z - forwardZ * cameraHorizontalDistance,
    ),
    lookTarget: new Position(x, y, z),
  };
}

export default calculateCameraPosition;
