import World from "@/game/world";
import Position from "@/lib/Position";
import type { PlayerAppearanceDefinition } from "@/lib/PlayerAppearanceDefinition";

export class Player {
  public readonly username: string;
  public readonly appearance: PlayerAppearanceDefinition;

  public constructor(username: string, appearance: PlayerAppearanceDefinition) {
    this.username = username;
    this.appearance = appearance;
  }

  public get position(): Position | undefined | null {
    return World.origin
  }
}

export default Player;
