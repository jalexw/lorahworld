"use client";

// Fireflies.tsx
//
// Fireflies at dusk and through the night: soft yellow-green glows drifting
// low over the grass round the camera, thickest near water, blinking out of
// step. One `Points` object of additive glows (no lights: they only seem
// to shine), its points written each frame from the pure flight
// (`firefly-flight.ts`) over the firefly cells in range
// (`firefly-tracker.ts`); hidden — and no cell work done — while the
// conditions (`firefly-conditions.ts`) keep them away.

import { useEffect, useMemo, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import type { Camera } from "three";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { atmosphereFrame } from "@/game/world/atmosphere/atmosphere-frame-instance";
import { renderFireflyGlowSprite } from "@/game/world/textures/life-sprites";
import { linearRgb } from "../shared/life-colors";
import { edgeFade, smoothstep } from "../shared/life-math";
import { commitLifePoints, writeLifePoint } from "../shared/life-points-buffer";
import { createLifePointsLayer, disposeLifePointsLayer } from "../shared/life-points-layer";
import { updateLifePointScale } from "../shared/life-points-material";
import { fireflyStrength } from "./firefly-conditions";
import { createFireflySample, sampleFirefly } from "./firefly-flight";
import { createFireflyTracker, FIREFLY_EDGE_FADE, FIREFLY_RADIUS } from "./firefly-tracker";

/** The most fireflies drawn at once. */
export const MAX_FIREFLIES = 192 as const satisfies number;
/** A firefly's glow, world units across (its hot core is about a third of it). */
export const FIREFLY_SIZE = 0.32 as const satisfies number;

const COOL = linearRgb("#a4ff34");
const WARM = linearRgb("#f6e03e");

export default function Fireflies(): ReactElement {
  const layer = useMemo(
    () => createLifePointsLayer(MAX_FIREFLIES, { sprite: renderFireflyGlowSprite(), additive: true, min_pixels: 2 }),
    [],
  );
  useEffect(() => (): void => disposeLifePointsLayer(layer), [layer]);

  const frame = useMemo(() => {
    const tracker = createFireflyTracker(measurePerf);
    const sample = createFireflySample();
    const input = { camera: null as Camera | null, buffer_height: 0 };
    const { buffer, material, points } = layer;
    const run = (): void => {
      const camera = input.camera;
      if (!camera) {
        return;
      }
      const strength: number = fireflyStrength(atmosphereFrame);
      if (strength <= 0.001) {
        points.visible = false;
        return;
      }
      const { x: cx, y: cy, z: cz } = camera.position;
      const cells = tracker.update(cx, cz, atmosphereFrame.world_seed);
      const time: number = atmosphereFrame.elapsed;
      let count = 0;
      for (let c = 0; c < cells.length && count < MAX_FIREFLIES; c++) {
        const anchors = cells[c]!;
        for (let i = 0; i < anchors.length && count < MAX_FIREFLIES; i++) {
          const anchor = anchors[i]!;
          sampleFirefly(anchor, time, sample);
          const across: number = Math.hypot(sample.x - cx, sample.z - cz);
          const near: number = smoothstep(0.4, 1.4, Math.hypot(across, sample.y - cy));
          const alpha: number =
            sample.glow * strength * near * edgeFade(across, FIREFLY_RADIUS, FIREFLY_EDGE_FADE);
          if (alpha < 0.003) {
            continue;
          }
          const t: number = anchor.tint;
          writeLifePoint(
            buffer,
            count++,
            sample.x,
            sample.y,
            sample.z,
            COOL[0] + (WARM[0] - COOL[0]) * t,
            COOL[1] + (WARM[1] - COOL[1]) * t,
            COOL[2] + (WARM[2] - COOL[2]) * t,
            alpha,
            FIREFLY_SIZE,
          );
        }
      }
      commitLifePoints(buffer, count);
      points.visible = count > 0;
      updateLifePointScale(material, input.buffer_height);
    };
    return { input, run };
  }, [layer]);

  useFrame(({ camera, gl }): void => {
    frame.input.camera = camera;
    frame.input.buffer_height = gl.domElement.height;
    measurePerf("life.fireflies", frame.run);
  });

  return <primitive object={layer.points} />;
}
