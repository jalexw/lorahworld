// perch-groups.ts
//
// A group of birds down on the ground (or on a block): which kind it is
// (from the ground it landed on), what it stands on — the terrain, the
// water (a gull bobbing on the sea) or the top of a block column (a crow
// on a dead trunk, a songbird on a canopy, a gull on a battlement) — the
// landing flights it comes in on, and its take-off: scared up by a player,
// driven off by the weather, or leaving when its time is up. Once a group
// has taken off it stays gone for the rest of its slot. Pure (the terrain
// and the blocks are injected); allocates when a group lands or takes off.

import { getBlockTypeDefinition, isBirdNestBlockType, isLeafBlockType, type BlockType } from "@lorahworld/common/Blocks";
import { atmosphereHash01 } from "../../atmosphere/atmosphere-hash";
import { birdFloorAt, birdGroundAt, isWaterNear, type IBirdTerrainSamplers } from "../bird-ground";
import { pickBirdKind, type IBirdKindDefinition } from "../bird-kinds";
import { birdRestHeight } from "../model/bird-proportions";
import { createPerchedStance, perchedBirdStance, type IPerchedStance } from "./perched-stance";
import type { IPerchSpawn } from "./perch-spawns";
import { LANDING_SECONDS, type ITakeOffFlight } from "./take-off-flight";

/** How far a bird on the ground hops from its group's spot; on a block top, it keeps to the block. */
export const PERCH_HOP_RADIUS = 1.6 as const satisfies number;
export const BLOCK_PERCH_HOP_RADIUS = 0.28 as const satisfies number;
/** How far above the ground a block column is searched for a top to perch on. */
export const BLOCK_PERCH_SEARCH_HEIGHT = 12 as const satisfies number;

export type TBlockTypeAt = (x: number, y: number, z: number) => BlockType | undefined;

export interface IPerchGroup {
  readonly spawn: IPerchSpawn;
  readonly kind: IBirdKindDefinition;
  /** The top of the block column it perches on (its cell is checked as blocks change), or null on the ground. */
  readonly perch_top: { readonly x: number; readonly y: number; readonly z: number } | null;
  /** Bobbing on open water rather than hopping about. */
  readonly on_water: boolean;
  readonly hop_radius: number;
  /** How high a bird's middle sits over its footing (a swimming gull's lower, in the water). */
  readonly rest_height: number;
  /**
   * The floor under each bird's spot, kept per hop (`hop` is the hop it was
   * sampled for): a standing bird's footing is looked up once a hop, not
   * every frame.
   */
  readonly footing_cache?: { readonly hop: Float64Array; readonly floor: Float64Array };
  /** Each bird's landing flight onto its first spot. */
  readonly landings: readonly ITakeOffFlight[];
  /** When it took off (−Infinity: it never landed, someone was standing there), and each bird's flight away. */
  take_off: { readonly at: number; readonly flights: readonly ITakeOffFlight[] } | null;
}

/** Whether a bird may perch on top of a block of this type: anything solid, a canopy, a nest. */
export function isPerchBlock(block_type: BlockType): boolean {
  return getBlockTypeDefinition(block_type).solid || isLeafBlockType(block_type) || isBirdNestBlockType(block_type);
}

/** The top of the block column over a point to perch on, if one rises above the ground there. */
export function findBlockPerch(
  x: number,
  z: number,
  ground: number,
  blockAt: TBlockTypeAt,
): { x: number; y: number; z: number } | null {
  const cx: number = Math.floor(x);
  const cz: number = Math.floor(z);
  const floor_y: number = Math.floor(ground);
  for (let cy = floor_y + BLOCK_PERCH_SEARCH_HEIGHT; cy >= floor_y; cy--) {
    const block = blockAt(cx, cy, cz);
    if (block !== undefined) {
      return isPerchBlock(block) && blockAt(cx, cy + 1, cz) === undefined && cy + 1 > ground + 0.5
        ? { x: cx + 0.5, y: cy + 1, z: cz + 0.5 }
        : null;
    }
  }
  return null;
}

/** What a group stands on: all a bird's footing needs. */
export type TPerchFooting = Pick<
  IPerchGroup,
  "spawn" | "perch_top" | "on_water" | "hop_radius" | "rest_height" | "footing_cache"
>;

