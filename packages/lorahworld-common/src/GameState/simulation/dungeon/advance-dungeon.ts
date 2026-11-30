// advance-dungeon.ts
//
// The per-tick step of a dungeon world (a no-op anywhere else):
//
// 1. Preparing — once an adventurer is in the world, post the roster: every
//    monster of the dungeon's layout not yet slain is put on its tile as it
//    comes into the streamed world (its chunk loaded), at home there, with
//    its roster `dungeon_spawn_id`. A monster the world's mob spawning
//    setting keeps out (a peaceful dungeon) counts as slain at once.
// 2. Keeping count — a posted monster no longer in the world (killed, or
//    cleared away by an admin) is slain; every change is logged as the
//    dungeon's progress, for the server to save and the players' HUDs.
// 3. Opening the way out — once the dungeon's objective is met (the whole
//    roster slain, or just its bosses — see `@/Dungeons/objectives`) the
//    dungeon is cleared, and the exit rift's arch rises on the layout's exit tile,
//    leading back to the world the adventurers came from, with the
//    dungeon's hoard chest beside it (`dungeon-hoard-chest.ts`). A cleared
//    dungeon booted again puts its arch straight back up (the arch, like
//    every rift, is never persisted).

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type { ILogger } from "@/ILogger";
import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import { blockCellChunkId } from "@/Blocks/Block";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { isMobTemperamentAllowed } from "@/Combat/mob-spawn-pool";
import type { ServerMobState } from "@/Combat/ServerMobState";
import { hashStringToSeed } from "@/Terrain/ChunkTerrainGenerator/noise";
import type { DungeonState } from "@/Dungeons/DungeonState";
import {
  dungeonTileCentre,
  dungeonTileFloorCell,
  type DungeonTile,
  type IDungeonLayout,
  type IDungeonMonsterSpawn,
} from "@/Dungeons/DungeonLayout";
import { resolveDungeonLayout } from "@/Dungeons/resolve-dungeon-layout";
import {
  summarizeDungeonProgress,
  type IDungeonProgressSummary,
} from "@/Dungeons/dungeon-progress";
import { getDungeonTypeDefinition } from "@/Dungeons/dungeons/registry";
import {
  dungeonObjectiveTargets,
  getDungeonObjectiveDefinition,
  isDungeonObjectiveMet,
} from "@/Dungeons/objectives/registry";
import type { IDungeonGatePlan } from "@/Dungeons/dungeon-gate";
import { DUNGEON_EXIT_GATE_AXIS } from "@/Dungeons/parse-dungeon-map";
import { createSpawnedMob } from "../create-spawned-mob";
import type { IDungeonSimulationOptsBase } from "./dungeon-log";
import { isDungeonGateOpen, placeDungeonGate } from "./dungeon-gate-blocks";
import { placeDungeonHoardIfDue } from "./dungeon-hoard-chest";
import { creditDungeonClear } from "./dungeon-clears";
import { getPlayerGameModeDefinition } from "../apply-admin-set-game-mode";

export interface IAdvanceDungeonOpts extends IDungeonSimulationOptsBase {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  logger: ILogger;
  logBlockEdit: (entry: TBlockEditLogEntry) => void;
}

/** The layout of the dungeon a game state is in, or null outside dungeons. */
export function dungeonLayoutForState(
  state: Pick<ILorahworldServerGameState, "world" | "dungeon">,
): IDungeonLayout | null {
  if (!state.dungeon) {
    return null;
  }
  return resolveDungeonLayout(state.dungeon.dungeon_type_id, hashStringToSeed(state.world));
}

/** The exit rift's arch in a dungeon: on the exit tile, spanning x. */
export function dungeonExitGatePlan(layout: IDungeonLayout): IDungeonGatePlan {
  return { anchor: dungeonTileFloorCell(layout.exit), axis: DUNGEON_EXIT_GATE_AXIS };
}

function isTileStreamed(
  state: ILorahworldServerGameState,
  tile: DungeonTile,
  chunk_size: number,
): boolean {
  const [x, , z] = dungeonTileFloorCell(tile);
  return !!state.terrain.chunks[blockCellChunkId(x, z, chunk_size)];
}

function postMonster(
  state: ILorahworldServerGameState,
  spawn: IDungeonMonsterSpawn,
): void {
  const position = dungeonTileCentre(spawn.tile);
  const mob: ServerMobState = {
    ...createSpawnedMob({
      definition: getMobTypeDefinition(spawn.mob_type_id),
      position,
      facing_yaw: Math.random() * Math.PI * 2,
      server_tick: state.server_tick,
    }),
    home_position: position,
    dungeon_spawn_id: spawn.spawn_id,
  };
  state.mobs[mob.mob_id] = mob;
}

