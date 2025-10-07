import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { ServerPlayerState } from "./ServerPlayerState";

export interface ILorahworldServerGameState {
  appearances: Record<string, PlayerAppearanceDefinition>;
  players: Record<string, ServerPlayerState>;
  spawn_locations: Record<string, [number, number, number]>;
  server_time: number;
  latest_player_inputs: Record<string, ClientControlsInput>;
  users: readonly string[];
}

export class LorahworldServerGameState implements ILorahworldServerGameState {
  private _state: ILorahworldServerGameState;

  public static fromGameState(
    maybeSerializedGameState: ILorahworldServerGameState,
  ): LorahworldServerGameState {
    return new LorahworldServerGameState(maybeSerializedGameState);
  }

  public get appearances(): Record<string, PlayerAppearanceDefinition> {
    return this._state.appearances;
  }

  public get players(): Record<string, ServerPlayerState> {
    return this._state.players;
  }

  public get server_time(): number {
    return this._state.server_time;
  }

  public get spawn_locations(): Record<string, [number, number, number]> {
    return this._state.spawn_locations;
  }

  public get latest_player_inputs(): Record<string, ClientControlsInput> {
    return this._state.latest_player_inputs;
  }

  public get users(): readonly string[] {
    return this._state.users;
  }

  public get state(): ILorahworldServerGameState {
    return this._state;
  }

  public constructor(
    initialState: Partial<ILorahworldServerGameState> & { server_time: number },
  ) {
    this._state = {
      ...initialState,
      server_time: initialState.server_time,
      appearances: initialState.appearances ?? {},
      players: initialState.players ?? {},
      spawn_locations: initialState.spawn_locations ?? {},
      latest_player_inputs: initialState.latest_player_inputs ?? {},
      users: [],
    };
  }

  public spawnPlayer(
    joinGameRequest: JoinGameRequest,
  ): ILorahworldServerGameState {
    const username = joinGameRequest.username;
    const appearance = joinGameRequest.appearance;
    const state: ILorahworldServerGameState = this.state;
    const spawn_location: [number, number, number] = [
      Math.random() * 8 - 4,
      0,
      Math.random() * 8,
    ];
    return {
      ...state,
      appearances: {
        ...state.appearances,
        [username]: appearance,
      },
      spawn_locations: {
        ...state.spawn_locations,
        [username]: spawn_location,
      },
      players: {
        ...state.players,
        [username]: {
          username,
          position: spawn_location, // spawn position
          velocity: [0, 0, 0],
          animation: "idle",
          lastUpdate: Date.now(),
          alive: true,
        },
      },
      users: [...state.users, username],
    };
  }

  public setLatestPlayerInputs(
    latest_updates: Map<string, ClientControlsInput>,
  ): ILorahworldServerGameState {
    const state = this.state;

    const latest_player_inputs = state.latest_player_inputs;
    for (const update of latest_updates.values()) {
      const username = update.username;
      latest_player_inputs[username] = update;
    }
    return {
      ...state,
      latest_player_inputs,
    };
  }
}

export default LorahworldServerGameState;

export class LorahworldServerGameStateController {
  private _state: LorahworldServerGameState;

  public constructor() {
    this._state = new LorahworldServerGameState({ server_time: 0 });
  }

  public get state(): LorahworldServerGameState {
    return this._state;
  }

  public set state(newState: ILorahworldServerGameState) {
    this._state = LorahworldServerGameState.fromGameState(newState);
  }
}
