"use client";

// WorldAtmosphere.tsx
//
// Owns the game scene's sky, fog and lights, driven by the current world's
// atmosphere. Every tick the server broadcasts a timeSync event carrying the
// world's own time (`world_time`), how long an in-game day lasts
// (`day_length`), the world's atmosphere type (`atmosphere`, fixed per
// world) and its live weather (`weather`). From those this component
// resolves the look the shared registry prescribes — an overworld blends its
// sky from daytime blue to near-black night and greys over / dims / rains as
// the weather turns; a cavern is dark fog around the clock — and eases the
// scene toward it every frame so a weather change or a world swap fades in
// rather than popping. Until the world's time is known (still connecting /
// not yet spawned) it shows a clear overworld day, which is what the scene
// rendered before it had a day/night cycle.

import { useMemo, useRef, type ReactElement } from "react";
import {
  Color,
  Fog,
  SRGBColorSpace,
  type AmbientLight,
  type DirectionalLight,
} from "three";
import { useFrame } from "@react-three/fiber";
import useServerTimeSync from "@/game/hooks/useServerTimeSync";
import useControlledPlayerWorldId from "@/game/hooks/useControlledPlayerWorldId";
import {
  getDaylightFactor,
  getWorldTimeOfDayPhase,
} from "@lorahworld/common/WorldTime";
import {
  DEFAULT_ATMOSPHERE_TYPE_ID,
  resolveAtmosphereLook,
  type IResolvedAtmosphereLook,
} from "@lorahworld/common/Atmosphere";
import type { WorldTimeSyncEvent } from "@lorahworld/common/SocketEvents";
import RainRenderer from "./RainRenderer";

/**
 * How quickly the scene converges on the resolved look, as the fraction of
 * the remaining difference closed per second. Fast enough that the daylight
 * cycle (minutes long) tracks exactly; slow enough that a weather change or
 * a swap between worlds fades over a couple of seconds.
 */
const ATMOSPHERE_EASE_PER_SECOND = 1.5 as const satisfies number;

/** Where fog is parked while an atmosphere has none, so it fades out rather than vanishing. */
const NO_FOG_NEAR = 400 as const satisfies number;
const NO_FOG_FAR = 1000 as const satisfies number;

/**
 * Fraction of the remaining gap to close this frame for an exponential ease
 * (frame-rate independent).
 */
function easeFactor(delta_seconds: number): number {
  return 1 - Math.exp(-ATMOSPHERE_EASE_PER_SECOND * delta_seconds);
}

function moveToward(current: number, target: number, t: number): number {
  return current + (target - current) * t;
}

/** The look shown before the world's first timeSync arrives. */
const CONNECTING_LOOK: IResolvedAtmosphereLook = resolveAtmosphereLook({
  atmosphere: DEFAULT_ATMOSPHERE_TYPE_ID,
  weather: "clear",
  daylight: 1,
});

/** Resolve what the scene should be showing for the latest timeSync, if any. */
export function resolveLookForTimeSync(
  latestTimeSync: WorldTimeSyncEvent | null,
): IResolvedAtmosphereLook {
  if (!latestTimeSync) {
    return CONNECTING_LOOK;
  }
  const phase: number = getWorldTimeOfDayPhase(
    latestTimeSync.world_time,
    latestTimeSync.day_length,
  );
  return resolveAtmosphereLook({
    atmosphere: latestTimeSync.atmosphere,
    weather: latestTimeSync.weather,
    daylight: getDaylightFactor(phase),
  });
}

function WorldAtmosphere(): ReactElement {
  const timeSyncStoreRef = useServerTimeSync();
  const world = useControlledPlayerWorldId();
  const ambientRef = useRef<AmbientLight>(null);
  const directionalRef = useRef<DirectionalLight>(null);
  // Mutable scene objects reused every frame: the sky color doubles as the
  // fog color, and one Fog instance has its distances eased in place. The
  // registry's sky colors are sRGB (hex), so they are tagged as such — the
  // default setRGB reads its channels as linear working-space values, which
  // would wash the sky out to a paler shade than the registry names.
  const skyColor = useMemo(
    () => new Color().setRGB(...CONNECTING_LOOK.sky, SRGBColorSpace),
    [],
  );
  const fog = useMemo(
    () => new Fog(skyColor, NO_FOG_NEAR, NO_FOG_FAR),
    [skyColor],
  );
  // Rain fades in and out instead of switching on and off.
  const rainIntensityRef = useRef<number>(0);
  const targetColor = useMemo(() => new Color(), []);

  useFrame(({ scene }, delta) => {
    const latestTimeSync: WorldTimeSyncEvent | null =
      world && timeSyncStoreRef.current
        ? timeSyncStoreRef.current.getLatestEvent(world)
        : null;
    const look: IResolvedAtmosphereLook = resolveLookForTimeSync(latestTimeSync);
    const t: number = easeFactor(delta);

    targetColor.setRGB(...look.sky, SRGBColorSpace);
    skyColor.lerp(targetColor, t);
    scene.background = skyColor;

    fog.color = skyColor;
    fog.near = moveToward(fog.near, look.fog?.near ?? NO_FOG_NEAR, t);
    fog.far = moveToward(fog.far, look.fog?.far ?? NO_FOG_FAR, t);
    scene.fog = fog;

    if (ambientRef.current) {
      ambientRef.current.intensity = moveToward(
        ambientRef.current.intensity,
        look.ambient_intensity,
        t,
      );
    }
    if (directionalRef.current) {
      directionalRef.current.intensity = moveToward(
        directionalRef.current.intensity,
        look.directional_intensity,
        t,
      );
    }

    rainIntensityRef.current = moveToward(
      rainIntensityRef.current,
      look.precipitation === "rain" ? 1 : 0,
      t,
    );
  });

  return (
    <>
      <ambientLight
        ref={ambientRef}
        intensity={CONNECTING_LOOK.ambient_intensity}
      />
      <directionalLight
        ref={directionalRef}
        position={[10, 10, 5]}
        intensity={CONNECTING_LOOK.directional_intensity}
      />
      <RainRenderer intensityRef={rainIntensityRef} />
    </>
  );
}

export { WorldAtmosphere };
export default WorldAtmosphere;
