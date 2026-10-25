import { describe, expect, test } from "bun:test";
import {
  BoxGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Scene,
  SphereGeometry,
  type WebGLRenderer,
} from "three";
import useAppliedShadowsStore from "@/stores/useAppliedShadowsStore";
import { applySceneShadows, findSkyLights, SKY_LIGHT_TAG, withSceneShadows } from "./scene-shadows";
import {
  countShadowCasterRoots,
  isShadowCasterMesh,
  registerShadowCasterRoot,
  sweepShadowCasters,
} from "./shadow-casters";

function fakeRenderer(): WebGLRenderer {
  return { shadowMap: { enabled: false, needsUpdate: false } } as unknown as WebGLRenderer;
}

function sceneWithSkyLight(): { scene: Scene; light: DirectionalLight } {
  const scene = new Scene();
  const light = new DirectionalLight();
  light.userData[SKY_LIGHT_TAG] = true;
  scene.add(light, new DirectionalLight());
  return { scene, light };
}

describe("scene shadows", () => {
  test("finds the tagged sky light only", () => {
    const { scene, light } = sceneWithSkyLight();
    expect(findSkyLights(scene)).toEqual([light]);
  });

  test("switch the renderer's shadow map and the sky light together, and tell the canvas", () => {
    const gl = fakeRenderer();
    const { scene, light } = sceneWithSkyLight();
    applySceneShadows(gl, scene, true);
    expect(gl.shadowMap.enabled).toBe(true);
    expect(light.castShadow).toBe(true);
    expect(useAppliedShadowsStore.getState().applied).toBe(true);
    applySceneShadows(gl, scene, false);
    expect(gl.shadowMap.enabled).toBe(false);
    expect(light.castShadow).toBe(false);
    expect(useAppliedShadowsStore.getState().applied).toBe(false);
  });

  test("compile for the other choice, then switch back", () => {
    const gl = fakeRenderer();
    const { scene, light } = sceneWithSkyLight();
    const seen = withSceneShadows(gl, scene, true, () => [gl.shadowMap.enabled, light.castShadow]);
    expect(seen).toEqual([true, true]);
    expect(gl.shadowMap.enabled).toBe(false);
    expect(light.castShadow).toBe(false);
    expect(() =>
      withSceneShadows(gl, scene, true, () => {
        throw new Error("compile failed");
      }),
    ).toThrow();
    expect(gl.shadowMap.enabled).toBe(false);
    expect(light.castShadow).toBe(false);
  });
});

describe("shadow casters", () => {
  test("solid lit meshes cast; glowing, see-through, tiny and opted-out ones do not", () => {
    const solid = new Mesh(new BoxGeometry(0.5, 0.5, 0.5), new MeshStandardMaterial());
    const glow = new Mesh(new BoxGeometry(0.5, 0.5, 0.5), new MeshBasicMaterial());
    const glass = new Mesh(new BoxGeometry(0.5, 0.5, 0.5), new MeshStandardMaterial({ transparent: true }));
    const speck = new Mesh(new SphereGeometry(0.02), new MeshStandardMaterial());
    const optedOut = new Mesh(new BoxGeometry(0.5, 0.5, 0.5), new MeshStandardMaterial());
    optedOut.userData.noShadow = true;
    expect(isShadowCasterMesh(solid)).toBe(true);
    expect(isShadowCasterMesh(glow)).toBe(false);
    expect(isShadowCasterMesh(glass)).toBe(false);
    expect(isShadowCasterMesh(speck)).toBe(false);
    expect(isShadowCasterMesh(optedOut)).toBe(false);
  });

  test("a sweep flags the registered roots' meshes, casting only when asked", () => {
    const root = new Group();
    const body = new Mesh(new BoxGeometry(0.5, 1, 0.3), new MeshStandardMaterial());
    root.add(body);
    const unregister = registerShadowCasterRoot(root);
    expect(countShadowCasterRoots()).toBeGreaterThan(0);
    sweepShadowCasters(true);
    expect(body.castShadow).toBe(true);
    expect(body.receiveShadow).toBe(true);
    sweepShadowCasters(false);
    expect(body.castShadow).toBe(false);
    expect(body.receiveShadow).toBe(true);
    unregister();
    body.castShadow = false;
    sweepShadowCasters(true);
    expect(body.castShadow).toBe(false);
  });
});
