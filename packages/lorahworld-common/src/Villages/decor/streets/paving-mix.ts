// paving-mix.ts
//
// What a cell of a village's streets is made of: the paving for how far
// out it lies, the borders between one paving and the next strewn rather
// than drawn, and patches of worn ground through it all — both read off a
// smooth noise, so the patches are puddles, not speckle. Pure.

import type { TerrainType } from "@/Terrain";
import { fractalValueNoise2d, type INoiseOctave } from "@/Terrain/ChunkTerrainGenerator/noise";
import type { IVillagePaving, IVillagePavingReach } from "./VillageStreetscape";

const PATCH_OCTAVES: readonly INoiseOctave[] = [
  { period: 5, amplitude: 2 },
  { period: 2, amplitude: 1 },
];
/** How far, as a share of the extent, the border between two pavings strays. */
const BORDER_STRAY = 0.18 as const satisfies number;
/** Salts the border's noise apart from the patches'. */
const BORDER_SALT = 0x51ed as const satisfies number;

/** A smooth, patchy noise in 0..1 over a village's cells. */
export function wearAt(seed: number, x: number, z: number): number {
  return fractalValueNoise2d(seed, x, z, PATCH_OCTAVES);
}

/** What a cell paved so is made of. */
export function pavingAt(paving: IVillagePaving, worn_ground: TerrainType, seed: number, x: number, z: number): TerrainType {
  return wearAt(seed, x, z) < paving.patch_below ? (paving.patch ?? worn_ground) : paving.base;
}

/** The paving of a cell a share of the extent out from the centre. */
export function pavingReachAt(
  reaches: readonly IVillagePavingReach[],
  share: number,
  seed: number,
  x: number,
  z: number,
): IVillagePaving {
  const strayed = share + (wearAt(seed + BORDER_SALT, x, z) - 0.5) * BORDER_STRAY;
  return reaches.find(({ reach }) => strayed <= reach) ?? reaches[reaches.length - 1]!;
}

/** What spills off a street's edge on to the ground beside it: what lies under its paving. */
export function spillOf(surface: TerrainType): TerrainType {
  return surface === "COBBLESTONE" ? "GRAVEL" : "DIRT";
}
