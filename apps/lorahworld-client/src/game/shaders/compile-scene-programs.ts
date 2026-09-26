// compile-scene-programs.ts
//
// The renderer-facing half of the shader warm-up: compile every material in
// the scene for each light setup the game can switch between, then make
// sure each resulting program is actually linked. `renderer.compile` only
// *requests* a link; drivers without parallel compile (and ANGLE's software
// renderer) do the work at the program's first use, which would otherwise
// land mid-game the first time a garrison or campfire is drawn — so the
// warm-up uses each program once itself, a few per frame.

import type { Camera, Object3D, Scene, WebGLProgram, WebGLRenderer } from "three";
import { POINT_LIGHT_POOL_LIGHT_TAG } from "@/game/world/lights/point-light-registry";
import { POINT_LIGHT_POOL_SIZES } from "@/game/world/lights/point-light-pool-activity";

interface IMaterialProperties {
  currentProgram?: WebGLProgram;
}

/** The point light pool's own lights in `scene`, in pool order (see `PointLightPool`). */
export function findPointLightPoolLights(scene: Object3D): Object3D[] {
  const lights: { light: Object3D; index: number }[] = [];
  scene.traverse((object: Object3D): void => {
    const index: unknown = object.userData[POINT_LIGHT_POOL_LIGHT_TAG];
    if (typeof index === "number") {
      lights.push({ light: object, index });
    }
  });
  return lights.sort((a, b) => a.index - b.index).map(({ light }) => light);
}

/**
 * Compile every material in `scene` (hidden objects included) at each size
 * the point light pool can take, leaving the pool's lights as they were.
 * Returns the programs compiled or reused.
 */
export function compileSceneForPointLightPool(
  gl: WebGLRenderer,
  scene: Scene,
  camera: Camera,
  sizes: readonly number[] = POINT_LIGHT_POOL_SIZES,
): Set<WebGLProgram> {
  const poolLights: Object3D[] = findPointLightPoolLights(scene);
  const wasVisible: boolean[] = poolLights.map((light) => light.visible);
  const programs = new Set<WebGLProgram>();
  try {
    for (const size of sizes) {
      poolLights.forEach((light, index) => {
        light.visible = index < size;
      });
      for (const material of gl.compile(scene, camera)) {
        // The renderer's per-material record holds the program it picked
        const program: WebGLProgram | undefined = (
          gl.properties.get(material) as IMaterialProperties | undefined
        )?.currentProgram;
        if (program) {
          programs.add(program);
        }
      }
    }
  } finally {
    poolLights.forEach((light, index) => {
      light.visible = wasVisible[index] ?? light.visible;
    });
  }
  return programs;
}

/** Whether the driver reports `program` compiled and linked (true when it cannot tell). */
export function isProgramReady(program: WebGLProgram): boolean {
  return (program as WebGLProgram & { isReady?: () => boolean }).isReady?.() !== false;
}

/**
 * Use the programs in `pending` the way the first draw would (link check and
 * uniform / attribute lookup), removing each one used, until `budgetMs` is
 * spent — always at least one. Returns how many were used.
 */
export function finishProgramLinks(
  pending: Set<WebGLProgram>,
  budgetMs: number,
  now: () => number = () => performance.now(),
): number {
  const start: number = now();
  let used = 0;
  for (const program of pending) {
    pending.delete(program);
    program.getUniforms();
    program.getAttributes();
    used += 1;
    if (now() - start >= budgetMs) {
      break;
    }
  }
  return used;
}
