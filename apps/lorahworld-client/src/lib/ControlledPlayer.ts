import Player from "@/lib/Player";
import type { Character } from "@/lib/Character";
import type GameServerConnection from "./GameServerConnection";

export interface IControlledPlayerSetupOpts {
  uid: string;
  character: Character;
  connection: GameServerConnection;
  debug?: boolean;
}

export class ControlledPlayer extends Player {
  private readonly connection: GameServerConnection;

  public constructor({
    uid,
    character,
    connection,
    debug,
  }: IControlledPlayerSetupOpts) {
    super(uid, character.character_id, character.name, character.appearance, debug);
    this.connection = connection;
  }

  public async joinGame(): Promise<void> {
    if (this.debug) {
      console.log("[ControlledPlayer] Attempting to join game...");
    }
    // The server resolves the character's name + appearance from the database;
    // only the character id crosses the wire.
    this.connection.joinGame({
      type: "join",
      uid: this.uid,
      character_id: this.character_id,
    });
    return;
  }
}

export default ControlledPlayer;
