"use client";

// RainRenderer.tsx
//
// Falling rain: short streaks in a box round the camera, staying put in the
// world as the player walks through them (`precipitation-box.ts`), falling
// along the wind — slanting with it, more in a storm, when there are also
// more of them and they are longer and faster (`precipitation-look.ts`). The
// atmosphere frame's precipitation eases them in and out, its snow share
// hands them over to the snow, and they fade out quickly under a roof, in a
// cave or under water. All of it is uniforms and a draw range — nothing is
// rewritten per frame — and the whole object is hidden when nothing falls.

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Color, LineSegments } from "three";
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
  RAIN_MAX_STREAKS,
  RAIN_WIND_CARRY,
  resolveRainLook,
  type IRainLook,
} from "./precipitation-look";
import { createRainGeometry, createRainMaterial } from "./rain-material";

extend({ LineSegments });

/** The box of rain round the camera (world units). */
export const RAIN_BOX: IPrecipitationBox = { half_extent: 14, top: 18, bottom: -6 };
const RAIN_SEED = 0x9e3779b9 as const satisfies number;
const RAIN_COLOR = new Color("#b9cfe6");

interface IRainState {
  exposure: number;
  readonly drift: IVec3;
  readonly velocity: IVec3;
  readonly camera_wrap: IVec3;
  readonly look: IRainLook;
}

function RainRenderer(): ReactElement {
  const linesRef = useRef<LineSegments>(null);
  const geometry = useMemo(() => createRainGeometry(RAIN_MAX_STREAKS, RAIN_SEED), []);
  const material = useMemo(() => createRainMaterial(RAIN_BOX), []);
  const state = useMemo(
    (): IRainState => ({
      exposure: 1,
      drift: { x: 0, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      camera_wrap: { x: 0, y: 0, z: 0 },
      look: { count: 0, opacity: 0, streak_length: 0, fall_speed: 0 },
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

  useFrame(({ camera }, delta) => {
    const lines = linesRef.current;
    if (!lines) {
      return;
    }
    const frame = atmosphereFrame;
    state.exposure = easePrecipitationExposure(state.exposure, frame.sheltered, frame.underwater, delta);
    const look: IRainLook = resolveRainLook(frame.precipitation, frame.snow, state.exposure, state.look);
    if (look.count === 0) {
      lines.visible = false;
      return;
    }
    lines.visible = true;
    measurePerf("weather.rain", (): void => {
      const { wind } = frame;
      const carry: number = wind.speed * RAIN_WIND_CARRY;
      const velocity: IVec3 = state.velocity;
      velocity.x = wind.x * carry;
      velocity.y = -look.fall_speed;
      velocity.z = wind.z * carry;
      advancePrecipitationDrift(state.drift, velocity, delta, RAIN_BOX);
      wrapCameraToBox(camera.position, RAIN_BOX, state.camera_wrap);

      const u = material.uniforms;
      u.uDrift.value.set(state.drift.x, state.drift.y, state.drift.z);
      u.uCameraWrap.value.set(state.camera_wrap.x, state.camera_wrap.y, state.camera_wrap.z);
      // Each streak trails back up along its fall
      const speed: number = Math.hypot(velocity.x, velocity.y, velocity.z) || 1;
      const trail: number = look.streak_length / speed;
      u.uStreak.value.set(-velocity.x * trail, -velocity.y * trail, -velocity.z * trail);
      u.uColor.value
        .copy(RAIN_COLOR)
        .multiplyScalar(getPrecipitationLight(frame.ambient_intensity, frame.directional_intensity, frame.lightning_flash));
      u.uOpacity.value = look.opacity;
      geometry.setDrawRange(0, look.count * 2);
    });
  });

  return <lineSegments ref={linesRef} geometry={geometry} material={material} frustumCulled={false} visible={false} />;
}

export { RainRenderer };
export default RainRenderer;
