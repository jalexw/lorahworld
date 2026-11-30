// find-dungeon-portal-spot.ts
//
// Where a rift may tear open in an overworld: a spot in the ring between
// DUNGEON_PORTAL_SPAWN_MIN_RADIUS and _MAX_RADIUS around a random living
// player (inside the streamed chunks, so it can be seen and walked to), on
// level dry land — the arch's columns, the steps in and out of it and the
// spot a returning adventurer stands on all on one flat surface at a
// whole-block height (on smooth ground, gentle dry columns resting things
// within a block of each other, the arch set in the lowest), not water —
// with nothing built or growing in any of
// those cells (as high as the rift stands), clear of every player and of
// the other rifts — and never in or beside a village (the ground the
// caller's `TRiftGroundNear` refuses).

import type { ILorahworldServerGameState } from "../../game-state-schema";
import { getWorldBlock } from "@/Blocks/WorldBlockData";
import { blockCellCenter, type BlockCellPosition } from "@/Blocks/Block";
import {
  DUNGEON_PORTAL_PLACEMENT_ATTEMPTS,
  DUNGEON_PORTAL_SPAWN_MAX_RADIUS,
  DUNGEON_PORTAL_SPAWN_MIN_RADIUS,
} from "@/Dungeons/dungeon-constants";
import {
  DUNGEON_GATE_RIFT_HEIGHT,
  dungeonGateApproaches,
  dungeonGateArrivalColumns,
  dungeonGateFootprint,
  dungeonGateLayout,
  dungeonGateRiftMiddle,
  type IDungeonGatePlan,
} from "@/Dungeons/dungeon-gate";
import { surfaceAt, surfaceTerrainsNear } from "../../surface-terrain";
import { terrainRestingCellY } from "@/Terrain/resting-cell";
import type { TRiftColumnAllowed } from "../villages/village-rift-exclusion";

/**
 * The ground a rift may not take round a point (a village's, see
 * ../villages/village-rift-exclusion.ts), worked out for the columns within
 * `radius` of it. Omitted: anywhere level and clear will do.
 */
export type TRiftGroundNear = (x: number, z: number, radius: number) => TRiftColumnAllowed;

/**
 * How near a player a new rift may open, at the closest (to the rift's
 * middle), and how near another rift's anchor its anchor may be.
 */
const DUNGEON_PORTAL_CLEARANCE = 6 as const satisfies number;
/**
 * How many cells above the ground the steps in and out must be empty: as
 * many as the rift is tall, so whoever fits through it fits up to it.
 */
const DUNGEON_PORTAL_HEADROOM = DUNGEON_GATE_RIFT_HEIGHT;

const HEIGHT_EPSILON = 1e-6;

/**
 * The height every given column's terrain surface stands at, if they all
 * stand on one flat, dry surface at a whole-block height; null otherwise
 * (a slope, a ledge, water, ground not streamed).
 */
function levelDryGround(
  state: ILorahworldServerGameState,
  chunk_size: number,
  columns: readonly [number, number][],
): number | null {
  const xs = columns.map(([x]) => x);
  const zs = columns.map(([, z]) => z);
  const terrains = surfaceTerrainsNear(
    state,
    chunk_size,
    [Math.min(...xs), Math.min(...zs)],
    [Math.max(...xs) + 1, Math.max(...zs) + 1],
  );
  let level: number | null = null;
  let lowest_rest: number = Number.POSITIVE_INFINITY;
  let highest_rest: number = Number.NEGATIVE_INFINITY;
  let smooth: boolean = false;
  for (const [x, z] of columns) {
    const surface = surfaceAt(terrains, blockCellCenter(x), blockCellCenter(z));
    if (!surface || surface.terrain.terrain_type === "OCEAN") {
      return null;
    }
    if (surface.terrain.geometry_type === "heightfield") {
      // Smooth ground is never one flat height: every column must be level
      // and dry enough to rest something on, all within a block
      const rest: number | null = terrainRestingCellY(surface.terrain, x, z);
      if (rest === null) {
        return null;
      }
      smooth = true;
      lowest_rest = Math.min(lowest_rest, rest);
      highest_rest = Math.max(highest_rest, rest);
      continue;
    }
    lowest_rest = Math.min(lowest_rest, surface.height);
    highest_rest = Math.max(highest_rest, surface.height);
    if (level === null) {
      level = surface.height;
    } else if (Math.abs(surface.height - level) > HEIGHT_EPSILON) {
      return null;
    }
  }
  if (smooth) {
    if (
      highest_rest - lowest_rest > 1 + HEIGHT_EPSILON ||
      Math.abs(lowest_rest - Math.round(lowest_rest)) > HEIGHT_EPSILON
    ) {
      return null;
    }
    return Math.round(lowest_rest);
  }
  if (level === null || Math.abs(level - Math.round(level)) > HEIGHT_EPSILON) {
    return null;
  }
  return Math.round(level);
}

