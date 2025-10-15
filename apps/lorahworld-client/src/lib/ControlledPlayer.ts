import Player from "@/lib/Player";
import type { PlayerAppearanceDefinition } from "@/lib/PlayerAppearanceDefinition";
import type GameServerConnection from "./GameServerConnection";

export interface IControlledPlayerSetupOpts {
  username: string;
  appearance: PlayerAppearanceDefinition;
  connection: GameServerConnection;
  debug?: boolean;
}

export class ControlledPlayer extends Player {
  private readonly connection: GameServerConnection;

  public constructor({
    username,
    appearance,
    connection,
    debug,
  }: IControlledPlayerSetupOpts) {
    super(username, appearance, debug);
    this.connection = connection;
  }

  public async joinGame(): Promise<void> {
    if (this.debug) {
      console.log("[ControlledPlayer] Attempting to join game...");
    }
    this.connection.joinGame();
    return;
  }
}

export default ControlledPlayer;
