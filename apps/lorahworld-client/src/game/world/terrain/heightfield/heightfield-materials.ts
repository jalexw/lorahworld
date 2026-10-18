// heightfield-materials.ts
//
// The materials smooth terrain is drawn with: one per terrain type, shared
// by every tile (so a world of tiles compiles one shader per material, not
// one per tile), textured like the flat tiles in world space.

import { MeshStandardMaterial } from "three";
import type { TerrainType } from "@lorahworld/common/Terrain";
import { getTerrainTexture } from "../../textures/texture-factory";
import { TERRAIN_SURFACE_TINT } from "../terrain-colors";

const materials = new Map<TerrainType, MeshStandardMaterial>();

export function getHeightfieldMaterial(terrain_type: TerrainType): MeshStandardMaterial {
  let material = materials.get(terrain_type);
  if (!material) {
    material = new MeshStandardMaterial({
      color: TERRAIN_SURFACE_TINT,
      map: getTerrainTexture(terrain_type),
      roughness: 0.95,
    });
    materials.set(terrain_type, material);
  }
  return material;
}

let iceMaterial: MeshStandardMaterial | null = null;

/** Frozen water: the ice texture, a little glossy. */
export function getIceSheetMaterial(): MeshStandardMaterial {
  iceMaterial ??= new MeshStandardMaterial({
    color: TERRAIN_SURFACE_TINT,
    map: getTerrainTexture("ICE"),
    roughness: 0.35,
    metalness: 0.05,
  });
  return iceMaterial;
}
