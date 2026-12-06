"use client";

// BloomEffect.tsx
//
// Bloom, while the game menu's Graphics → Bloom is on: bright things —
// lanterns and campfires at night, spells, the sun and the moon — glow
// into what is round them. Mounted inside the game canvas, it takes over
// the frame's render (the one `useFrame` above priority 0, see
// `frameLoopPriorities.ts`): it draws the scene to the canvas exactly as
// react-three-fiber would have, then runs the bloom's passes over the
// finished frame (`BloomPipeline.ts`). Unmounted with the setting off,
// react-three-fiber renders by itself again and nothing of this runs.

import { useEffect, useMemo, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import useGraphicsSettingsStore from "@/stores/useGraphicsSettingsStore";
import { RENDER_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { atmosphereFrame } from "@/game/world/atmosphere/atmosphere-frame-instance";
import { BloomPipeline } from "./BloomPipeline";
import { BLOOM_MIN_STRENGTH, createBloomLook, resolveBloomLook } from "./bloom-look";

function BloomRenderer(): null {
  const pipeline = useMemo(() => new BloomPipeline(), []);
  const look = useMemo(() => createBloomLook(), []);
  useEffect(() => (): void => pipeline.dispose(), [pipeline]);

  useFrame(({ gl, scene, camera }): void => {
    gl.render(scene, camera);
    resolveBloomLook(atmosphereFrame.daylight, look);
    if (look.strength >= BLOOM_MIN_STRENGTH) {
      measurePerf("render.bloom", (): void => pipeline.render(gl, look));
    }
  }, RENDER_FRAME_PRIORITY);

  return null;
}

function BloomEffect(): ReactElement | null {
  const enabled: boolean = useGraphicsSettingsStore((store) => store.bloom);
  return enabled ? <BloomRenderer /> : null;
}

export { BloomEffect };
export default BloomEffect;
