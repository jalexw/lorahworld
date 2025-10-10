import Player from "@/lib/Player";
import type { PlayerAppearanceDefinition } from "@/lib/PlayerAppearanceDefinition";
import type GameServerConnection from "./GameServerConnection";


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

  public async joinGame(): Promise<void> {
    this.connection.joinGame();
    return;
  }
}

export default ControlledPlayer;
