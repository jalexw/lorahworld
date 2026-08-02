import type { PlayerAppearanceDefinition } from "@/lib/PlayerAppearanceDefinition";
import type { RefObject } from "react";
import type { Group } from "three";

export class Player {
  private _model_ref: RefObject<Group | null>;

  public readonly uid: string;
  public readonly character_id: string;
  public readonly character_name: string;
  public readonly appearance: PlayerAppearanceDefinition;
  private readonly _debug: boolean;

  public constructor(
    uid: string,
    character_id: string,
    character_name: string,
    appearance: PlayerAppearanceDefinition,
    debug: boolean = false,
  ) {
    this.uid = uid;
    this.character_id = character_id;
    this.character_name = character_name;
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
