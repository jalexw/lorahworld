"use client";

// Butterflies.tsx
//
// Butterflies fluttering round the flowers near the player by day, wings
// beating, now and then settling on a flower head. Every wing is one
// instance of a single InstancedMesh (two per butterfly, one draw call for
// all), its matrix written each frame from the pure flight
// (`butterfly-flight.ts`); which flowers have one comes from the throttled,
// per-chunk host selection (`butterfly-tracker.ts`), read from the block
// store outside React so a block edit never re-renders this. Hidden — no
// selection done — while the conditions (`butterfly-conditions.ts`) keep
// them away.

import { useEffect, useMemo, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, Matrix4, type Camera } from "three";
import useBlocksStore from "@/stores/useBlocksStore";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { atmosphereFrame } from "@/game/world/atmosphere/atmosphere-frame-instance";
import { renderButterflyWingSprite } from "@/game/world/textures/life-sprites";
import { edgeFade } from "../shared/life-math";
import {
  commitLifeInstances,
  createLifeInstancedMesh,
  createLifeSpriteMaterial,
  disposeLifeSpriteMaterial,
} from "../shared/life-sprite-material";
import { butterflyStrength } from "./butterfly-conditions";
import { createButterflySample, sampleButterfly } from "./butterfly-flight";
import { BUTTERFLY_VIEW_DISTANCE, MAX_BUTTERFLIES } from "./butterfly-hosts";
import { createButterflyTracker } from "./butterfly-tracker";
import {
  createButterflyWingScratch,
  getButterflyWingGeometry,
  writeButterflyWingMatrices,
} from "./butterfly-wings";

/** Two wings each, for the butterflies picked and as many again still fading out. */
const MAX_WINGS: number = MAX_BUTTERFLIES * 2 * 2;
/** Butterflies fade out over the last stretch of the view distance. */
const BUTTERFLY_EDGE_FADE = 6;

export default function Butterflies(): ReactElement {
  const material = useMemo(() => createLifeSpriteMaterial(renderButterflyWingSprite()), []);
  const mesh = useMemo(
    () => createLifeInstancedMesh(getButterflyWingGeometry(), material, MAX_WINGS),
    [material],
  );
  useEffect(
    () => (): void => {
      mesh.dispose();
      disposeLifeSpriteMaterial(material);
    },
    [mesh, material],
  );

  const frame = useMemo(() => {
    const tracker = createButterflyTracker(measurePerf);
    const sample = createButterflySample();
    const scratch = createButterflyWingScratch();
    const right = new Matrix4();
    const left = new Matrix4();
    const color = new Color();
    const input = { camera: null as Camera | null, delta: 0 };
    const run = (): void => {
      const camera = input.camera;
      if (!camera) {
        return;
      }
      const strength: number = butterflyStrength(atmosphereFrame);
      if (strength <= 0.001) {
        commitLifeInstances(mesh, 0);
        return;
      }
      const { x: cx, y: cy, z: cz } = camera.position;
      tracker.update(useBlocksStore.getState().block_chunks, cx, cy, cz, input.delta);
      const time: number = atmosphereFrame.elapsed;
      const hosts = tracker.hosts.entries;
      let count = 0;
      for (let i = 0; i < hosts.length && count + 1 < MAX_WINGS; i++) {
        const { item: host, presence } = hosts[i]!;
        sampleButterfly(host, time, sample);
        const across: number = Math.hypot(sample.x - cx, sample.z - cz);
        const size: number =
          presence * strength * edgeFade(across, BUTTERFLY_VIEW_DISTANCE, BUTTERFLY_EDGE_FADE);
        if (size < 0.02) {
          continue;
        }
        writeButterflyWingMatrices(sample, size, scratch, right, left);
        color.setRGB(host.color[0], host.color[1], host.color[2]);
        mesh.setMatrixAt(count, right);
        mesh.setColorAt(count++, color);
        mesh.setMatrixAt(count, left);
        mesh.setColorAt(count++, color);
      }
      commitLifeInstances(mesh, count);
    };
    return { input, run };
  }, [mesh]);

  useFrame(({ camera }, delta): void => {
    frame.input.camera = camera;
    frame.input.delta = delta;
    measurePerf("life.butterflies", frame.run);
  });

  return <primitive object={mesh} />;
}
