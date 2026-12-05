// game-state-builder.ts
// Defines LorahworldServerGameStateBuilder
// Takes an input game state, allows chaining modifications to it, and then exporting it
//
// The builder is assembled from layers in ./game-state-builder/, each adding
// one concern on top of the last:
//
//   GameStateBuilderCore       the state, config, logs and their drains, player sets, terrain
//   GameStateBuilderStepOpts   what each simulation step is handed (`*SimulationOpts()`)
//   GameStateBuilderPlayers    joining, leaving and the spawn schedule (../player-lifecycle)
//   GameStateBuilderMovement   movement inputs, the physics steps, mana / health / breath
//   GameStateBuilderActions    the players' discrete actions (combat, items, blocks, …)
//   GameStateBuilderWorld      the world's per-tick steps (mobs, weather, dungeons, …)
//   GameStateBuilderAdmin      admin commands and world settings
//
// The game logic itself lives in plain functions in ./simulation and
// ./player-lifecycle; the layers only hand each one its context.

import type { ILorahworldServerGameState } from "./game-state-schema";
import type { IGameStateBuilder } from "./IGameStateBuilder";
import type { WorldId } from "@/WorldDefinition";
import createDefaultGameState, {
  type IDefaultGameStateWorldSettings,
} from "./createDefaultGameState";
import GameStateBuilderAdmin from "./game-state-builder/GameStateBuilderAdmin";
import type {
  IServerDefaultGameStateBuilderConstructorOpts,
  IServerGameStateBuilderConstructorOpts,
} from "./game-state-builder/GameStateBuilderCore";

export type {
  IServerDefaultGameStateBuilderConstructorOpts,
  IServerGameStateBuilderConstructorOpts,
} from "./game-state-builder/GameStateBuilderCore";

/**
 * @name LorahworldServerGameStateBuilder
 * @see ILorahworldServerGameState
 * @constructor IServerGameStateBuilderConstructorOpts
 */
export class LorahworldServerGameStateBuilder
  extends GameStateBuilderAdmin
  implements IGameStateBuilder
{
  public static defaultGameState(
    world: WorldId,
    settings?: IDefaultGameStateWorldSettings,
  ): ILorahworldServerGameState {
    if (typeof world !== "string") {
      throw new TypeError("Expected 'world' to be a string!");
    }
    return createDefaultGameState(world, settings);
  }

  public static defaultGameStateBuilder({
    world_id,
    config,
    logger,
  }: IServerDefaultGameStateBuilderConstructorOpts): IGameStateBuilder {
    if (typeof world_id !== "string") {
      throw new TypeError("Expected 'world_id' to be a string!");
    }
    const state: ILorahworldServerGameState =
      LorahworldServerGameStateBuilder.defaultGameState(world_id);
    return new LorahworldServerGameStateBuilder({ state, config, logger });
  }

  public static fromGameState({
    state,
    config,
    logger,
  }: IServerGameStateBuilderConstructorOpts): LorahworldServerGameStateBuilder {
    return new LorahworldServerGameStateBuilder({ config, logger, state });
  }

  protected constructor(opts: IServerGameStateBuilderConstructorOpts) {
    super(opts);
  }
}

export default LorahworldServerGameStateBuilder;

export type { IGameStateBuilder } from "./IGameStateBuilder";
