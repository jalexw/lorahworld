// water-material.ts
//
// The one water material every open-water mesh shares (its uniforms are
// updated once a frame by `WaterEffects`), created on first use.

import type { ShaderMaterial } from "three";
import { createWaterMaterial, type IWaterUniforms } from "./water-shader";

let material: (ShaderMaterial & { uniforms: IWaterUniforms }) | null = null;

export function getWaterMaterial(): ShaderMaterial & { uniforms: IWaterUniforms } {
  material ??= createWaterMaterial();
  return material;
}
