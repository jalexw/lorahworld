// game-state-builder.ts
// Defines LorahworldServerGameStateBuilder
// Takes an input game state, allows chaining modifications to it, and then exporting it

import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { ILorahworldServerGameState } from "./game-state-schema";
import type { ServerPlayerState } from "./ServerPlayerState";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { IGameStateBuilder } from "./IGameStateBuilder";

/**
 * @name LorahworldServerGameStateBuilder
 * @see ILorahworldServerGameState
 */
export class LorahworldServerGameStateBuilder implements IGameStateBuilder {
  private _state: ILorahworldServerGameState;

  public static get defaultGameState(): ILorahworldServerGameState {
    return {
      server_time: 0,
      players: {},
      users: [],
      latest_player_inputs: {},
      spawn_locations: {},
      appearances: {},
    } as const satisfies ILorahworldServerGameState;
  }

  public static defaultGameStateBuilder(): IGameStateBuilder {
    return new LorahworldServerGameStateBuilder(
      LorahworldServerGameStateBuilder.defaultGameState,
    );
  }

  public static fromGameState(
    serializedGameState: ILorahworldServerGameState,
  ): LorahworldServerGameStateBuilder {
    return new LorahworldServerGameStateBuilder(serializedGameState);
  }

  protected get appearances(): Record<string, PlayerAppearanceDefinition> {
    return this._state.appearances ?? {};
  }

  protected get players(): Record<string, ServerPlayerState> {
    return this._state.players ?? {};
  }

  protected get server_time(): number {
    return this._state.server_time;
  }

  protected get spawn_locations(): Record<string, [number, number, number]> {
    return this._state.spawn_locations ?? {};
  }

  protected get latest_player_inputs(): Record<string, ClientControlsInput> {
    return this._state.latest_player_inputs ?? {};
  }

  protected get users(): readonly string[] {
    return this._state.users ?? [];
  }

  protected get state(): ILorahworldServerGameState {
    return this._state;
  }

  protected set state(newState: ILorahworldServerGameState) {
    this._state = newState;
  }

  public exportState(): ILorahworldServerGameState {
    return this.state;
  }

  protected constructor(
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

  public spawnPlayer(joinGameRequest: JoinGameRequest): void {
    const username = joinGameRequest.username;
    const appearance = joinGameRequest.appearance;
    const state: ILorahworldServerGameState = this.state;
    const spawn_location: [number, number, number] = [
      Math.random() * 8 - 4,
      0,
      Math.random() * 8,
    ];

    const users = new Set<string>(state.users);
    users.add(username);

    this.state = {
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
          alive: true,
        },
      },
      users: [...users.values()],
    };
  }

  public setLatestPlayerInputs(
    latest_updates: Map<string, ClientControlsInput>,
  ): void {
    const state = this.state;

    const latest_player_inputs = state.latest_player_inputs ?? {};
    for (const update of latest_updates.values()) {
      const username = update.username;
      latest_player_inputs[username] = update;
    }
    this.state = {
      ...state,
      latest_player_inputs,
    };
  }
}

export default LorahworldServerGameStateBuilder;

export type { IGameStateBuilder } from "./IGameStateBuilder";
