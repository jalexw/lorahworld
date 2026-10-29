// map-editor-actor.ts
//
// Whether a player can use the map editor's tools that answer an admin's
// acknowledged command (placing a prefab, sculpting the ground): there,
// spawned, alive and in a game mode that edits the map — or why not.

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { TAdminPlayerCommandFailureCode } from "../../admin-player-commands";
import isPlayerAlive from "../../isPlayerAlive";
import { getPlayerGameModeDefinition } from "../apply-admin-set-game-mode";

export type TMapEditorActor =
  | { ok: true; position: [x: number, y: number, z: number] }
  | { ok: false; code: TAdminPlayerCommandFailureCode };

export function resolveMapEditorActor(state: ILorahworldServerGameState, uid: string): TMapEditorActor {
  if (!state.users.includes(uid)) {
    return { ok: false, code: "not_in_world" };
  }
  const movement = state.player_positions[uid];
  if (!movement || !state.player_states[uid]) {
    return { ok: false, code: "not_spawned" };
  }
  if (!isPlayerAlive(state, uid)) {
    return { ok: false, code: "dead" };
  }
  if (!getPlayerGameModeDefinition(state, uid).edits_map) {
    return { ok: false, code: "not_map_editor" };
  }
  const [x, y, z] = movement.position;
  return { ok: true, position: [x, y, z] };
}
