"use client";

// FallingLeaves.tsx
//
// Autumn leaves tumbling down from the maples and aspens, and pink petals
// drifting from the cherry trees, carried on the wind — more of them when
// it gusts — to settle and fade on the ground. The leaves are one
// instanced mesh and the petals another, sharing one material over one
// sprite atlas; every particle's matrix and colour is written each frame
// from the leaf pool (`leaf-pool-step.ts`), fed by the throttled, per-chunk
// canopy selection (`leaf-tracker.ts`). Hidden when nothing is falling.

import { useEffect, useMemo, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, Matrix4, type Camera, type InstancedMesh } from "three";
import useBlocksStore from "@/stores/useBlocksStore";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { isOpenSkyAtmosphere } from "@lorahworld/common/Atmosphere";
import { atmosphereFrame } from "@/game/world/atmosphere/atmosphere-frame-instance";
import {
  FALLING_LEAF_ATLAS_U,
  FALLING_PETAL_ATLAS_U,
  renderFallingFoliageAtlas,
} from "@/game/world/textures/life-sprites";
import { loadedRestingHeightAt } from "../shared/resting-height";
import {
  commitLifeInstances,
  createLifeInstancedMesh,
  createLifeSpriteMaterial,
  disposeLifeSpriteMaterial,
} from "../shared/life-sprite-material";
import { LEAF_VIEW_DISTANCE, type ISelectedLeafEmitter } from "./leaf-emitters";
import { clearLeafPool, createLeafPool } from "./leaf-pool";
import { stepLeafPool, type ILeafStepInput } from "./leaf-pool-step";
import { createLeafPoseScratch, createLeafQuad, leafVisibility, writeLeafMatrix } from "./leaf-pose";
import { createLeafTracker } from "./leaf-tracker";

/** The most leaves and petals in the air (or on the ground) at once. */
export const MAX_FALLING_LEAVES = 256 as const satisfies number;
/** Leaves blown this far past the canopies' reach fade out, and are dropped at its end. */
const LEAF_FADE_WIDTH = 6;
const LEAF_KEEP_RADIUS: number = LEAF_VIEW_DISTANCE + LEAF_FADE_WIDTH;
const NO_EMITTERS: readonly ISelectedLeafEmitter[] = [];

export default function FallingLeaves(): ReactElement {
  const material = useMemo(() => createLifeSpriteMaterial(renderFallingFoliageAtlas()), []);
  const meshes = useMemo(
    () => ({
      leaves: createLifeInstancedMesh(
        createLeafQuad(FALLING_LEAF_ATLAS_U[0], FALLING_LEAF_ATLAS_U[1]),
        material,
        MAX_FALLING_LEAVES,
      ),
      petals: createLifeInstancedMesh(
        createLeafQuad(FALLING_PETAL_ATLAS_U[0], FALLING_PETAL_ATLAS_U[1]),
        material,
        MAX_FALLING_LEAVES,
      ),
    }),
    [material],
  );
  useEffect(
    () => (): void => {
      for (const mesh of [meshes.leaves, meshes.petals]) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      disposeLifeSpriteMaterial(material);
    },
    [meshes, material],
  );

  const frame = useMemo(() => {
    const tracker = createLeafTracker(measurePerf);
    const pool = createLeafPool(MAX_FALLING_LEAVES);
    const scratch = createLeafPoseScratch();
    const matrix = new Matrix4();
    const color = new Color();
    const step: { -readonly [K in keyof ILeafStepInput]: ILeafStepInput[K] } = {
      emitters: [],
      wind: atmosphereFrame.wind,
      delta: 0,
      camera_x: 0,
      camera_z: 0,
      keep_radius: LEAF_KEEP_RADIUS,
      groundAt: loadedRestingHeightAt,
    };
    const input = { camera: null as Camera | null, delta: 0 };
    let world_seed: number = atmosphereFrame.world_seed;
    const draw = (mesh: InstancedMesh, count: number, i: number, visibility: number): number => {
      writeLeafMatrix(pool, i, visibility, scratch, matrix);
      color.setRGB(pool.r[i]!, pool.g[i]!, pool.b[i]!);
      mesh.setMatrixAt(count, matrix);
      mesh.setColorAt(count, color);
      return count + 1;
    };
    const run = (): void => {
      const camera = input.camera;
      if (!camera) {
        return;
      }
      if (atmosphereFrame.world_seed !== world_seed) {
        // Another world: the leaves of the last one are not falling here
        world_seed = atmosphereFrame.world_seed;
        clearLeafPool(pool);
      }
      const { x: cx, y: cy, z: cz } = camera.position;
      const shown: boolean = isOpenSkyAtmosphere(atmosphereFrame.atmosphere) && !atmosphereFrame.underwater;
      step.emitters = shown ? tracker.update(useBlocksStore.getState().block_chunks, cx, cy, cz) : NO_EMITTERS;
      if (step.emitters.length === 0 && pool.live === 0) {
        commitLifeInstances(meshes.leaves, 0);
        commitLifeInstances(meshes.petals, 0);
        return;
      }
      step.wind = atmosphereFrame.wind;
      step.delta = Math.min(input.delta, 0.1);
      step.camera_x = cx;
      step.camera_z = cz;
      stepLeafPool(pool, step);
      let leaves = 0;
      let petals = 0;
      for (let i = 0; i < pool.capacity; i++) {
        if (pool.alive[i] === 0) {
          continue;
        }
        const visibility: number = shown
          ? leafVisibility(pool, i, cx, cz, LEAF_KEEP_RADIUS, LEAF_FADE_WIDTH)
          : 0;
        if (visibility < 0.02) {
          continue;
        }
        if (pool.petal[i] === 1) {
          petals = draw(meshes.petals, petals, i, visibility);
        } else {
          leaves = draw(meshes.leaves, leaves, i, visibility);
        }
      }
      commitLifeInstances(meshes.leaves, leaves);
      commitLifeInstances(meshes.petals, petals);
    };
    return { input, run };
  }, [meshes]);

  useFrame(({ camera }, delta): void => {
    frame.input.camera = camera;
    frame.input.delta = delta;
    measurePerf("life.leaves", frame.run);
  });

  return (
    <>
      <primitive object={meshes.leaves} />
      <primitive object={meshes.petals} />
    </>
  );
}
