// apply-admin-open-dungeon-portal.ts
//
// An admin's `/rift`: tear a rift to a dungeon open right beside a player,
// whatever the world's dungeon portal setting — the way to try a dungeon
// without waiting for a rift to open by itself. Answered like every admin
// per-player command with exactly one result: the dungeon world the rift
// leads to, or why it could not open (the player is not there or not alive,
// they are inside a dungeon already, or there is no level, clear ground
// near them).

import type {
  IOpenDungeonPortalCommand,
  TAdminPlayerCommandResult,
} from "../../admin-player-commands";
import isValidUuid from "@/isValidUuid";
import isPlayerAlive from "../../isPlayerAlive";
import { getDungeonTypeDefinition } from "@/Dungeons/dungeons/registry";
import type { IDungeonPortalSiteOpts } from "./dungeon-portal-sites";
import { openDungeonPortalSite } from "./dungeon-portal-sites";
import { findDungeonPortalSpotNear } from "./find-dungeon-portal-spot";
import { isInVillage, riftColumnsAllowedNear } from "../villages/village-rift-exclusion";

export function resolveOpenDungeonPortal(
  opts: IDungeonPortalSiteOpts,
  command: IOpenDungeonPortalCommand,
): TAdminPlayerCommandResult {
  const { state, config } = opts;
  if (command.type !== "openDungeonPortal") {
    throw new TypeError(
      "Invalid command instance for opening a rift! type !== 'openDungeonPortal'",
    );
  }
  if (!isValidUuid(command.uid)) {
    throw new TypeError("Invalid user ID for opening a rift!");
  }
  const { request_id, uid } = command;
  if (!state.users.includes(uid)) {
    return { request_id, ok: false, code: "not_in_world" };
  }
  const movement = state.player_positions[uid];
  if (!movement || !state.player_states[uid]) {
    return { request_id, ok: false, code: "not_spawned" };
  }
  if (!isPlayerAlive(state, uid)) {
    return { request_id, ok: false, code: "dead" };
  }
  if (state.dungeon) {
    return { request_id, ok: false, code: "in_dungeon" };
  }
  // No rift opens in a village, an admin's neither
  if (isInVillage(state, config, movement.position[0], movement.position[2])) {
    return { request_id, ok: false, code: "in_village" };
  }
  // Straight ahead of where they are looking, if they have looked anywhere
  const facing_yaw: number = state.latest_player_inputs?.[uid]?.cameraYaw ?? 0;
  const plan = findDungeonPortalSpotNear(
    state,
    config.chunk_size,
    opts.livingPlayers,
    movement.position,
    facing_yaw,
    (x, z, radius) => riftColumnsAllowedNear(state, config, x, z, radius),
  );
  if (!plan) {
    return { request_id, ok: false, code: "no_room" };
  }
  if (command.dungeon_type_id) {
    // Throws for an unknown type: the socket layer only lets real ones in
    getDungeonTypeDefinition(command.dungeon_type_id);
  }
  // Named, or rolled like any rift opening near them (the Demon King's
  // Castle only once they have cleared the rest)
  const dungeon_world_id = openDungeonPortalSite(
    opts,
    plan,
    command.dungeon_type_id ? { dungeon_type_id: command.dungeon_type_id } : { near_uid: uid },
  );
  const site = state.dungeon_portal_sites[dungeon_world_id]!;
  return {
    request_id,
    ok: true,
    type: "openDungeonPortal",
    uid,
    dungeon_world_id,
    dungeon_type_id: site.dungeon_type_id,
    position: [plan.anchor[0], plan.anchor[1], plan.anchor[2]],
  };
}

export default resolveOpenDungeonPortal;
