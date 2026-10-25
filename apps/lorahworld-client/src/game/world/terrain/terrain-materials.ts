// terrain-materials.ts
//
// The materials terrain is drawn with, shared by every region of it (so a
// world of terrain compiles one shader per material setting, and a region
// mesh draws one group per material): sunlit surfaces — smooth heightfield
// ground, flat tiles and ramps alike — per terrain type, the darker,
// double-sided cliff faces per terrain type, and frozen water's ice. All
// textured in world space (see the geometry builders), and all patched for
// the weather when created — cloud shadows and wet ground
// (`terrain-weather-shading.ts`).

import { DoubleSide, MeshStandardMaterial } from "three";
import type { TerrainType } from "@lorahworld/common/Terrain";
import { getTerrainTexture } from "../textures/texture-factory";
import { CLIFF_FACE_TINT, TERRAIN_SURFACE_TINT } from "./terrain-colors";
import { applyTerrainWeatherShading, TERRAIN_WET_RESPONSE } from "./terrain-weather-shading";

/** Which material a stretch of terrain geometry is drawn with. */
export type TerrainMaterialKey = `surface:${TerrainType}` | `cliff:${TerrainType}`;

export function terrainSurfaceMaterialKey(terrain_type: TerrainType): TerrainMaterialKey {
  return `surface:${terrain_type}`;
}

export function terrainCliffMaterialKey(terrain_type: TerrainType): TerrainMaterialKey {
  return `cliff:${terrain_type}`;
}

const materials = new Map<TerrainMaterialKey, MeshStandardMaterial>();

export function getTerrainMaterial(key: TerrainMaterialKey): MeshStandardMaterial {
  let material = materials.get(key);
  if (!material) {
    const [kind, terrain_type] = key.split(":") as ["surface" | "cliff", TerrainType];
    material = new MeshStandardMaterial({
      // Cliff faces show the exposed layer darkened against the surfaces
      color: kind === "cliff" ? CLIFF_FACE_TINT : TERRAIN_SURFACE_TINT,
      map: getTerrainTexture(terrain_type),
      roughness: 0.95,
      ...(kind === "cliff" ? { side: DoubleSide } : {}),
    });
    applyTerrainWeatherShading(material, TERRAIN_WET_RESPONSE[terrain_type]);
    materials.set(key, material);
  }
  return material;
}

let iceMaterial: MeshStandardMaterial | null = null;

/** Frozen water: the ice texture, a little glossy (it takes cloud shadows, never the wet). */
export function getIceSheetMaterial(): MeshStandardMaterial {
  if (!iceMaterial) {
    iceMaterial = new MeshStandardMaterial({
      color: TERRAIN_SURFACE_TINT,
      map: getTerrainTexture("ICE"),
      roughness: 0.35,
      metalness: 0.05,
    });
    applyTerrainWeatherShading(iceMaterial, TERRAIN_WET_RESPONSE.ICE);
  }
  return iceMaterial;
}
