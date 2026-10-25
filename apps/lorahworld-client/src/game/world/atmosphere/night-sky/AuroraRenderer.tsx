"use client";

// AuroraRenderer.tsx
//
// The northern lights: shimmering green-to-violet curtains low over the
// northern horizon (`aurora-band.ts`, `aurora-material.ts`), on a band of
// the sky sphere that follows the camera. They come out on clear nights
// while the camera is over snow or ice — the cold underfoot eased so they
// rise and fade over a few seconds as the player walks on and off it — as
// lively as tonight's roll (`aurora-visibility.ts`). Hidden outright
// everywhere else, so it costs nothing away from the cold.

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Mesh } from "three";
import { atmosphereFrame } from "../atmosphere-frame-instance";
import { AURORA_RENDER_ORDER, SKY_DISTANCE } from "../sky-layer";
import { createAuroraBandGeometry } from "./aurora-band";
import { createAuroraMaterial } from "./aurora-material";
import { advanceAuroraColdness, getAuroraActivity, getAuroraVisibility } from "./aurora-visibility";

extend({ Mesh });

function AuroraRenderer(): ReactElement {
  const meshRef = useRef<Mesh>(null);
  const coldnessRef = useRef<number>(0);
  const geometry = useMemo(() => createAuroraBandGeometry(), []);
  const material = useMemo(() => createAuroraMaterial(), []);
  useEffect(
    () => (): void => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame(({ camera }, delta) => {
    const mesh = meshRef.current;
    if (!mesh) {
      return;
    }
    const frame = atmosphereFrame;
    coldnessRef.current = advanceAuroraColdness(
      coldnessRef.current,
      frame.has_world_clock ? frame.camera_ground : null,
      delta,
    );
    if (coldnessRef.current <= 0.005 || frame.star_visibility <= 0.005) {
      mesh.visible = false;
      return;
    }
    const visibility: number = getAuroraVisibility(
      frame.star_visibility,
      coldnessRef.current,
      frame.sky_occlusion,
      getAuroraActivity(frame.world_time_ms, frame.day_length_ms, frame.world_seed),
    );
    mesh.visible = visibility > 0.005;
    if (!mesh.visible) {
      return;
    }
    material.uniforms.uVisibility.value = visibility;
    material.uniforms.uTime.value = frame.elapsed;
    mesh.position.copy(camera.position);
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      scale={SKY_DISTANCE}
      renderOrder={AURORA_RENDER_ORDER}
      frustumCulled={false}
      visible={false}
    />
  );
}

export { AuroraRenderer };
export default AuroraRenderer;
