// apply-admin-set-game-mode.ts
//
// A player's game mode (see @/GameModes) as the simulation reads it, and the
// admin `/gamemode` command (see ../admin-player-commands.ts) that switches
// it. The mode lives in the world's `player_game_modes` for as long as the
// player is in it (absent = survival); the server's main thread remembers it
// across worlds and hands it to the next world they join
// (`WorldJoinRequest.game_mode`).
//
// Switching settles what the old mode left behind: a player who stops
// acting on the world lets go of the block they were breaking and lowers
// their bow, one who stops being a body stops holding their breath, and one
// who lands from no-clip flight is set down at rest clear of every block —
// like a spawn — so they never come back to walking inside a wall.

import isValidUuid from "@/isValidUuid";
import {
  DEFAULT_GAME_MODE_ID,
  getGameModeDefinition,
  type GameModeDefinition,
  type GameModeId,
} from "@/GameModes";
import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import { bodyClearHeight } from "@/physics/collision/body-clear-height";
import type { ILorahworldServerGameState } from "../game-state-schema";
import type {
  ISetGameModeCommand,
  TAdminPlayerCommandResult,
} from "../admin-player-commands";
import { worldCollisionForGameState } from "../ground-sampler";
import { isPlayerInGodMode } from "./apply-admin-set-god-mode";

type TGameModeState = Pick<ILorahworldServerGameState, "player_game_modes">;

/** The game mode a player is in here (survival unless set). */
export function getPlayerGameMode(state: TGameModeState, uid: string): GameModeId {
  return state.player_game_modes?.[uid] ?? DEFAULT_GAME_MODE_ID;
}

/** What the player's game mode changes about them. */
export function getPlayerGameModeDefinition(
  state: TGameModeState,
  uid: string,
): GameModeDefinition {
  return getGameModeDefinition(getPlayerGameMode(state, uid));
}

/** Put a player in a game mode (the default mode is stored as no entry). */
export function setPlayerGameMode(
  state: TGameModeState,
  uid: string,
  game_mode: GameModeId,
): void {
  if (game_mode !== DEFAULT_GAME_MODE_ID) {
    state.player_game_modes = { ...state.player_game_modes, [uid]: game_mode };
  } else if (state.player_game_modes) {
    delete state.player_game_modes[uid];
  }
}

/** Whether nothing that hurts players may hurt this one: god mode, or their game mode. */
export function isPlayerInvulnerable(
  state: Pick<ILorahworldServerGameState, "player_god_mode" | "player_game_modes">,
  uid: string,
): boolean {
  return isPlayerInGodMode(state, uid) || getPlayerGameModeDefinition(state, uid).invulnerable;
}

export interface ISetGameModeOpts {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  chunk_size: number;
  /** A break let go of is announced, so clients clear its cracks. */
  logBlockEdit: (entry: TBlockEditLogEntry) => void;
}

/** Settle what the mode being left behind leaves on a player who is in the world. */
function settleGameModeSwitch(
  opts: ISetGameModeOpts,
  uid: string,
  from: GameModeDefinition,
  to: GameModeDefinition,
): void {
  const { state } = opts;
  const breaking = state.block_breaking[uid];
  if (!to.interacts && breaking) {
    delete state.block_breaking[uid];
    opts.logBlockEdit({ kind: "blockBreakingStopped", position: breaking.position, by_uid: uid });
  }
  const playerState = state.player_states[uid];
  if (playerState && !to.interacts) {
    delete playerState.bow_draw;
  }
  if (playerState && !to.tangible) {
    delete playerState.breath;
    delete playerState.drowning_seconds;
  }
  const movement = state.player_positions[uid];
  if (movement && from.movement === "noclip_flight" && to.movement === "walking") {
    const [x, y, z] = movement.position;
    const clear: number = bodyClearHeight(
      worldCollisionForGameState(state, opts.chunk_size),
      x,
      z,
      y,
      getPlayerCollisionBody(state.player_appearances[uid]),
    );
    movement.position = [x, clear, z];
    movement.velocity = [0, 0, 0];
  }
}

export function resolveSetGameMode(
  opts: ISetGameModeOpts,
  command: ISetGameModeCommand,
): TAdminPlayerCommandResult {
  if (command.type !== "setGameMode") {
    throw new TypeError("Invalid command instance for game mode! type !== 'setGameMode'");
  }
  if (!isValidUuid(command.uid)) {
    throw new TypeError("Invalid user ID for game mode!");
  }
  const { state } = opts;
  const { request_id, uid, game_mode } = command;
  if (!state.users.includes(uid)) {
    return { request_id, ok: false, code: "not_in_world" };
  }
  const previous: GameModeId = getPlayerGameMode(state, uid);
  if (previous !== game_mode) {
    settleGameModeSwitch(
      opts,
      uid,
      getGameModeDefinition(previous),
      getGameModeDefinition(game_mode),
    );
    setPlayerGameMode(state, uid, game_mode);
  }
  return { request_id, ok: true, type: "setGameMode", uid, game_mode, previous };
}
