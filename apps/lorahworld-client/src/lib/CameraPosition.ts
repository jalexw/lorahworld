import { CameraSettings } from "@/lib/CameraSettings";
import Position from "@/lib/Position";
import { Degrees } from "./AngleMeasurements";

function calculateCameraPosition(
  playerPosition: Position,
  settings: CameraSettings,
): Position {
  const { x, y, z } = playerPosition;
  const { distance, yAngle } = settings;

  const yAngleRads: number = new Degrees(yAngle).radians;

  const cameraHeightAboveFloor: number = Math.sin(yAngleRads) * distance;

  const cameraUnitsYDistance: number = Math.cos(yAngleRads) * distance;

  return new Position(x, y + cameraHeightAboveFloor, z + cameraUnitsYDistance);
}

export default calculateCameraPosition;