function isClearOfEverything(
  state: ILorahworldServerGameState,
  livingPlayers: readonly string[],
  plan: IDungeonGatePlan,
  player_clearance: number,
): boolean {
  for (const { cell } of dungeonGateLayout(plan)) {
    if (getWorldBlock(state.blocks, cell)) {
      return false;
    }
  }
  const y: number = plan.anchor[1];
  for (const [x, z] of [...dungeonGateApproaches(plan), ...dungeonGateArrivalColumns(plan)]) {
    for (let up = 0; up < DUNGEON_PORTAL_HEADROOM; up++) {
      const cell: BlockCellPosition = [x, y + up, z];
      if (getWorldBlock(state.blocks, cell)) {
        return false;
      }
    }
  }
  const [ax, az] = dungeonGateRiftMiddle(plan);
  for (const uid of livingPlayers) {
    const position = state.player_positions[uid]?.position;
    if (position && Math.hypot(position[0] - ax, position[2] - az) < player_clearance) {
      return false;
    }
  }
  for (const site of Object.values(state.dungeon_portal_sites)) {
    if (
      Math.hypot(site.anchor[0] - plan.anchor[0], site.anchor[2] - plan.anchor[2]) <
      DUNGEON_PORTAL_CLEARANCE
    ) {
      return false;
    }
  }
  return true;
}

/**
 * The arch's plan if a rift may open with its rift at column (x, z) spanning
 * `axis`: on level dry ground, clear of blocks, of the other rifts and of
 * every living player by `player_clearance`; null otherwise.
 */
export function planDungeonPortalAt(
  state: ILorahworldServerGameState,
  chunk_size: number,
  livingPlayers: readonly string[],
  x: number,
  z: number,
  axis: IDungeonGatePlan["axis"],
  player_clearance: number = DUNGEON_PORTAL_CLEARANCE,
  allowed: TRiftColumnAllowed = () => true,
): IDungeonGatePlan | null {
  const flat: IDungeonGatePlan = { anchor: [x, 0, z], axis };
  const columns = [
    ...dungeonGateFootprint(flat),
    ...dungeonGateApproaches(flat),
    ...dungeonGateArrivalColumns(flat),
  ];
  // Never in (or beside) a village
  if (!columns.every(([cx, cz]) => allowed(cx, cz))) {
    return null;
  }
  const level: number | null = levelDryGround(state, chunk_size, columns);
  if (level === null) {
    return null;
  }
  const plan: IDungeonGatePlan = { anchor: [x, level, z], axis };
  return isClearOfEverything(state, livingPlayers, plan, player_clearance) ? plan : null;
}

/**
 * How close to the player the middle of an admin's rift may open: just not
 * on top of them — the arch reaches two blocks either side of it.
 */
const ADMIN_DUNGEON_PORTAL_CLEARANCE = 3 as const satisfies number;
/** The rings of distances an admin's rift is tried at, nearest first. */
const ADMIN_DUNGEON_PORTAL_DISTANCES = [4, 5, 6, 7, 8, 10, 12] as const;
const ADMIN_DUNGEON_PORTAL_ANGLE_STEPS = 16 as const satisfies number;

