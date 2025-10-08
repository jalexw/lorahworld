// game-state-builder.ts
// Defines LorahworldServerGameStateBuilder
// Takes an input game state, allows chaining modifications to it, and then exporting it

import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { ILorahworldServerGameState } from "./game-state-schema";
import type { ServerPlayerState } from "./ServerPlayerState";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { IGameStateBuilder } from "./IGameStateBuilder";
import { ServerPlayerMovementData } from "./ServerPlayerMovementData";

/**
 * @name LorahworldServerGameStateBuilder
 * @see ILorahworldServerGameState
 */
export class LorahworldServerGameStateBuilder implements IGameStateBuilder {
  private _state: ILorahworldServerGameState;

  public static get defaultGameState(): ILorahworldServerGameState {
    return {
      server_time: 0,
      player_positions: {},
      users: [],
      latest_player_inputs: {},
      player_spawn_locations: {},
      player_scheduled_spawns: {},
      player_appearances: {},
      player_states: {},
      player_last_death: {}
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

  protected get player_appearances(): Record<
    string,
    PlayerAppearanceDefinition
  > {
    return this._state.player_appearances;
  }

  protected get player_positions(): Record<string, ServerPlayerMovementData> {
    return this._state.player_positions;
  }

  protected get server_time(): number {
    return this._state.server_time;
  }

  protected get player_spawn_locations(): Record<
    string,
    [number, number, number]
  > {
    return this._state.player_spawn_locations;
  }

  protected get player_scheduled_spawns(): Record<string, number> {
    return this._state.player_scheduled_spawns;
  }

  protected get latest_player_inputs(): Record<string, ClientControlsInput> {
    return this._state.latest_player_inputs ?? {};
  }

  protected get users(): readonly string[] {
    return this._state.users;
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

  protected constructor(initialState: ILorahworldServerGameState) {
    this._state = initialState;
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
      player_appearances: {
        ...state.player_appearances,
        [username]: appearance,
      },
      player_spawn_locations: {
        ...state.player_spawn_locations,
        [username]: spawn_location,
      },
      player_positions: {
        ...state.player_positions,
        [username]: {
          username,
          position: spawn_location, // spawn position
          velocity: [0, 0, 0],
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
