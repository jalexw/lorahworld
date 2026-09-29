// farm-block-appearance.ts
//
// How the farming blocks look (see @lorahworld/common/Farming), split out
// of block-appearance.ts: the `tilled_soil` shape — a thin slab of furrowed
// earth lying on the cell floor — and the `crop` shape — the same slab
// with a hash of four sprite planes rising from it, Minecraft-style, whose
// sprite follows the crop's growth stage — and the bee hive, a cube whose
// faces fill with honey stage by stage and whose honey glows once it is
// full. A growing block's *variant* is its growth stage (see
// block-instance-placement.ts), so each stage is its own instanced mesh.

import {
  BoxGeometry,
  BufferGeometry,
  Color,
  DoubleSide,
  MeshStandardMaterial,
  PlaneGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  BEE_HIVE_GROWTH_STAGES,
  BLOCK_SIZE,
  type BlockType,
} from "@lorahworld/common/Blocks";
import { getFarmBlockDefinition } from "@lorahworld/common/Farming";
import {
  getBeeHiveFaceTexture,
  getBlockFaceTexture,
  getCropSpriteTexture,
} from "../textures/texture-factory";
import type { BeeHiveFace } from "../textures/bee-hive-textures";

/** How thick the tilled soil lies on the ground (one texture pixel). */
export const TILLED_SOIL_HEIGHT = BLOCK_SIZE / 16;

/** How far in from the cell's edges the crop's sprite planes stand. */
const CROP_PLANE_INSET = BLOCK_SIZE / 4;

/** Geometry groups of the crop: the soil slab, then the stalk planes. */
export const CROP_SOIL_GROUP = 0;
export const CROP_STALK_GROUP = 1;

/** A full hive's honey glows this much (its honey mask as the emissive map). */
export const BEE_HIVE_FULL_HONEY_GLOW = 0.55 as const satisfies number;
/** A nearly full hive's honey glows faintly. */
export const BEE_HIVE_NEARLY_FULL_HONEY_GLOW = 0.2 as const satisfies number;

/** The furrowed slab, standing on the origin plane, inside the unit cell. */
function createSoilSlabGeometry(): BufferGeometry {
  const slab = new BoxGeometry(BLOCK_SIZE, TILLED_SOIL_HEIGHT, BLOCK_SIZE).toNonIndexed();
  slab.translate(0, TILLED_SOIL_HEIGHT / 2, 0);
  slab.clearGroups();
  return slab;
}

export function createTilledSoilGeometry(): BufferGeometry {
  const slab = createSoilSlabGeometry();
  slab.computeBoundingSphere();
  return slab;
}

/**
 * The crop: the soil slab (group 0) and four upright sprite planes in a
 * hash — two across x, two across z, each a quarter of a cell in from the
 * edges — rising from the slab to the top of the cell (group 1).
 */
export function createCropGeometry(): BufferGeometry {
  const height = BLOCK_SIZE - TILLED_SOIL_HEIGHT;
  const planes: BufferGeometry[] = [];
  for (const offset of [-CROP_PLANE_INSET, CROP_PLANE_INSET]) {
    const across_x = new PlaneGeometry(BLOCK_SIZE, height).toNonIndexed();
    across_x.translate(0, TILLED_SOIL_HEIGHT + height / 2, offset);
    planes.push(across_x);
    const across_z = new PlaneGeometry(BLOCK_SIZE, height).toNonIndexed();
    across_z.rotateY(Math.PI / 2);
    across_z.translate(offset, TILLED_SOIL_HEIGHT + height / 2, 0);
    planes.push(across_z);
  }
  const stalks = mergeGeometries(planes, false);
  const slab = createSoilSlabGeometry();
  if (!stalks) {
    throw new Error("Failed to merge crop stalk planes");
  }
  const merged = mergeGeometries([slab, stalks], true);
  if (!merged) {
    throw new Error("Failed to merge crop geometry groups");
  }
  [...planes, stalks, slab].forEach((part) => part.dispose());
  merged.computeBoundingSphere();
  return merged;
}

/** The furrowed earth of tilled soil (and of the soil under a crop). */
function createSoilMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: new Color("#FFFFFF"),
    map: getBlockFaceTexture("TILLED_SOIL", "top"),
    roughness: 1,
  });
}

/** The crop at a growth stage: its soil, then its stalks cut out of the sprite. */
function createCropMaterials(block_type: BlockType, stage: number): MeshStandardMaterial[] {
  const materials: MeshStandardMaterial[] = [];
  materials[CROP_SOIL_GROUP] = createSoilMaterial();
  materials[CROP_STALK_GROUP] = new MeshStandardMaterial({
    map: getCropSpriteTexture(block_type, stage),
    alphaTest: 0.5,
    transparent: false,
    side: DoubleSide,
    roughness: 1,
  });
  return materials;
}

/** How brightly a hive's honey glows at a fill stage (0 = not at all). */
export function beeHiveHoneyGlow(stage: number, last_stage: number): number {
  if (stage >= last_stage) {
    return BEE_HIVE_FULL_HONEY_GLOW;
  }
  return stage === last_stage - 1 ? BEE_HIVE_NEARLY_FULL_HONEY_GLOW : 0;
}

/**
 * The hive at a fill stage: one material per box face group (+x, -x, +y,
 * -y, +z, -z) — the entrance on +z — the honey glowing when it is nearly
 * or entirely full.
 */
function createBeeHiveMaterials(stage: number, last_stage: number): MeshStandardMaterial[] {
  const glow = beeHiveHoneyGlow(stage, last_stage);
  const made = new Map<BeeHiveFace, MeshStandardMaterial>();
  const face = (which: BeeHiveFace): MeshStandardMaterial => {
    let material = made.get(which);
    if (!material) {
      material = new MeshStandardMaterial({
        color: new Color("#FFFFFF"),
        map: getBeeHiveFaceTexture(which, stage),
        roughness: 0.85,
      });
      if (glow > 0) {
        material.emissive = new Color("#FFC24A");
        material.emissiveMap = getBeeHiveFaceTexture(which, stage, true);
        material.emissiveIntensity = glow;
      }
      made.set(which, material);
    }
    return material;
  };
  return [face("side"), face("side"), face("top"), face("bottom"), face("front"), face("side")];
}

/**
 * The material (set) of a farming block's variant (its growth stage), or
 * null for any other block type.
 */
export function createFarmBlockMaterial(
  block_type: BlockType,
  variant: number,
): MeshStandardMaterial | MeshStandardMaterial[] | null {
  if (block_type === "BEE_HIVE") {
    return createBeeHiveMaterials(variant, BEE_HIVE_GROWTH_STAGES - 1);
  }
  if (block_type === "TILLED_SOIL") {
    return createSoilMaterial();
  }
  if (getFarmBlockDefinition(block_type)?.kind === "crop") {
    return createCropMaterials(block_type, variant);
  }
  return null;
}
