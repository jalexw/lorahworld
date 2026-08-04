"use client";

// DayNightCycle.tsx
//
// Owns the game scene's sky and lights, driven by the current world's clock.
// Every tick the server broadcasts a timeSync event carrying the world's own
// time (`world_time`) and how long an in-game day lasts (`day_length`); from
// those this component derives how much daylight the world currently receives
// and blends the sky from daytime blue to a near-black night while dimming
// the ambient and directional lights to match. Until the world's time is
// known (still connecting / not yet spawned) it shows full daylight, which is
// what the scene rendered before it had a day/night cycle.

import { useMemo, useRef, type ReactElement } from "react";
import { Color, type AmbientLight, type DirectionalLight } from "three";
import { useFrame } from "@react-three/fiber";
import useServerTimeSync from "@/game/hooks/useServerTimeSync";
import useControlledPlayerWorldId from "@/game/hooks/useControlledPlayerWorldId";
import {
  getDaylightFactor,
  getWorldTimeOfDayPhase,
} from "@lorahworld/common/WorldTime";
import type { WorldTimeSyncEvent } from "@lorahworld/common/SocketEvents";

const DAY_SKY_COLOR = new Color("#87ceeb");
const NIGHT_SKY_COLOR = new Color("#04060f");

const DAY_AMBIENT_INTENSITY = 0.8 as const satisfies number;
const NIGHT_AMBIENT_INTENSITY = 0.15 as const satisfies number;
const DAY_DIRECTIONAL_INTENSITY = 1 as const satisfies number;
const NIGHT_DIRECTIONAL_INTENSITY = 0.08 as const satisfies number;

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

function DayNightCycle(): ReactElement {
  const timeSyncStoreRef = useServerTimeSync();
  const world = useControlledPlayerWorldId();
  const ambientRef = useRef<AmbientLight>(null);
  const directionalRef = useRef<DirectionalLight>(null);
  // One mutable Color reused as the scene background every frame.
  const skyColor = useMemo(() => DAY_SKY_COLOR.clone(), []);

  useFrame(({ scene }) => {
    let daylight: number = 1;
    const latestTimeSync: WorldTimeSyncEvent | null =
      world && timeSyncStoreRef.current
        ? timeSyncStoreRef.current.getLatestEvent(world)
        : null;
    if (latestTimeSync) {
      const phase: number = getWorldTimeOfDayPhase(
        latestTimeSync.world_time,
        latestTimeSync.day_length,
      );
      daylight = getDaylightFactor(phase);
    }

    skyColor.copy(NIGHT_SKY_COLOR).lerp(DAY_SKY_COLOR, daylight);
    scene.background = skyColor;

    if (ambientRef.current) {
      ambientRef.current.intensity = lerp(
        NIGHT_AMBIENT_INTENSITY,
        DAY_AMBIENT_INTENSITY,
        daylight,
      );
    }
    if (directionalRef.current) {
      directionalRef.current.intensity = lerp(
        NIGHT_DIRECTIONAL_INTENSITY,
        DAY_DIRECTIONAL_INTENSITY,
        daylight,
      );
    }
  });

  return (
    <>
      <ambientLight ref={ambientRef} intensity={DAY_AMBIENT_INTENSITY} />
      <directionalLight
        ref={directionalRef}
        position={[10, 10, 5]}
        intensity={DAY_DIRECTIONAL_INTENSITY}
      />
    </>
  );
}

export { DayNightCycle };
export default DayNightCycle;
