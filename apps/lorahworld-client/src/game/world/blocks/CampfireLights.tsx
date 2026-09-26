"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import useBlocksStore from "@/stores/useBlocksStore";
import { CAMPFIRE_FLAME_COLOR } from "./block-colors";
import {
  campfireFlickerIntensity,
  CAMPFIRE_LIGHT_DISTANCE,
  CAMPFIRE_LIGHT_INTENSITY,
  selectCampfireLights,
  type ICampfireLightPlacement,
} from "./campfire-lights";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import PooledPointLight, {
  type IPointLightHandle,
} from "@/game/world/lights/PooledPointLight";

/** A deterministic flicker phase from a light's key. */
function phaseOf(key: string): number {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  return (hash & 0xffff) / 0xffff * Math.PI * 2;
}

function CampfireLight({ placement }: { placement: ICampfireLightPlacement }): ReactElement {
  const lightRef = useRef<IPointLightHandle | null>(null);
  const phase: number = phaseOf(placement.key);
  useFrame(({ clock }): void => {
    const light = lightRef.current;
    if (light) {
      light.intensity = campfireFlickerIntensity(clock.elapsedTime, phase);
    }
  });
  return (
    <PooledPointLight
      ref={lightRef}
      position={placement.position}
      color={CAMPFIRE_FLAME_COLOR}
      distance={CAMPFIRE_LIGHT_DISTANCE}
      intensity={CAMPFIRE_LIGHT_INTENSITY}
      decay={2}
    />
  );
}

/**
 * Flickering point lights over the nearest few campfires in the loaded
 * blocks (see `campfire-lights.ts` for the selection), so a goblin camp
 * glows at night. Re-selected whenever the block map changes, from where
 * the camera stood at that moment; the scene's point light pool then lends
 * its lights to whichever of them (and of the other glowing things) are
 * nearest the camera each frame.
 */
export default function CampfireLights(): ReactElement {
  const block_map = useBlocksStore((store) => store.block_map);
  const camera = useThree((state) => state.camera);
  const placements = useMemo(
    (): ICampfireLightPlacement[] =>
      measurePerf("blocks.campfireLights", () =>
        selectCampfireLights(Object.values(block_map), [
          camera.position.x,
          camera.position.y,
          camera.position.z,
        ]),
      ),
    [block_map, camera],
  );
  return (
    <>
      {placements.map((placement) => (
        <CampfireLight key={placement.key} placement={placement} />
      ))}
    </>
  );
}
