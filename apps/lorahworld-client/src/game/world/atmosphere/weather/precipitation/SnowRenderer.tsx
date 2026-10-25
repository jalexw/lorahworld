"use client";

// SnowRenderer.tsx
//
// Falling snow, where the atmosphere frame's snow share says the
// precipitation comes down as snow (over snowfields, ice and high peaks):
// slow flakes in a box round the camera that stay put in the world as the
// player walks through them, fluttering round their places and carried
// sideways by the wind — a blizzard in a storm (`precipitation-look.ts`).
// Rain crossfades into it and both fade out quickly under cover or under
// water. Uniforms and a draw range per frame, hidden when nothing falls.

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Color, Points } from "three";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { atmosphereFrame } from "../../atmosphere-frame-instance";
import {
  advancePrecipitationDrift,
  wrapCameraToBox,
  type IPrecipitationBox,
  type IVec3,
} from "./precipitation-box";
import {
  easePrecipitationExposure,
  getPrecipitationLight,
  resolveSnowLook,
  SNOW_FLAKE_SIZE,
  SNOW_MAX_FLAKES,
  SNOW_WIND_CARRY,
  type ISnowLook,
} from "./precipitation-look";
import { createSnowGeometry, createSnowMaterial } from "./snow-material";

extend({ Points });

/** The box of snow round the camera (world units). */
export const SNOW_BOX: IPrecipitationBox = { half_extent: 12, top: 12, bottom: -4 };
const SNOW_SEED = 0x2545f491 as const satisfies number;
const SNOW_COLOR = new Color("#f4f8ff");
/** How far a flake flutters round its place (world units). */
const SNOW_FLUTTER = 0.3 as const satisfies number;

interface ISnowState {
  exposure: number;
  readonly drift: IVec3;
  readonly velocity: IVec3;
  readonly camera_wrap: IVec3;
  readonly look: ISnowLook;
}

function SnowRenderer(): ReactElement {
  const pointsRef = useRef<Points>(null);
  const geometry = useMemo(() => createSnowGeometry(SNOW_MAX_FLAKES, SNOW_SEED), []);
  const material = useMemo(() => createSnowMaterial(SNOW_BOX), []);
  const state = useMemo(
    (): ISnowState => ({
      exposure: 1,
      drift: { x: 0, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      camera_wrap: { x: 0, y: 0, z: 0 },
      look: { count: 0, opacity: 0, fall_speed: 0 },
    }),
    [],
  );
  useEffect(
    () => (): void => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame(({ camera, clock, gl, size }, delta) => {
    const points = pointsRef.current;
    if (!points) {
      return;
    }
    const frame = atmosphereFrame;
    state.exposure = easePrecipitationExposure(state.exposure, frame.sheltered, frame.underwater, delta);
    const look: ISnowLook = resolveSnowLook(frame.precipitation, frame.snow, state.exposure, state.look);
    if (look.count === 0) {
      points.visible = false;
      return;
    }
    points.visible = true;
    measurePerf("weather.snow", (): void => {
      const { wind } = frame;
      const carry: number = wind.speed * SNOW_WIND_CARRY;
      const velocity: IVec3 = state.velocity;
      velocity.x = wind.x * carry;
      velocity.y = -look.fall_speed;
      velocity.z = wind.z * carry;
      advancePrecipitationDrift(state.drift, velocity, delta, SNOW_BOX);
      wrapCameraToBox(camera.position, SNOW_BOX, state.camera_wrap);

      const u = material.uniforms;
      u.uDrift.value.set(state.drift.x, state.drift.y, state.drift.z);
      u.uCameraWrap.value.set(state.camera_wrap.x, state.camera_wrap.y, state.camera_wrap.z);
      u.uTime.value = clock.elapsedTime;
      u.uFlakeSize.value = SNOW_FLAKE_SIZE;
      u.uFlutter.value = SNOW_FLUTTER;
      u.uViewportHalfHeight.value = size.height / 2;
      u.uPixelRatio.value = gl.getPixelRatio();
      u.uColor.value
        .copy(SNOW_COLOR)
        .multiplyScalar(getPrecipitationLight(frame.ambient_intensity, frame.directional_intensity, frame.lightning_flash));
      u.uOpacity.value = look.opacity;
      geometry.setDrawRange(0, look.count);
    });
  });

  return <points ref={pointsRef} geometry={geometry} material={material} frustumCulled={false} visible={false} />;
}

export { SnowRenderer };
export default SnowRenderer;