/**
 * The nearest spot for a rift around a position — in front of the given
 * heading first, then round the compass, ring by ring — for an admin's
 * `/rift`; null when there is nowhere level and clear within reach.
 */
export function findDungeonPortalSpotNear(
  state: ILorahworldServerGameState,
  chunk_size: number,
  livingPlayers: readonly string[],
  position: readonly [number, number, number],
  facing_yaw: number = 0,
  groundNear?: TRiftGroundNear,
): IDungeonGatePlan | null {
  const allowed: TRiftColumnAllowed =
    groundNear?.(position[0], position[2], Math.max(...ADMIN_DUNGEON_PORTAL_DISTANCES) + 4) ?? (() => true);
  for (const distance of ADMIN_DUNGEON_PORTAL_DISTANCES) {
    for (let step = 0; step < ADMIN_DUNGEON_PORTAL_ANGLE_STEPS; step++) {
      // 0, +1, -1, +2, -2, ... steps either side of straight ahead
      const offset: number = step % 2 === 1 ? (step + 1) / 2 : -step / 2;
      const angle: number =
        facing_yaw + (offset * Math.PI * 2) / ADMIN_DUNGEON_PORTAL_ANGLE_STEPS;
      const x: number = Math.floor(position[0] + Math.sin(angle) * distance);
      const z: number = Math.floor(position[2] + Math.cos(angle) * distance);
      // Span the arch across the line of sight, so the rift faces the player
      const axis: IDungeonGatePlan["axis"] =
        Math.abs(Math.sin(angle)) > Math.abs(Math.cos(angle)) ? "z" : "x";
      const plan = planDungeonPortalAt(
        state,
        chunk_size,
        livingPlayers,
        x,
        z,
        axis,
        ADMIN_DUNGEON_PORTAL_CLEARANCE,
        allowed,
      );
      if (plan) {
        return plan;
      }
    }
  }
  return null;
}

/** A spot for a new rift's arch, and the player it was found near. */
export interface IDungeonPortalSpot {
  readonly plan: IDungeonGatePlan;
  /** Whom the rift opens near: its dungeon is rolled among those open to them. */
  readonly near_uid: string;
}

/**
 * A spot for a new rift's arch near one of the living players (picked at
 * random, attempt by attempt), or null when none of the attempts found one
 * (try again next time). `roll` is a random source in [0, 1), injectable
 * so tests can pin the spot.
 */
export function findDungeonPortalSpot(
  state: ILorahworldServerGameState,
  chunk_size: number,
  livingPlayers: readonly string[],
  roll: () => number = Math.random,
  groundNear?: TRiftGroundNear,
): IDungeonPortalSpot | null {
  if (livingPlayers.length === 0) {
    return null;
  }
  for (let attempt = 0; attempt < DUNGEON_PORTAL_PLACEMENT_ATTEMPTS; attempt++) {
    const uid: string | undefined = livingPlayers[Math.floor(roll() * livingPlayers.length)];
    const position = uid ? state.player_positions[uid]?.position : undefined;
    if (!uid || !position) {
      continue;
    }
    const angle: number = roll() * Math.PI * 2;
    const radius: number =
      DUNGEON_PORTAL_SPAWN_MIN_RADIUS +
      roll() * (DUNGEON_PORTAL_SPAWN_MAX_RADIUS - DUNGEON_PORTAL_SPAWN_MIN_RADIUS);
    const x: number = Math.floor(position[0] + Math.sin(angle) * radius);
    const z: number = Math.floor(position[2] + Math.cos(angle) * radius);
    const axis: IDungeonGatePlan["axis"] = roll() < 0.5 ? "x" : "z";
    const allowed: TRiftColumnAllowed = groundNear?.(x, z, 4) ?? (() => true);
    const plan = planDungeonPortalAt(state, chunk_size, livingPlayers, x, z, axis, DUNGEON_PORTAL_CLEARANCE, allowed);
    if (plan) {
      return { plan, near_uid: uid };
    }
  }
  return null;
}

export default findDungeonPortalSpot;
