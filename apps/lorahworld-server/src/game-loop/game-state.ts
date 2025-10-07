import { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";

interface ServerPlayerState {
  username: string;
  position: [number, number, number];
  velocity: [number, number, number];
  animation: string;
  lastUpdate: number;
}


export interface ILorahworldServerGameState {
  appearances: Record<string, PlayerAppearanceDefinition>;
  players: Record<string, ServerPlayerState>;
  spawn_locations: Record<string, [number, number, number]>;
  server_time: number;
}

export class LorahworldServerGameState implements ILorahworldServerGameState {
  private _state: ILorahworldServerGameState;

  public static fromGameState(maybeSerializedGameState: ILorahworldServerGameState): LorahworldServerGameState {
    return new LorahworldServerGameState(maybeSerializedGameState);
  }

  public get appearances(): Record<string, PlayerAppearanceDefinition> {
    return this._state.appearances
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

  protected get state(): ILorahworldServerGameState {
    return this._state;
  }

  public constructor(initialState: Partial<ILorahworldServerGameState> & { server_time: number }) {
    this._state = {
      ...initialState,
      server_time: initialState.server_time,
      appearances: initialState.appearances ?? {},
      players: initialState.players ?? {},
      spawn_locations: initialState.spawn_locations ?? {}
    }
  }

  public spawnPlayer(joinGameRequest: JoinGameRequest): ILorahworldServerGameState {
    const username = joinGameRequest.username;
    const appearance = joinGameRequest.appearance;
    const state: ILorahworldServerGameState = this.state;
    const spawn_location: [number, number, number] = [(Math.random() * 8) - 4, 0, (Math.random() * 8)]
    return {
      ...state,
      appearances: {
        ...state.appearances,
        [username]: appearance
      },
      spawn_locations: {
        ...state.spawn_locations,
        [username]: spawn_location
      },
      players: {
        ...state.players,
        [username]: {
          username,
          position: spawn_location, // spawn position
          velocity: [0, 0, 0],
          animation: "idle",
          lastUpdate: Date.now(),
        }
      },
    }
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