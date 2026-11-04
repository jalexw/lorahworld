// fountain-block-appearance.ts
//
// How the water fountain looks (see the common package's
// fountain-block-types.ts), split out of block-appearance.ts: the
// `fountain` shape — a round basin of pale dressed stone filling the cell's
// floor, its rim rolled and lighter, a fluted pedestal rising from the
// middle of the basin to a little bowl, and a stone spout on top — with the
// water in a second geometry group: the pool in the basin, the pool in the
// bowl, the thin streams spilling over the bowl's lip into the basin, and
// the jet standing over the spout. Both groups are turned on a lathe, the
// stone painted by height (moss at its foot, a lighter lip), and stand on
// the cell floor inside the cell. The water gets its own clear, glossy,
// faintly self-lit material like the window's glass, so one instanced mesh
// draws a whole square of fountains; the spray thrown from the jet and the
// splashes are the fountain spray's (`../life/fountain-spray/`). The
// measurements, colours and lathe profiles are fountain-block-profile.ts'.

import {
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  LatheGeometry,
  MeshStandardMaterial,
  SphereGeometry,
  Vector2,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { paintGeometry, paintGeometryWith } from "./paint-geometry";
import {
  BASIN_PROFILE,
  FOUNTAIN_BOWL_HEIGHT,
  FOUNTAIN_BOWL_RADIUS,
  FOUNTAIN_JET_TOP,
  FOUNTAIN_POOL_HEIGHT,
  FOUNTAIN_POOL_RADIUS,
  FOUNTAIN_SEGMENTS,
  FOUNTAIN_SPILL_STREAMS,
  FOUNTAIN_SPILL_STREAM_ANGLE,
  FOUNTAIN_SPOUT_HEIGHT,
  FOUNTAIN_STONE_GROUP,
  FOUNTAIN_WATER_COLOR,
  FOUNTAIN_WATER_GROUP,
  FOUNTAIN_WATER_OPACITY,
  PEDESTAL_PROFILE,
  SPILL_PROFILE,
  SPOUT_PROFILE,
  fountainStoneColorAt,
} from "./fountain-block-profile";

// The measurements are the profile's; the spray and the tests read them here too
export * from "./fountain-block-profile";

/**
 * A shape turned on a lathe from a profile of (radius, height) points —
 * all the way round, or only `phi_length` of the way from `phi_start`.
 */
function lathe(
  profile: readonly (readonly [number, number])[],
  segments: number = FOUNTAIN_SEGMENTS,
  phi_start: number = 0,
  phi_length: number = Math.PI * 2,
): BufferGeometry {
  const geometry = new LatheGeometry(
    profile.map(([radius, height]) => new Vector2(radius, height)),
    segments,
    phi_start,
    phi_length,
  ).toNonIndexed();
  geometry.deleteAttribute("uv");
  return geometry;
}

function merge(parts: BufferGeometry[], what: string): BufferGeometry {
  const merged = mergeGeometries(parts, false);
  if (!merged) {
    throw new Error(`Failed to merge ${what} geometries`);
  }
  parts.forEach((part) => part.dispose());
  return merged;
}

/** A flat disc of water at `height`, `radius` round. */
function pool(radius: number, height: number): BufferGeometry {
  const disc = new CircleGeometry(radius, FOUNTAIN_SEGMENTS).toNonIndexed();
  disc.rotateX(-Math.PI / 2);
  disc.translate(0, height, 0);
  disc.deleteAttribute("uv");
  return paintGeometry(disc, FOUNTAIN_WATER_COLOR);
}

/** The jet: a slim column of water standing over the spout, thinning as it rises. */
function jet(): BufferGeometry {
  const column = new CylinderGeometry(0.008, 0.022, FOUNTAIN_JET_TOP - FOUNTAIN_SPOUT_HEIGHT, 8, 1, true).toNonIndexed();
  column.translate(0, (FOUNTAIN_SPOUT_HEIGHT + FOUNTAIN_JET_TOP) / 2, 0);
  column.deleteAttribute("uv");
  const crown = new SphereGeometry(0.03, 8, 6).toNonIndexed();
  crown.scale(1, 0.6, 1);
  crown.translate(0, FOUNTAIN_JET_TOP, 0);
  crown.deleteAttribute("uv");
  return merge([paintGeometry(column, FOUNTAIN_WATER_COLOR), paintGeometry(crown, FOUNTAIN_WATER_COLOR)], "fountain jet");
}

/**
 * The fountain: the stone ({@link FOUNTAIN_STONE_GROUP} — the basin, the
 * pedestal with its bowl, the spout) and the water
 * ({@link FOUNTAIN_WATER_GROUP} — the pools, the spill and the jet).
 */
export function createFountainGeometry(): BufferGeometry {
  const stone: BufferGeometry = merge(
    [BASIN_PROFILE, PEDESTAL_PROFILE, SPOUT_PROFILE].map((profile) =>
      paintGeometryWith(lathe(profile), fountainStoneColorAt),
    ),
    "fountain stone",
  );
  stone.computeVertexNormals();
  // Thin streams spilling over the bowl's lip, evenly round it
  const streams: BufferGeometry[] = Array.from({ length: FOUNTAIN_SPILL_STREAMS }, (_, i) =>
    paintGeometry(
      lathe(SPILL_PROFILE, 2, (i / FOUNTAIN_SPILL_STREAMS) * Math.PI * 2, FOUNTAIN_SPILL_STREAM_ANGLE),
      FOUNTAIN_WATER_COLOR,
    ),
  );
  const water: BufferGeometry = merge(
    [
      pool(FOUNTAIN_POOL_RADIUS, FOUNTAIN_POOL_HEIGHT),
      pool(FOUNTAIN_BOWL_RADIUS - 0.04, FOUNTAIN_BOWL_HEIGHT),
      ...streams,
      jet(),
    ],
    "fountain water",
  );
  water.computeVertexNormals();
  const merged = mergeGeometries([stone, water], true);
  if (!merged) {
    throw new Error("Failed to merge fountain geometry groups");
  }
  stone.dispose();
  water.dispose();
  merged.computeBoundingSphere();
  return merged;
}

/**
 * The fountain's materials, by geometry group: smooth-shaded vertex-coloured
 * stone, and clear, glossy water that glints a little of its own light and
 * never hides what stands behind it.
 */
export function createFountainMaterial(): MeshStandardMaterial[] {
  const materials: MeshStandardMaterial[] = [];
  materials[FOUNTAIN_STONE_GROUP] = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
  });
  materials[FOUNTAIN_WATER_GROUP] = new MeshStandardMaterial({
    color: new Color(FOUNTAIN_WATER_COLOR),
    emissive: new Color(FOUNTAIN_WATER_COLOR),
    emissiveIntensity: 0.12,
    transparent: true,
    opacity: FOUNTAIN_WATER_OPACITY,
    roughness: 0.06,
    metalness: 0.05,
    side: DoubleSide,
    depthWrite: false,
  });
  return materials;
}
