"use client";

// CaveDust.tsx
//
// Faint dust motes hanging and drifting in the air of a cavern (the
// dungeons), glinting now and then as they catch the light. One `Points`
// object of dim additive specks written each frame from the pure dust
// field (`dust-motes.ts`); it fades in and out with the world's atmosphere
// and is hidden outside a cavern.

import { useEffect, useMemo, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import type { Camera } from "three";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { atmosphereFrame } from "@/game/world/atmosphere/atmosphere-frame-instance";
import { renderDustMoteSprite } from "@/game/world/textures/life-sprites";
import { linearRgb } from "../shared/life-colors";
import { easeToward } from "../shared/life-math";
import { commitLifePoints, writeLifePoint } from "../shared/life-points-buffer";
import { createLifePointsLayer, disposeLifePointsLayer } from "../shared/life-points-layer";
import { updateLifePointScale } from "../shared/life-points-material";
import { createDustField, createDustMoteSample, DUST_MOTE_COUNT, sampleDustMote } from "./dust-motes";

/** How bright the dust is at most: faint. */
const DUST_OPACITY = 0.6;
const DUST_COLOR = linearRgb("#dccdb0");
/** How fast the dust fades in or out when the atmosphere changes (per second). */
const DUST_FADE_PER_SECOND = 1.5;

/** Whether the dust belongs in the air the camera is in. */
function dustTarget(): number {
  return atmosphereFrame.atmosphere === "cavern" && !atmosphereFrame.underwater ? 1 : 0;
}

export default function CaveDust(): ReactElement {
  const layer = useMemo(
    () =>
      createLifePointsLayer(DUST_MOTE_COUNT, {
        sprite: renderDustMoteSprite(),
        additive: true,
        min_pixels: 1.5,
        max_pixels: 24,
      }),
    [],
  );
  useEffect(() => (): void => disposeLifePointsLayer(layer), [layer]);

  const frame = useMemo(() => {
    const field = createDustField();
    const sample = createDustMoteSample();
    const input = { camera: null as Camera | null, delta: 0, buffer_height: 0 };
    let strength = 0;
    const run = (): void => {
      const camera = input.camera;
      if (!camera) {
        return;
      }
      strength = easeToward(strength, dustTarget(), DUST_FADE_PER_SECOND, input.delta);
      if (strength < 0.01) {
        layer.points.visible = false;
        return;
      }
      const { x: cx, y: cy, z: cz } = camera.position;
      const time: number = atmosphereFrame.elapsed;
      let count = 0;
      for (let i = 0; i < field.count; i++) {
        sampleDustMote(field, i, time, cx, cy, cz, sample);
        const alpha: number = sample.alpha * strength * DUST_OPACITY;
        if (alpha < 0.004) {
          continue;
        }
        writeLifePoint(
          layer.buffer,
          count++,
          sample.x,
          sample.y,
          sample.z,
          DUST_COLOR[0],
          DUST_COLOR[1],
          DUST_COLOR[2],
          alpha,
          field.size[i]!,
        );
      }
      commitLifePoints(layer.buffer, count);
      layer.points.visible = count > 0;
      updateLifePointScale(layer.material, input.buffer_height);
    };
    return { input, run };
  }, [layer]);

  useFrame(({ camera, gl }, delta): void => {
    frame.input.camera = camera;
    frame.input.delta = delta;
    frame.input.buffer_height = gl.domElement.height;
    measurePerf("life.dust", frame.run);
  });

  return <primitive object={layer.points} />;
}
