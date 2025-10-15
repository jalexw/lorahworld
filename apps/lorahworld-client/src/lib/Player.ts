import World from "@/game/world";
import type Position from "@/lib/Position";
import type { PlayerAppearanceDefinition } from "@/lib/PlayerAppearanceDefinition";
import type { RefObject } from "react";
import type { Group } from "three";

export class Player {
  private _model_ref: RefObject<Group | null>;

  public readonly username: string;
  public readonly appearance: PlayerAppearanceDefinition;
  private readonly _debug: boolean;

  public constructor(
    username: string,
    appearance: PlayerAppearanceDefinition,
    debug: boolean = false,
  ) {
    this.username = username;
    this.appearance = appearance;
    this._model_ref = { current: null };
    this._debug = debug;
  }

  public get modelRef(): RefObject<Group | null> {
    return this._model_ref;
  }

  protected get debug(): boolean {
    return this._debug;
  }
}

export default Player;
