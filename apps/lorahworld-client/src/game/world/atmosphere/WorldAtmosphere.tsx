"use client";

// WorldAtmosphere.tsx
//
// Owns the game scene's sky, fog, lights and weather, driven by the current
// world's atmosphere. Every tick the server broadcasts a timeSync event
// carrying the world's own time (`world_time`), how long an in-game day
// lasts (`day_length`), the world's atmosphere type (`atmosphere`, fixed per
// world) and its live weather (`weather`). Every frame this resolves the look
// the shared registry prescribes for them and the client's view distance,
// and eases the shared atmosphere frame toward it
// (`advance-atmosphere-frame.ts`): the sky dome blends from a deep zenith to
// a pale horizon by day, glowing round the sun as it rises and sets, to
// near-black at night with the moon and stars out; fog closes in just before
// the streamed world ends, thickens into a morning mist at dawn, takes the
// mood of the ground underfoot and closes right in under water; the weather
// greys, dims, clouds over, rains, snows and storms. A weather change or a
// world swap fades rather than pops. Until the world's time is known (still
// connecting / not yet spawned) it shows a clear overworld day; the first
// look resolved from the world's clock replaces it outright, so a player
// joining at night does not watch the sky dim down from that placeholder.
//
// Everything drawn in the sky and everything that follows the weather reads
// the frame rather than the timeSync store: the sky dome, sun and stars
// here, the moon and shooting stars (`night-sky/`), the rain, clouds and
// lightning (`weather/`), the sun's lens flare (`lens-flare/`), the lights
// (`SceneLights`), and the birds, ambient life and ambience mounted
// elsewhere in the scene.

import { useMemo, useRef, type ReactElement } from "react";
import { Fog } from "three";
import { useFrame } from "@react-three/fiber";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import useServerTimeSync from "@/game/hooks/useServerTimeSync";
import useControlledPlayerWorldId from "@/game/hooks/useControlledPlayerWorldId";
import useRenderDistanceStore from "@/stores/useRenderDistanceStore";
import useUnderwaterStore from "@/stores/useUnderwaterStore";
import useGameServerConfigStore from "@/hooks/useGameServerConfigStore";
import { effectiveRenderDistance } from "@/lib/RenderDistance";
import { ATMOSPHERE_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import { terrainOnlySampler, terrainSurfaceTypeSampler } from "../terrain/terrain-only-sampler";
import { atmosphereFrame } from "./atmosphere-frame-instance";
import { advanceAtmosphereFrame, createAtmosphereFrameState } from "./advance-atmosphere-frame";
import SceneLights from "./SceneLights";
import SkyDomeRenderer from "./SkyDomeRenderer";
import SunRenderer from "./SunRenderer";
import StarsRenderer from "./StarsRenderer";
import NightSky from "./night-sky/NightSky";
import WeatherEffects from "./weather/WeatherEffects";
import LensFlare from "./lens-flare/LensFlare";
import { applyArrivalMist } from "@/game/world-arrival/arrival-mist";
import { getWorldArrivalLook } from "@/stores/useWorldArrivalStore";

/** How far the client sees right now: the streamed world's radius in world units. */
export function currentViewDistance(): number {
  const config = useGameServerConfigStore.getState().gameConfig;
  const chunks: number = effectiveRenderDistance(
    useRenderDistanceStore.getState().renderDistance,
    config?.client_max_render_distance,
  );
  return chunks * (config?.chunk_size ?? DefaultChunkSize);
}

function WorldAtmosphere(): ReactElement {
  const timeSyncStoreRef = useServerTimeSync();
  const world = useControlledPlayerWorldId();
  // One Fog instance has its color and distances set in place every frame
  const fog = useMemo(
    () => new Fog(atmosphereFrame.fog_color, atmosphereFrame.fog_near, atmosphereFrame.fog_far),
    [],
  );
  const stateRef = useRef(createAtmosphereFrameState(atmosphereFrame));

  useFrame(({ scene, camera, clock }, delta) => {
    const time_sync =
      world && timeSyncStoreRef.current ? timeSyncStoreRef.current.getLatestEvent(world) : null;
    const { x, z } = camera.position;
    atmosphereFrame.camera_position.copy(camera.position);
    advanceAtmosphereFrame(atmosphereFrame, stateRef.current, {
      world: world ?? null,
      time_sync,
      view_distance: currentViewDistance(),
      camera_ground: terrainSurfaceTypeSampler()(x, z),
      camera_ground_height: terrainOnlySampler()(x, z),
      underwater: useUnderwaterStore.getState().underwater,
      delta,
      elapsed: clock.elapsedTime,
    });
    // Arriving in the world, it is first seen through a lifting mist
    applyArrivalMist(atmosphereFrame, getWorldArrivalLook().mist);

    scene.background = atmosphereFrame.fog_color;
    fog.color.copy(atmosphereFrame.fog_color);
    fog.near = atmosphereFrame.fog_near;
    fog.far = atmosphereFrame.fog_far;
    scene.fog = fog;
  }, ATMOSPHERE_FRAME_PRIORITY);

  return (
    <>
      <SceneLights />
      <SkyDomeRenderer />
      <StarsRenderer />
      <SunRenderer />
      <NightSky />
      <WeatherEffects />
      <LensFlare />
    </>
  );
}

export { WorldAtmosphere };
export default WorldAtmosphere;
