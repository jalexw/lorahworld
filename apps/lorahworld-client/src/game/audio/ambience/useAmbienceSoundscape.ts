"use client";

// useAmbienceSoundscape.ts
//
// Runs the soundscape (`ambience-soundscape.ts`) on the render loop, after
// the atmosphere frame is resolved: nothing until the shared audio is
// running (the gesture unlock), then the bed is built once and stepped
// every frame from the atmosphere frame, the camera as the listener, and
// the loaded world (open water, the nearest campfire and fountain) as its probe. When
// the scene unmounts (leaving the game) the bed fades out and its nodes
// are disconnected once the last thunder has rolled away. A browser whose
// Web Audio throws (a missing node type) turns the soundscape off rather
// than the render loop. Reads `atmosphereFrame` and stores' `getState()`
// only — never re-renders React.

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import useBlocksStore from "@/stores/useBlocksStore";
import { atmosphereFrame } from "@/game/world/atmosphere/atmosphere-frame-instance";
import { terrainWaterSampler } from "@/game/world/terrain/terrain-only-sampler";
import { selectLoadedCampfireLights } from "@/game/world/blocks/campfire-lights";
import { selectLoadedFountainSources } from "@/game/world/life/fountain-spray/fountain-sources";
import { FOUNTAIN_EARSHOT } from "./campfire-proximity";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { getRunningGameAudio } from "../GameAudioPlayer";
import { disconnectAmbienceBed, releaseAmbienceBed } from "./ambience-bed";
import type { IAmbienceListener } from "./ambience-call-playback";
import {
  createAmbienceSoundscape,
  stepAmbienceSoundscape,
  type IAmbienceSoundscape,
  type IAmbienceWorldProbe,
} from "./ambience-soundscape";

/** How long after letting the bed go its nodes are disconnected (the longest thunder has rolled by then). */
const BED_DISCONNECT_DELAY_MS = 12_000;

/** Set when the audio graph threw: the soundscape stays off for the session. */
let soundscapeFailed = false;

const probe: IAmbienceWorldProbe = {
  waterSampler: terrainWaterSampler,
  nearestCampfire(x, y, z, out): boolean {
    const [nearest] = selectLoadedCampfireLights(useBlocksStore.getState().block_chunks, [x, y, z], 1);
    if (!nearest) {
      return false;
    }
    [out.x, out.y, out.z] = nearest.position;
    return true;
  },
  nearestFountain(x, y, z, out): boolean {
    const [nearest] = selectLoadedFountainSources(useBlocksStore.getState().block_chunks, [x, y, z], 1, FOUNTAIN_EARSHOT);
    if (!nearest) {
      return false;
    }
    // Heard from its basin, a little above the floor
    out.x = nearest.x;
    out.y = nearest.y + 0.5;
    out.z = nearest.z;
    return true;
  },
};

const listener: IAmbienceListener = { x: 0, y: 0, z: 0, right_x: 1, right_z: 0 };
const forward = new Vector3();
// The frame's arguments, so the measured step needs no closure per frame
const frameArgs: { scape: IAmbienceSoundscape | null; delta: number } = { scape: null, delta: 0 };

function stepMeasured(): void {
  if (frameArgs.scape) {
    stepAmbienceSoundscape(frameArgs.scape, atmosphereFrame, listener, probe, frameArgs.delta);
  }
}

function failSoundscape(error: unknown): void {
  soundscapeFailed = true;
  console.warn("The ambience soundscape is off: the browser's audio refused it.", error);
}

export default function useAmbienceSoundscape(): void {
  const scapeRef = useRef<IAmbienceSoundscape | null>(null);

  useEffect(
    () => (): void => {
      const scape = scapeRef.current;
      scapeRef.current = null;
      frameArgs.scape = null;
      if (scape) {
        releaseAmbienceBed(scape.bed, scape.output.context.currentTime);
        setTimeout(() => disconnectAmbienceBed(scape.bed), BED_DISCONNECT_DELAY_MS);
      }
    },
    [],
  );

  useFrame(({ camera }, delta) => {
    const output = soundscapeFailed ? null : getRunningGameAudio();
    if (!output) {
      return;
    }
    let scape = scapeRef.current;
    if (!scape || scape.output.context !== output.context) {
      try {
        scape = createAmbienceSoundscape(output);
      } catch (error) {
        failSoundscape(error);
        return;
      }
      scapeRef.current = scape;
    }
    listener.x = camera.position.x;
    listener.y = camera.position.y;
    listener.z = camera.position.z;
    camera.getWorldDirection(forward);
    const length: number = Math.hypot(forward.x, forward.z);
    if (length > 1e-3) {
      // The camera's right hand on the ground plane (looking down -z, right is +x)
      listener.right_x = -forward.z / length;
      listener.right_z = forward.x / length;
    }
    frameArgs.scape = scape;
    frameArgs.delta = delta;
    try {
      measurePerf("audio.ambience", stepMeasured);
    } catch (error) {
      failSoundscape(error);
    }
  });
}
