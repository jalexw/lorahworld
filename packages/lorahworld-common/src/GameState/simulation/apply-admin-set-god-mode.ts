// apply-admin-set-god-mode.ts
//
// The admin `/god` command (see ../admin-player-commands.ts): a player in
// god mode is invulnerable — `damagePlayer` takes nothing off them, whatever
// hits them (only their own `/suicide` still ends them). Kept in the world's
// `player_god_mode` for as long as they are in it; the server's main thread
// remembers it across worlds and hands it to the next world they join (see
// `WorldJoinRequest.god_mode`).

import isValidUuid from "@/isValidUuid";
import type { ILorahworldServerGameState } from "../game-state-schema";
import type {
  ISetGodModeCommand,
  TAdminPlayerCommandResult,
} from "../admin-player-commands";

/** Whether a player is in god mode in this world. */
export function isPlayerInGodMode(
  state: Pick<ILorahworldServerGameState, "player_god_mode">,
  uid: string,
): boolean {
  return state.player_god_mode?.[uid] === true;
}

/** Put a player in god mode, or take them out of it. */
export function setPlayerGodMode(
  state: Pick<ILorahworldServerGameState, "player_god_mode">,
  uid: string,
  enabled: boolean,
): void {
  if (enabled) {
    state.player_god_mode = { ...state.player_god_mode, [uid]: true };
  } else if (state.player_god_mode) {
    delete state.player_god_mode[uid];
  }
}

export function resolveSetGodMode(
  state: ILorahworldServerGameState,
  command: ISetGodModeCommand,
): TAdminPlayerCommandResult {
  if (command.type !== "setGodMode") {
    throw new TypeError("Invalid command instance for god mode! type !== 'setGodMode'");
  }
  if (!isValidUuid(command.uid)) {
    throw new TypeError("Invalid user ID for god mode!");
  }
  const { request_id, uid, enabled } = command;
  if (!state.users.includes(uid)) {
    return { request_id, ok: false, code: "not_in_world" };
  }
  setPlayerGodMode(state, uid, enabled);
  return { request_id, ok: true, type: "setGodMode", uid, enabled };
}
