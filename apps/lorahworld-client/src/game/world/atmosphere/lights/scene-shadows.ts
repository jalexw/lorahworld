// scene-shadows.ts
//
// Turning the game scene's shadows on and off. three.js keys every lit
// shader on whether the renderer's shadow map is enabled *and* how many
// directional lights cast shadows, so the two always switch together —
// never one a frame before the other, which would compile a whole set of
// shaders for a frame. The sky light is found by its tag, like the point
// light pool's lights, so the shader warm-up can compile the scene for the
// other choice before switching (`withSceneShadows`).

import type { Light, Object3D, WebGLRenderer } from "three";
import useAppliedShadowsStore from "@/stores/useAppliedShadowsStore";

/** Set in the `userData` of the sky's directional light (`SceneLights`). */
export const SKY_LIGHT_TAG = "skyLight" as const;

/** The tagged sky lights in `scene`. */
export function findSkyLights(scene: Object3D): Light[] {
  const lights: Light[] = [];
  scene.traverse((object: Object3D): void => {
    if (object.userData[SKY_LIGHT_TAG] === true && (object as Light).isLight) {
      lights.push(object as Light);
    }
  });
  return lights;
}

/**
 * Have the sky lights redraw their shadow maps this frame even while too
 * dim to update them — so the shader warm-up's draws compile the shadow
 * pass's depth shaders too, whatever the time of day.
 */
export function requestSkyShadowRedraw(scene: Object3D): void {
  for (const light of findSkyLights(scene)) {
    if (light.castShadow && light.shadow) {
      light.shadow.needsUpdate = true;
    }
  }
}

/** Whether the renderer is set up to draw shadows. */
export function areSceneShadowsOn(gl: WebGLRenderer): boolean {
  return gl.shadowMap.enabled;
}

function setShadows(gl: WebGLRenderer, lights: readonly Light[], on: boolean): void {
  gl.shadowMap.enabled = on;
  gl.shadowMap.needsUpdate = true;
  for (const light of lights) {
    light.castShadow = on;
  }
}

/** Switch the scene's shadows for real (and tell the canvas, see the store). */
export function applySceneShadows(gl: WebGLRenderer, scene: Object3D, on: boolean): void {
  setShadows(gl, findSkyLights(scene), on);
  useAppliedShadowsStore.getState().setApplied(on);
}

/**
 * Run `fn` with the scene's shadows switched to `on` — for compiling the
 * shaders of a choice not yet shown — and switch them back after.
 */
export function withSceneShadows<T>(gl: WebGLRenderer, scene: Object3D, on: boolean, fn: () => T): T {
  const was: boolean = areSceneShadowsOn(gl);
  if (was === on) {
    return fn();
  }
  const lights: Light[] = findSkyLights(scene);
  const castWas: boolean[] = lights.map((light) => light.castShadow);
  setShadows(gl, lights, on);
  try {
    return fn();
  } finally {
    gl.shadowMap.enabled = was;
    gl.shadowMap.needsUpdate = true;
    lights.forEach((light, index) => {
      light.castShadow = castWas[index] ?? was;
    });
  }
}
