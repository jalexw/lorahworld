import { Degrees } from "@/lib/AngleMeasurements";
import Player from "@/lib/Player";
import Position from "@/lib/Position";
import type { CameraSettings } from "@/lib/CameraSettings";
import type { PlayerAppearanceDefinition } from "@/lib/PlayerAppearanceDefinition";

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

export class ControlledPlayer extends Player {
  public constructor(username: string, appearance: PlayerAppearanceDefinition) {
    super(username, appearance);
  }

  public static calculateCameraPositionFromPlayerPosition(
    playerPosition: Position,
    settings: CameraSettings,
  ): Position {
    return calculateCameraPosition(playerPosition, settings);
  }

  public calculateCameraPosition(
    cameraConfig: CameraSettings,
  ): Position | undefined | null {
    const playerPosition = this.position;

    if (!!playerPosition) {
      return calculateCameraPosition(playerPosition, cameraConfig);
    }
    return null;
  }
}

export default ControlledPlayer;