/** Post the roster's monsters that are due; true if any counted as slain. */
function postRoster(
  opts: IAdvanceDungeonOpts,
  dungeon: DungeonState,
  layout: IDungeonLayout,
): boolean {
  const { state, config } = opts;
  let slainNow = false;
  for (const spawn of layout.monsters) {
    if (
      dungeon.slain_spawn_ids.includes(spawn.spawn_id) ||
      dungeon.posted_spawn_ids.includes(spawn.spawn_id)
    ) {
      continue;
    }
    const temperament = getMobTypeDefinition(spawn.mob_type_id).temperament;
    if (!isMobTemperamentAllowed(state.mob_spawning, temperament)) {
      dungeon.slain_spawn_ids.push(spawn.spawn_id);
      slainNow = true;
      continue;
    }
    if (!isTileStreamed(state, spawn.tile, config.chunk_size)) {
      continue;
    }
    postMonster(state, spawn);
    dungeon.posted_spawn_ids.push(spawn.spawn_id);
  }
  return slainNow;
}

/** Count posted monsters that are gone as slain; true if any were. */
function countSlain(state: ILorahworldServerGameState, dungeon: DungeonState): boolean {
  const alive = new Set<number>();
  for (const mob of Object.values(state.mobs)) {
    if (mob.dungeon_spawn_id !== undefined) {
      alive.add(mob.dungeon_spawn_id);
    }
  }
  let slainNow = false;
  for (const spawn_id of dungeon.posted_spawn_ids) {
    if (!alive.has(spawn_id) && !dungeon.slain_spawn_ids.includes(spawn_id)) {
      dungeon.slain_spawn_ids.push(spawn_id);
      slainNow = true;
    }
  }
  return slainNow;
}

export function advanceDungeon(opts: IAdvanceDungeonOpts): void {
  const { state, config } = opts;
  const dungeon: DungeonState | undefined = state.dungeon;
  const layout: IDungeonLayout | null = dungeonLayoutForState(state);
  if (!dungeon || !layout) {
    return;
  }
  let changed = false;
  if (!dungeon.cleared && state.users.length > 0) {
    changed = postRoster(opts, dungeon, layout) || changed;
  }
  changed = countSlain(state, dungeon) || changed;
  const definition = getDungeonTypeDefinition(dungeon.dungeon_type_id);
  if (
    !dungeon.cleared &&
    isDungeonObjectiveMet(definition.objective, layout, dungeon.slain_spawn_ids)
  ) {
    dungeon.cleared = true;
    changed = true;
    const name: string = definition.display_name;
    const targets = dungeonObjectiveTargets(definition.objective, layout).map(
      (target) => target.mob_type_id,
    );
    opts.logger.log(`Dungeon '${state.world}' (${name}) has been cleared.`);
    opts.log({
      kind: "worldMessage",
      message: getDungeonObjectiveDefinition(definition.objective).describeCompletion(name, targets),
    });
    // Everyone in it has cleared it (and hears how far that takes them)
    creditDungeonClear(state, definition.dungeon_type_id, opts.log);
    opts.onDungeonCleared?.(
      state.users.filter((uid) => getPlayerGameModeDefinition(state, uid).interacts),
    );
  }
  if (changed) {
    opts.log({
      kind: "dungeonProgress",
      progress: {
        slain_spawn_ids: [...dungeon.slain_spawn_ids].sort((a, b) => a - b),
        cleared: dungeon.cleared,
      },
    });
  }
  if (dungeon.cleared) {
    const plan: IDungeonGatePlan = dungeonExitGatePlan(layout);
    if (
      isTileStreamed(state, layout.exit, config.chunk_size) &&
      !isDungeonGateOpen(state, plan, dungeon.return_world_id)
    ) {
      placeDungeonGate(state, config.chunk_size, plan, dungeon.return_world_id, opts.logBlockEdit);
    }
    placeDungeonHoardIfDue(state, config.chunk_size, layout, definition.hoard_loot, opts.logBlockEdit);
  }
}

export default advanceDungeon;

/** How far the dungeon a game state is in has been cleared; null outside dungeons. */
export function dungeonStatusForState(
  state: Pick<ILorahworldServerGameState, "world" | "dungeon">,
): IDungeonProgressSummary | null {
  return state.dungeon ? summarizeDungeonProgress(state.world, state.dungeon) : null;
}
