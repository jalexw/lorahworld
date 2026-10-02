// dungeon-portal-sites.ts
//
// Rifts to dungeons in an overworld: opening one now and then near the
// players (when the world's `dungeon_portals` setting allows), closing each
// once its time is up, and closing them on demand (an admin disabling the
// setting, or the server shutting the rift of a dungeon that is gone).
// Each rift leads to a fresh dungeon world id; nothing about that world
// exists until someone steps through (the server creates it then, from the
// rift's dungeon type and return position, which ride on the portal
// contact — see detect-portal-contacts.ts). Rifts are in memory only.

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type { ILogger } from "@/ILogger";
import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import { blockCellCenter } from "@/Blocks/Block";
import { secondsToTicks } from "@/Combat/combat-constants";
import { pickWeighted } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { WorldId } from "@/WorldDefinition";
import {
  DUNGEON_PORTAL_LIFETIME_SECONDS,
  DUNGEON_PORTAL_SPAWN_CHANCE,
  DUNGEON_PORTAL_SPAWN_INTERVAL_SECONDS,
  DUNGEON_PORTAL_SPAWN_MAX_RADIUS,
  MAX_OPEN_DUNGEON_PORTALS,
} from "@/Dungeons/dungeon-constants";
import { dungeonGateArrivalPosition, type IDungeonGatePlan } from "@/Dungeons/dungeon-gate";
import { createDungeonWorldId } from "@/Dungeons/dungeon-world-id";
import {
  getDungeonTypeDefinition,
  listDungeonTypeDefinitions,
} from "@/Dungeons/dungeons/registry";
import type { DungeonPortalSite } from "@/Dungeons/DungeonState";
import type { DungeonTypeId } from "@/Dungeons/DungeonType";
import type { IDungeonSimulationOptsBase } from "./dungeon-log";
import { placeDungeonGate, removeDungeonGate } from "./dungeon-gate-blocks";
import { findDungeonPortalSpot } from "./find-dungeon-portal-spot";

export interface IDungeonPortalSiteOpts extends IDungeonSimulationOptsBase {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  logger: ILogger;
  livingPlayers: readonly string[];
  logBlockEdit: (entry: TBlockEditLogEntry) => void;
  /** Random source in [0, 1); injectable so tests can pin the rolls. */
  roll?: () => number;
}

/** How far from a rift players hear of it opening or closing. */
export const DUNGEON_PORTAL_NOTICE_RADIUS = DUNGEON_PORTAL_SPAWN_MAX_RADIUS * 2;

/** The players near enough a rift's anchor to be told about it. */
function playersNear(state: ILorahworldServerGameState, site: Pick<DungeonPortalSite, "anchor">): string[] {
  const ax: number = blockCellCenter(site.anchor[0]);
  const az: number = blockCellCenter(site.anchor[2]);
  return state.users.filter((uid) => {
    const position = state.player_positions[uid]?.position;
    return !!position && Math.hypot(position[0] - ax, position[2] - az) <= DUNGEON_PORTAL_NOTICE_RADIUS;
  });
}

function sitePlan(site: DungeonPortalSite): IDungeonGatePlan {
  return { anchor: site.anchor, axis: site.axis };
}

/** Close one rift: take its arch down and forget it. False if none was open. */
export function closeDungeonPortalSite(
  opts: IDungeonPortalSiteOpts,
  dungeon_world_id: WorldId,
): boolean {
  const { state, config } = opts;
  const site: DungeonPortalSite | undefined = state.dungeon_portal_sites[dungeon_world_id];
  if (!site) {
    return false;
  }
  removeDungeonGate(state, config.chunk_size, sitePlan(site), opts.logBlockEdit);
  delete state.dungeon_portal_sites[dungeon_world_id];
  opts.log({ kind: "dungeonPortalClosed", dungeon_world_id });
  const to_uids: string[] = playersNear(state, site);
  if (to_uids.length > 0) {
    const name: string = getDungeonTypeDefinition(site.dungeon_type_id).display_name;
    opts.log({ kind: "worldMessage", message: `The rift to ${name} has closed.`, to_uids });
  }
  return true;
}

