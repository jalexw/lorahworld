// block-material-weather.ts
//
// The hook `createBlockMaterial` calls on every material (set) it makes:
// each distinct material of it is patched for the weather with its own
// profile (a crop's soil and stalks differ; a cube's four sides are one
// instance, patched once).

import type { Material } from "three";
import type { BlockType } from "@lorahworld/common/Blocks";
import { blockWeatherProfile } from "./block-weather-profile";
import { applyBlockWeather } from "./block-weather-shader";

/** Patch a block type's material (set) for the weather, in place; returns it. */
export function withBlockWeather<M extends Material, T extends M | M[]>(material: T, block_type: BlockType): T {
  if (!Array.isArray(material)) {
    applyBlockWeather(material as M, blockWeatherProfile(block_type));
    return material;
  }
  const patched = new Set<M>();
  (material as M[]).forEach((entry: M, group: number): void => {
    if (!patched.has(entry)) {
      applyBlockWeather(entry, blockWeatherProfile(block_type, group));
      patched.add(entry);
    }
  });
  return material;
}
