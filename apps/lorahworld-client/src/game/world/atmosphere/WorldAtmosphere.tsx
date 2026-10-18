"use client";

// WorldAtmosphere.tsx
//
// Owns the game scene's sky, fog, lights, sun and stars, driven by the
// current world's atmosphere. Every tick the server broadcasts a timeSync
// event carrying the world's own time (`world_time`), how long an in-game day
// lasts (`day_length`), the world's atmosphere type (`atmosphere`, fixed per
// world) and its live weather (`weather`). From those this component resolves
// the look the shared registry prescribes — an overworld blends its sky from
// daytime blue to near-black night, with the sun crossing it by day and stars
// out at night while the sky is clear, and greys over / dims / rains as the
// weather turns; a cavern is dark fog around the clock, with no sky to see a
// sun or stars in — and eases the scene toward it every frame so a weather
// change or a world swap fades in rather than popping. Until the world's time
// is known (still connecting / not yet spawned) it shows a clear overworld
// day, which is what the scene rendered before it had a day/night cycle; the
// first look resolved from the world's clock replaces it outright, so a
// player joining at night does not watch the sky dim down from that
// placeholder.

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
  NOON_PHASE,
} from "@lorahworld/common/WorldTime";
import {
  DEFAULT_ATMOSPHERE_TYPE_ID,
  resolveAtmosphereLook,
  type IResolvedAtmosphereLook,
} from "@lorahworld/common/Atmosphere";
import type { WorldTimeSyncEvent } from "@lorahworld/common/SocketEvents";
import RainRenderer from "./RainRenderer";
import SunRenderer from "./SunRenderer";
import StarsRenderer from "./StarsRenderer";
import { atmosphereBlendFactor, moveToward } from "./atmosphere-easing";
import { DIRECTIONAL_LIGHT_POSITION, sceneLighting } from "./scene-lighting";

/** Where fog is parked while an atmosphere has none, so it fades out rather than vanishing. */
const NO_FOG_NEAR = 400 as const satisfies number;
const NO_FOG_FAR = 1000 as const satisfies number;

/** The look shown before the world's first timeSync arrives. */
const CONNECTING_LOOK: IResolvedAtmosphereLook = resolveAtmosphereLook({
  atmosphere: DEFAULT_ATMOSPHERE_TYPE_ID,
  weather: "clear",
  daylight: 1,
});

/**
 * The time-of-day phase the sky is drawn at for the latest timeSync: the
 * world's own clock, or noon for the connecting placeholder's clear day.
 */
export function resolvePhaseForTimeSync(
  latestTimeSync: WorldTimeSyncEvent | null,
): number {
  if (!latestTimeSync) {
    return NOON_PHASE;
  }
  return getWorldTimeOfDayPhase(latestTimeSync.world_time, latestTimeSync.day_length);
}

/** Resolve what the scene should be showing for the latest timeSync, if any. */
export function resolveLookForTimeSync(
  latestTimeSync: WorldTimeSyncEvent | null,
): IResolvedAtmosphereLook {
  if (!latestTimeSync) {
    return CONNECTING_LOOK;
  }
  const phase: number = resolvePhaseForTimeSync(latestTimeSync);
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
  // Rain, the sun and the stars fade in and out instead of switching on and
  // off; the sun and stars are placed by the world's time of day.
  const rainIntensityRef = useRef<number>(0);
  const sunVisibilityRef = useRef<number>(CONNECTING_LOOK.sun_visibility);
  const starVisibilityRef = useRef<number>(CONNECTING_LOOK.star_visibility);
  const phaseRef = useRef<number>(NOON_PHASE);
  // Whether the scene has shown a look resolved from the world's clock yet;
  // until it has, it is still on the connecting placeholder.
  const hasShownWorldLookRef = useRef<boolean>(false);
  const targetColor = useMemo(() => new Color(), []);

  useFrame(({ scene }, delta) => {
    const latestTimeSync: WorldTimeSyncEvent | null =
      world && timeSyncStoreRef.current
        ? timeSyncStoreRef.current.getLatestEvent(world)
        : null;
    const look: IResolvedAtmosphereLook = resolveLookForTimeSync(latestTimeSync);
    phaseRef.current = resolvePhaseForTimeSync(latestTimeSync);
    const t: number = atmosphereBlendFactor(
      delta,
      latestTimeSync !== null && !hasShownWorldLookRef.current,
    );
    if (latestTimeSync) {
      hasShownWorldLookRef.current = true;
    }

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

    // Shared with the materials that light themselves (the water)
    sceneLighting.sky.copy(skyColor);
    sceneLighting.ambient = ambientRef.current?.intensity ?? sceneLighting.ambient;
    sceneLighting.directional = directionalRef.current?.intensity ?? sceneLighting.directional;

    rainIntensityRef.current = moveToward(
      rainIntensityRef.current,
      look.precipitation === "rain" ? 1 : 0,
      t,
    );
    sunVisibilityRef.current = moveToward(sunVisibilityRef.current, look.sun_visibility, t);
    starVisibilityRef.current = moveToward(starVisibilityRef.current, look.star_visibility, t);
  });

  return (
    <>
      <ambientLight
        ref={ambientRef}
        intensity={CONNECTING_LOOK.ambient_intensity}
      />
      <directionalLight
        ref={directionalRef}
        position={DIRECTIONAL_LIGHT_POSITION as [number, number, number]}
        intensity={CONNECTING_LOOK.directional_intensity}
      />
      <StarsRenderer phaseRef={phaseRef} visibilityRef={starVisibilityRef} />
      <SunRenderer phaseRef={phaseRef} visibilityRef={sunVisibilityRef} />
      <RainRenderer intensityRef={rainIntensityRef} />
    </>
  );
}

export { WorldAtmosphere };
export default WorldAtmosphere;