/** Close every rift whose time is up. */
export function closeExpiredDungeonPortals(opts: IDungeonPortalSiteOpts): void {
  for (const [dungeon_world_id, site] of Object.entries(opts.state.dungeon_portal_sites)) {
    if (opts.state.server_tick >= site.closes_at_tick) {
      closeDungeonPortalSite(opts, dungeon_world_id);
    }
  }
}

/**
 * Open a rift at a planned spot, to a fresh dungeon world — of the given
 * dungeon type, or one rolled by the dungeons' rift weights.
 */
export function openDungeonPortalSite(
  opts: IDungeonPortalSiteOpts,
  plan: IDungeonGatePlan,
  dungeon_type_id?: DungeonTypeId,
): WorldId {
  const { state, config } = opts;
  const roll = opts.roll ?? Math.random;
  const dungeon_world_id: WorldId = createDungeonWorldId(roll);
  const definition = dungeon_type_id
    ? getDungeonTypeDefinition(dungeon_type_id)
    : pickWeighted(
        listDungeonTypeDefinitions().map((entry) => ({ entry, weight: entry.portal_weight })),
        roll(),
      ).entry;
  const site: DungeonPortalSite = {
    dungeon_type_id: definition.dungeon_type_id,
    anchor: [plan.anchor[0], plan.anchor[1], plan.anchor[2]],
    axis: plan.axis,
    return_position: dungeonGateArrivalPosition(plan),
    closes_at_tick:
      state.server_tick + secondsToTicks(DUNGEON_PORTAL_LIFETIME_SECONDS, config.tickrate),
  };
  state.dungeon_portal_sites[dungeon_world_id] = site;
  placeDungeonGate(state, config.chunk_size, plan, dungeon_world_id, opts.logBlockEdit);
  opts.logger.log(
    `A rift to ${definition.display_name} ('${dungeon_world_id}') opened in world '${state.world}' at (${plan.anchor.join(", ")}).`,
  );
  opts.log({
    kind: "dungeonPortalOpened",
    dungeon_world_id,
    dungeon_type_id: definition.dungeon_type_id,
  });
  const to_uids: string[] = playersNear(state, site);
  if (to_uids.length > 0) {
    opts.log({
      kind: "worldMessage",
      message: `A rift to ${definition.display_name} has torn open nearby!`,
      to_uids,
    });
  }
  return dungeon_world_id;
}

/**
 * The overworld's rift step: close the rifts whose time is up, then — on
 * the interval, in a world that allows rifts, with a living player in it
 * and room for another — maybe open one near a player. Never in a
 * dungeon world.
 */
export function spawnDungeonPortalsIfDue(opts: IDungeonPortalSiteOpts): void {
  const { state, config, livingPlayers } = opts;
  closeExpiredDungeonPortals(opts);
  if (state.dungeon || state.dungeon_portals !== "enabled" || livingPlayers.length === 0) {
    delete state.next_dungeon_portal_check_tick;
    return;
  }
  const interval: number = secondsToTicks(DUNGEON_PORTAL_SPAWN_INTERVAL_SECONDS, config.tickrate);
  if (typeof state.next_dungeon_portal_check_tick !== "number") {
    state.next_dungeon_portal_check_tick = state.server_tick + interval;
    return;
  }
  if (state.server_tick < state.next_dungeon_portal_check_tick) {
    return;
  }
  state.next_dungeon_portal_check_tick = state.server_tick + interval;
  const roll = opts.roll ?? Math.random;
  if (
    Object.keys(state.dungeon_portal_sites).length >= MAX_OPEN_DUNGEON_PORTALS ||
    roll() >= DUNGEON_PORTAL_SPAWN_CHANCE
  ) {
    return;
  }
  const plan: IDungeonGatePlan | null = findDungeonPortalSpot(
    state,
    config.chunk_size,
    livingPlayers,
    roll,
  );
  if (plan) {
    openDungeonPortalSite(opts, plan);
  }
}
