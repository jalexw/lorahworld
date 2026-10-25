"use client";

// CampfireSmoke.tsx
//
// A soft grey plume rising from each nearby campfire and leaning with the
// wind — paler by day, darker and firelit from below at night — and tiny
// embers popping up from the logs and winking out. The smoke is one
// `Points` object blended over the scene and the embers another added onto
// it (glowing, but no light of their own: the campfire already has one);
// both written each frame from the pure plume (`smoke-plume.ts`) for the
// fires the throttled selection picked (`smoke-tracker.ts`). Hidden while
// no campfire is near.

import { useEffect, useMemo, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import type { Camera } from "three";
import useBlocksStore from "@/stores/useBlocksStore";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { atmosphereFrame } from "@/game/world/atmosphere/atmosphere-frame-instance";
import { renderEmberSprite, renderSmokePuffSprite } from "@/game/world/textures/life-sprites";
import { edgeFade } from "../shared/life-math";
import { commitLifePoints, writeLifePoint } from "../shared/life-points-buffer";
import { createLifePointsLayer, disposeLifePointsLayer } from "../shared/life-points-layer";
import { updateLifePointScale } from "../shared/life-points-material";
import { createPlumeSample, EMBERS_PER_FIRE, sampleEmber, sampleSmokePuff, SMOKE_PUFFS_PER_FIRE } from "./smoke-plume";
import { emberShade, smokeDensity, smokeShade, type TMutableRgb } from "./smoke-shade";
import { MAX_SMOKE_SOURCES, SMOKE_VIEW_DISTANCE } from "./smoke-sources";
import { createSmokeTracker } from "./smoke-tracker";

/** Room for the fires picked and as many again still fading out. */
const MAX_PUFFS: number = MAX_SMOKE_SOURCES * 2 * SMOKE_PUFFS_PER_FIRE;
const MAX_EMBERS: number = MAX_SMOKE_SOURCES * 2 * EMBERS_PER_FIRE;
/** Plumes fade out over the last stretch of the view distance. */
const SMOKE_EDGE_FADE = 10;

export default function CampfireSmoke(): ReactElement {
  const layers = useMemo(
    () => ({
      smoke: createLifePointsLayer(MAX_PUFFS, {
        sprite: renderSmokePuffSprite(),
        additive: false,
        min_pixels: 2,
        max_pixels: 512,
      }),
      embers: createLifePointsLayer(MAX_EMBERS, {
        sprite: renderEmberSprite(),
        additive: true,
        min_pixels: 1.5,
        max_pixels: 64,
      }),
    }),
    [],
  );
  useEffect(
    () => (): void => {
      disposeLifePointsLayer(layers.smoke);
      disposeLifePointsLayer(layers.embers);
    },
    [layers],
  );

  const frame = useMemo(() => {
    const tracker = createSmokeTracker(measurePerf);
    const sample = createPlumeSample();
    const rgb: TMutableRgb = [0, 0, 0];
    const input = { camera: null as Camera | null, delta: 0, buffer_height: 0 };
    const { smoke, embers } = layers;
    const run = (): void => {
      const camera = input.camera;
      if (!camera) {
        return;
      }
      const { x: cx, y: cy, z: cz } = camera.position;
      tracker.update(useBlocksStore.getState().block_chunks, cx, cy, cz, input.delta);
      const fires = tracker.sources.entries;
      if (fires.length === 0 || atmosphereFrame.underwater) {
        smoke.points.visible = embers.points.visible = false;
        return;
      }
      const time: number = atmosphereFrame.elapsed;
      const wind = atmosphereFrame.wind;
      const density: number = smokeDensity(atmosphereFrame.precipitation);
      let puffs = 0;
      let sparks = 0;
      for (let f = 0; f < fires.length; f++) {
        const { item: fire, presence } = fires[f]!;
        const shown: number =
          presence * edgeFade(Math.hypot(fire.x - cx, fire.y - cy, fire.z - cz), SMOKE_VIEW_DISTANCE, SMOKE_EDGE_FADE);
        if (shown < 0.01) {
          continue;
        }
        for (let p = 0; p < SMOKE_PUFFS_PER_FIRE && puffs < MAX_PUFFS; p++) {
          sampleSmokePuff(fire, p, time, wind, sample);
          const alpha: number = Math.min(1, sample.alpha * shown * density);
          if (alpha < 0.004) {
            continue;
          }
          smokeShade(atmosphereFrame.daylight, sample.age_share, rgb);
          writeLifePoint(smoke.buffer, puffs++, sample.x, sample.y, sample.z, rgb[0], rgb[1], rgb[2], alpha, sample.size);
        }
        for (let e = 0; e < EMBERS_PER_FIRE && sparks < MAX_EMBERS; e++) {
          sampleEmber(fire, e, time, wind, sample);
          const alpha: number = sample.alpha * shown;
          if (alpha < 0.004) {
            continue;
          }
          emberShade(sample.age_share, rgb);
          writeLifePoint(embers.buffer, sparks++, sample.x, sample.y, sample.z, rgb[0], rgb[1], rgb[2], alpha, sample.size);
        }
      }
      commitLifePoints(smoke.buffer, puffs);
      commitLifePoints(embers.buffer, sparks);
      smoke.points.visible = puffs > 0;
      embers.points.visible = sparks > 0;
      updateLifePointScale(smoke.material, input.buffer_height);
      updateLifePointScale(embers.material, input.buffer_height);
    };
    return { input, run };
  }, [layers]);

  useFrame(({ camera, gl }, delta): void => {
    frame.input.camera = camera;
    frame.input.delta = delta;
    frame.input.buffer_height = gl.domElement.height;
    measurePerf("life.smoke", frame.run);
  });

  return (
    <>
      <primitive object={layers.smoke.points} />
      <primitive object={layers.embers.points} />
    </>
  );
}