/** The floor under a bird of a group where it now is: live mid-hop, from the cache while it stands. */
function footingFloor(
  group: TPerchFooting,
  bird: number,
  stance: IPerchedStance,
  x: number,
  z: number,
  samplers: IBirdTerrainSamplers,
): number | null {
  const cache = group.footing_cache;
  if (stance.lift > 0 || !cache) {
    return birdFloorAt(samplers, x, z);
  }
  if (cache.hop[bird] === stance.hop) {
    return cache.floor[bird]!;
  }
  const floor: number | null = birdFloorAt(samplers, x, z);
  if (floor !== null) {
    cache.hop[bird] = stance.hop;
    cache.floor[bird] = floor;
  }
  return floor;
}

const SCRATCH_STANCE = createPerchedStance();

/**
 * Where a bird of a group stands at a moment (its footing included), into
 * `out`, its stance (heading, pecking, hopping) into `stance`; false off
 * the loaded terrain.
 */
export function perchedFooting(
  group: TPerchFooting,
  bird: number,
  time_s: number,
  samplers: IBirdTerrainSamplers,
  out: { x: number; y: number; z: number },
  stance: IPerchedStance = SCRATCH_STANCE,
): boolean {
  perchedBirdStance(group.spawn.seed, bird, time_s, group.hop_radius, stance);
  const top = group.perch_top;
  out.x = (top ? top.x : group.spawn.anchor_x) + stance.dx;
  out.z = (top ? top.z : group.spawn.anchor_z) + stance.dz;
  const floor: number | null = top ? top.y : footingFloor(group, bird, stance, out.x, out.z, samplers);
  if (floor === null) {
    return false;
  }
  out.y = floor + group.rest_height + (group.on_water ? 0 : stance.lift);
  return true;
}

/** Each bird's flight from where it stands at `at`, fleeing along (dir_x, dir_z). */
export function groupFlights(
  group: TPerchFooting,
  at: number,
  dir_x: number,
  dir_z: number,
  samplers: IBirdTerrainSamplers,
): ITakeOffFlight[] {
  const flights: ITakeOffFlight[] = [];
  const foot = { x: 0, y: 0, z: 0 };
  for (let bird = 0; bird < group.spawn.count; bird++) {
    if (perchedFooting(group, bird, at, samplers, foot)) {
      flights.push({
        from_x: foot.x,
        from_y: foot.y,
        from_z: foot.z,
        dir_x,
        dir_z,
        seed: atmosphereHash01(group.spawn.seed, bird, 9),
      });
    }
  }
  return flights;
}

/** A group landing for a spawn, or null where no perching kind comes down (undefined while the ground is unloaded). */
export function createPerchGroup(
  spawn: IPerchSpawn,
  samplers: IBirdTerrainSamplers,
  blockAt: TBlockTypeAt,
): IPerchGroup | null | undefined {
  const ground = birdGroundAt(samplers, spawn.anchor_x, spawn.anchor_z);
  if (ground === null) {
    return undefined;
  }
  const near_water: boolean = ground !== "water" && isWaterNear(samplers, spawn.anchor_x, spawn.anchor_z);
  const kind = pickBirdKind(ground, spawn.kind_roll, { activity: "day", near_water, perching: true });
  if (!kind) {
    return null;
  }
  const on_water: boolean = ground === "water";
  const perch_top = on_water
    ? null
    : findBlockPerch(spawn.anchor_x, spawn.anchor_z, samplers.ground(spawn.anchor_x, spawn.anchor_z), blockAt);
  const base: TPerchFooting & { kind: IBirdKindDefinition } = {
    spawn,
    kind,
    perch_top,
    on_water,
    hop_radius: perch_top ? BLOCK_PERCH_HOP_RADIUS : PERCH_HOP_RADIUS,
    rest_height: birdRestHeight(kind.look) * (on_water ? 0.4 : 1),
    footing_cache: {
      hop: new Float64Array(spawn.count).fill(Number.NaN),
      floor: new Float64Array(spawn.count),
    },
  };
  const angle: number = atmosphereHash01(spawn.seed, 0, 11) * Math.PI * 2;
  return {
    ...base,
    landings: groupFlights(base, spawn.start_s + LANDING_SECONDS, Math.cos(angle), Math.sin(angle), samplers),
    take_off: null,
  };
}
