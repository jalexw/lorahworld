import Player from "@/lib/Player";
import type { PlayerAppearanceDefinition } from "@/lib/PlayerAppearanceDefinition";
import type GameServerConnection from "./GameServerConnection";

export interface IControlledPlayerSetupOpts {
  uid: string;
  username: string;
  appearance: PlayerAppearanceDefinition;
  connection: GameServerConnection;
  debug?: boolean;
}

export class ControlledPlayer extends Player {
  private readonly connection: GameServerConnection;

  public constructor({
    uid,
    username,
    appearance,
    connection,
    debug,
  }: IControlledPlayerSetupOpts) {
    super(uid, username, appearance, debug);
    this.connection = connection;
  }

  public async joinGame(): Promise<void> {
    if (this.debug) {
      console.log("[ControlledPlayer] Attempting to join game...");
    }
    this.connection.joinGame({
      type: "join",
      uid: this.uid,
      username: this.username,
      appearance: this.appearance
    });
    return;
  }
}

export default ControlledPlayer;
