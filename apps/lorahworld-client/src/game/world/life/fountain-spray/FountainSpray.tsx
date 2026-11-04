"use client";

// FountainSpray.tsx
//
// The water playing in each nearby fountain: drops thrown up from the jet
// arcing back into the bowl and the pool, drops sliding down the sheet
// spilling over the bowl's lip, and little splashes hopping off the pool.
// One `Points` object blended over the scene (not added: white added onto
// a bright noon would vanish), its drops tinted sunlit white-blue by day
// and moonlit blue at night, written each frame from the pure plume
// (`spray-plume.ts`) for the fountains the throttled selection picked
// (`spray-tracker.ts`). Hidden while no fountain is near, and under water.

import { useEffect, useMemo, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import type { Camera } from "three";
import useBlocksStore from "@/stores/useBlocksStore";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { atmosphereFrame } from "@/game/world/atmosphere/atmosphere-frame-instance";
import { renderWaterDropSprite } from "@/game/world/textures/life-sprites";
import { edgeFade } from "../shared/life-math";
import { commitLifePoints, writeLifePoint } from "../shared/life-points-buffer";
import { createLifePointsLayer, disposeLifePointsLayer } from "../shared/life-points-layer";
import { updateLifePointScale } from "../shared/life-points-material";
import {
  createSpraySample,
  JET_DROPS_PER_FOUNTAIN,
  sampleJetDrop,
  sampleSplash,
  sampleSpillDrop,
  SPILL_DROPS_PER_FOUNTAIN,
  SPLASHES_PER_FOUNTAIN,
  sprayShade,
  type ISpraySample,
} from "./spray-plume";
import { FOUNTAIN_SPRAY_VIEW_DISTANCE, MAX_FOUNTAIN_SPRAY_SOURCES } from "./fountain-sources";
import { createSprayTracker } from "./spray-tracker";

const DROPS_PER_FOUNTAIN: number = JET_DROPS_PER_FOUNTAIN + SPILL_DROPS_PER_FOUNTAIN + SPLASHES_PER_FOUNTAIN;
/** Room for the fountains picked and as many again still fading out. */
const MAX_DROPS: number = MAX_FOUNTAIN_SPRAY_SOURCES * 2 * DROPS_PER_FOUNTAIN;
/** The spray fades out over the last stretch of the view distance. */
const SPRAY_EDGE_FADE = 8;

export default function FountainSpray(): ReactElement {
  const layer = useMemo(
    () =>
      createLifePointsLayer(MAX_DROPS, {
        // A round drop, tinted; kept small on screen, so the spray stays
        // a sparkle of drops up close rather than blurry blobs
        sprite: renderWaterDropSprite(),
        additive: false,
        min_pixels: 1.5,
        max_pixels: 20,
      }),
    [],
  );
  useEffect(() => (): void => disposeLifePointsLayer(layer), [layer]);

  const frame = useMemo(() => {
    const tracker = createSprayTracker(measurePerf);
    const sample: ISpraySample = createSpraySample();
    const rgb: [number, number, number] = [0, 0, 0];
    const input = { camera: null as Camera | null, delta: 0, buffer_height: 0 };
    let drops = 0;
    const write = (shown: number): void => {
      const alpha: number = sample.alpha * shown;
      if (alpha >= 0.004 && drops < MAX_DROPS) {
        writeLifePoint(layer.buffer, drops++, sample.x, sample.y, sample.z, rgb[0], rgb[1], rgb[2], alpha, sample.size);
      }
    };
    const run = (): void => {
      const camera = input.camera;
      if (!camera) {
        return;
      }
      const { x: cx, y: cy, z: cz } = camera.position;
      tracker.update(useBlocksStore.getState().block_chunks, cx, cy, cz, input.delta);
      const fountains = tracker.sources.entries;
      if (fountains.length === 0 || atmosphereFrame.underwater) {
        layer.points.visible = false;
        return;
      }
      const time: number = atmosphereFrame.elapsed;
      const wind = atmosphereFrame.wind;
      sprayShade(atmosphereFrame.daylight, rgb);
      drops = 0;
      for (let f = 0; f < fountains.length; f++) {
        const { item: fountain, presence } = fountains[f]!;
        const distance: number = Math.hypot(fountain.x - cx, fountain.y - cy, fountain.z - cz);
        const shown: number = presence * edgeFade(distance, FOUNTAIN_SPRAY_VIEW_DISTANCE, SPRAY_EDGE_FADE);
        if (shown < 0.01) {
          continue;
        }
        for (let d = 0; d < JET_DROPS_PER_FOUNTAIN; d++) {
          sampleJetDrop(fountain, d, time, wind, sample);
          write(shown);
        }
        for (let d = 0; d < SPILL_DROPS_PER_FOUNTAIN; d++) {
          sampleSpillDrop(fountain, d, time, sample);
          write(shown);
        }
        for (let d = 0; d < SPLASHES_PER_FOUNTAIN; d++) {
          sampleSplash(fountain, d, time, sample);
          write(shown);
        }
      }
      commitLifePoints(layer.buffer, drops);
      layer.points.visible = drops > 0;
      updateLifePointScale(layer.material, input.buffer_height);
    };
    return { input, run };
  }, [layer]);

  useFrame(({ camera, gl }, delta): void => {
    frame.input.camera = camera;
    frame.input.delta = delta;
    frame.input.buffer_height = gl.domElement.height;
    measurePerf("life.spray", frame.run);
  });

  return <primitive object={layer.points} />;
}
