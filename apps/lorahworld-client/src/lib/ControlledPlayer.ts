import { Degrees } from "@/lib/AngleMeasurements";
import Player from "@/lib/Player";
import Position from "@/lib/Position";
import type { CameraSettings } from "@/lib/CameraSettings";
import type { PlayerAppearanceDefinition } from "@/lib/PlayerAppearanceDefinition";
import { Socket } from "./Socket";
import type GameServerConnection from "./GameServerConnection";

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

export interface IControlledPlayerSetupOpts {
  username: string;
  appearance: PlayerAppearanceDefinition;
  connection: GameServerConnection;
}

export class ControlledPlayer extends Player {
  private connection: GameServerConnection;

  public constructor({
    username,
    appearance,
    connection,
  }: IControlledPlayerSetupOpts) {
    super(username, appearance);
    this.connection = connection;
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

  public async joinGame(): Promise<void> {
    this.connection.joinGame();
    return;
  }
}

export default ControlledPlayer;
