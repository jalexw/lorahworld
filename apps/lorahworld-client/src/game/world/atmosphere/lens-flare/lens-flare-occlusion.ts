// lens-flare-occlusion.ts
//
// How much of the sun the camera can see, which is how strongly its lens
// flare shows: a flare is light scattering inside the lens, so it is drawn
// over everything — and must go out the moment a hill, a roof, a tree or a
// cloud comes between the eye and the sun. The sun's own sprite is hidden
// by the depth buffer; the flare cannot read that, so it asks the world
// instead: a few rays from the camera toward points across the sun's disc,
// each stopped by the terrain, by a block that would throw a shadow, or by
// a cloud cell. The share that get through is the sun's visibility, so the
// flare dims as the sun slides behind a roof's edge rather than blinking.
//
// Pure: the world's lookups are injected (`ILensFlareWorld`).

import { traceSolidBlocks, type Vec3 } from "@/lib/CameraRaycast";
import {
  CLOUD_BASE_HEIGHT,
  CLOUD_FADE_END,
  CLOUD_FADE_START,
  CLOUD_THICKNESS,
} from "../weather/clouds/cloud-layer";

/** How far toward the sun the rays look for something in the way, in world units. */
export const LENS_FLARE_RAY_REACH = 96 as const satisfies number;

/** The terrain is sampled along a ray in steps starting this long… */
const TERRAIN_MARCH_FIRST_STEP = 0.5 as const satisfies number;
/** …and growing by this share of the distance covered (far hills are broad). */
const TERRAIN_MARCH_GROWTH = 0.03 as const satisfies number;

/**
 * Where across the sun's disc each ray aims, in units of the disc's radius
 * (right, up): its middle and four points round it.
 */
export const SUN_SAMPLE_OFFSETS: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.7, 0],
  [-0.7, 0],
  [0, 0.7],
  [0, -0.7],
];

/** What can come between the camera and the sun. */
export interface ILensFlareWorld {
  /** Whether the lattice cell (x, y, z) holds a block that hides the sun. */
  isOccluderAt: (x: number, y: number, z: number) => boolean;
  /** The terrain's surface height at (x, z). */
  sampleTerrainHeight: (x: number, z: number) => number;
  /** Whether the cloud layer over world (x, z) is clouded. */
  isCloudedAt: (x: number, z: number) => boolean;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t: number = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Whether a unit ray dips under the terrain within `reach`. */
export function isRayUnderTerrain(
  origin: Vec3,
  direction: Vec3,
  reach: number,
  sampleTerrainHeight: ILensFlareWorld["sampleTerrainHeight"],
): boolean {
  for (let t = TERRAIN_MARCH_FIRST_STEP; t <= reach; t += TERRAIN_MARCH_FIRST_STEP + t * TERRAIN_MARCH_GROWTH) {
    const y: number = origin[1] + direction[1] * t;
    if (y < sampleTerrainHeight(origin[0] + direction[0] * t, origin[2] + direction[2] * t)) {
      return true;
    }
  }
  return false;
}

/**
 * How much of a cloud stands in a unit ray's way, in [0, 1]: 1 through a
 * clouded cell overhead, less as the clouds fade toward the horizon, 0
 * through a gap, from above the layer or looking down.
 */
export function cloudInTheWay(origin: Vec3, direction: Vec3, isCloudedAt: ILensFlareWorld["isCloudedAt"]): number {
  const layer: number = CLOUD_BASE_HEIGHT + CLOUD_THICKNESS / 2;
  if (direction[1] <= 1e-3 || origin[1] >= layer) {
    return 0;
  }
  const t: number = (layer - origin[1]) / direction[1];
  if (!isCloudedAt(origin[0] + direction[0] * t, origin[2] + direction[2] * t)) {
    return 0;
  }
  return 1 - smoothstep(CLOUD_FADE_START, CLOUD_FADE_END, t);
}

/**
 * How much light a unit ray from `origin` toward the sun lets through, in
 * [0, 1]: nothing behind terrain or a block, and what a cloud leaves.
 */
export function sunRayTransmittance(
  origin: Vec3,
  direction: Vec3,
  world: ILensFlareWorld,
  reach: number = LENS_FLARE_RAY_REACH,
): number {
  if (traceSolidBlocks(origin, direction, reach, world.isOccluderAt) !== null) {
    return 0;
  }
  if (isRayUnderTerrain(origin, direction, reach, world.sampleTerrainHeight)) {
    return 0;
  }
  return 1 - cloudInTheWay(origin, direction, world.isCloudedAt);
}

/**
 * The unit direction toward sample `index` of the sun's disc
 * (`SUN_SAMPLE_OFFSETS`), the disc `angular_radius` radians across its
 * radius round the unit vector `sun`. Written into `out`.
 */
export function sunSampleDirection(
  sun: Vec3,
  index: number,
  angular_radius: number,
  out: [number, number, number],
): [number, number, number] {
  const [offset_right, offset_up] = SUN_SAMPLE_OFFSETS[index % SUN_SAMPLE_OFFSETS.length]!;
  // A basis across the sky at the sun: right = sun × up (or × north when the sun is overhead)
  let rx: number = -sun[2];
  const ry: number = 0;
  let rz: number = sun[0];
  let length: number = Math.hypot(rx, rz);
  if (length < 1e-4) {
    rx = 1;
    rz = 0;
    length = 1;
  }
  rx /= length;
  rz /= length;
  // up = right × sun
  const ux: number = ry * sun[2] - rz * sun[1];
  const uy: number = rz * sun[0] - rx * sun[2];
  const uz: number = rx * sun[1] - ry * sun[0];
  const spread: number = Math.tan(angular_radius);
  const x: number = sun[0] + (rx * offset_right + ux * offset_up) * spread;
  const y: number = sun[1] + (ry * offset_right + uy * offset_up) * spread;
  const z: number = sun[2] + (rz * offset_right + uz * offset_up) * spread;
  const norm: number = Math.hypot(x, y, z) || 1;
  out[0] = x / norm;
  out[1] = y / norm;
  out[2] = z / norm;
  return out;
}
