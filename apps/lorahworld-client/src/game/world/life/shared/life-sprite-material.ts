// life-sprite-material.ts
//
// The material and instance colours of the ambient life drawn as little
// lit cut-out quads in one instanced mesh — butterfly wings, falling
// leaves and petals: a pixel sprite alpha-tested (no sorting, no halo),
// two-sided, lit by the scene like the plant sprites, tinted per instance.
// One program for all of them, compiled by the shader warm-up with the
// rest of the scene: the meshes are always mounted, and their instance
// colours exist from the start so the program they are compiled with is
// the one they draw with.

import {
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  MeshStandardMaterial,
  type BufferGeometry,
  type Material,
} from "three";
import { createPixelTexture } from "@/game/world/textures/texture-factory";
import type { IPixelImage } from "@/game/world/textures/pixel-textures";

export function createLifeSpriteMaterial(sprite: IPixelImage): MeshStandardMaterial {
  return new MeshStandardMaterial({
    map: createPixelTexture(sprite, { wrap: "clamp", mipmaps: false }),
    alphaTest: 0.5,
    transparent: false,
    side: DoubleSide,
    roughness: 1,
  });
}

export function disposeLifeSpriteMaterial(material: MeshStandardMaterial): void {
  material.map?.dispose();
  material.dispose();
}

/**
 * Give an instanced mesh its per-instance colours up front (white), as a
 * dynamic attribute — three only compiles instance colouring into the
 * program if the attribute is there when the mesh is first compiled.
 */
export function attachLifeInstanceColors(mesh: InstancedMesh, capacity: number): void {
  if (mesh.instanceColor && mesh.instanceColor.count >= capacity) {
    return;
  }
  const colors = new InstancedBufferAttribute(new Float32Array(capacity * 3).fill(1), 3);
  colors.setUsage(DynamicDrawUsage);
  mesh.instanceColor = colors;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
}

/**
 * An instanced mesh for a life effect: per-instance colours attached, none
 * drawn and hidden until the effect writes some, and never frustum-culled
 * (its instances move every frame; a bounding sphere computed once would
 * cull them wrongly, and a few dozen small quads cost nothing to draw).
 */
export function createLifeInstancedMesh(
  geometry: BufferGeometry,
  material: Material,
  capacity: number,
): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, capacity);
  attachLifeInstanceColors(mesh, capacity);
  mesh.count = 0;
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

/** Upload the first `count` instances' matrices and colours. */
export function commitLifeInstances(mesh: InstancedMesh, count: number): void {
  mesh.count = count;
  mesh.visible = count > 0;
  if (count === 0) {
    return;
  }
  mesh.instanceMatrix.clearUpdateRanges();
  mesh.instanceMatrix.addUpdateRange(0, count * 16);
  mesh.instanceMatrix.needsUpdate = true;
  const colors = mesh.instanceColor;
  if (colors) {
    colors.clearUpdateRanges();
    colors.addUpdateRange(0, count * 3);
    colors.needsUpdate = true;
  }
}
