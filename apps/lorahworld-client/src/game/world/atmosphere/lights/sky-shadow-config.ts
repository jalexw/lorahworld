// sky-shadow-config.ts
//
// The sky light's shadow set up for a quality: the shadow map's size, the
// orthographic frustum (the shadowed square round the focus, and deep
// enough for what stands between it and the light), and the biases that
// keep the terrain and the blocks from shadowing themselves in stripes
// ("acne") — a small depth bias, and a normal bias of a texel and a half,
// so it scales with how much ground a texel covers. None of this changes a
// shader: a new size only rebuilds the map.

import type { DirectionalLightShadow } from "three";
import { SHADOW_QUALITY_SETTINGS, type ShadowQuality } from "@/lib/GraphicsSettings";
import {
  SHADOW_CAMERA_FAR,
  SHADOW_CAMERA_NEAR,
  SHADOW_DEPTH_BIAS,
  SHADOW_NORMAL_BIAS_TEXELS,
} from "./shadow-frustum";

export function configureSkyShadow(shadow: DirectionalLightShadow, quality: ShadowQuality): void {
  const { map_size, extent } = SHADOW_QUALITY_SETTINGS[quality];
  if (shadow.mapSize.x !== map_size || shadow.mapSize.y !== map_size) {
    shadow.mapSize.set(map_size, map_size);
    // three.js only allocates the map once; a new size needs a new one
    shadow.map?.dispose();
    shadow.map = null;
  }
  const half: number = extent / 2;
  const camera = shadow.camera;
  camera.left = -half;
  camera.right = half;
  camera.top = half;
  camera.bottom = -half;
  camera.near = SHADOW_CAMERA_NEAR;
  camera.far = SHADOW_CAMERA_FAR;
  camera.updateProjectionMatrix();
  shadow.bias = SHADOW_DEPTH_BIAS;
  shadow.normalBias = SHADOW_NORMAL_BIAS_TEXELS * (extent / map_size);
  shadow.needsUpdate = true;
}
