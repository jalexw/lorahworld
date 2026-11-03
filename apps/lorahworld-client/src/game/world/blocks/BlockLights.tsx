"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import useBlocksStore from "@/stores/useBlocksStore";
import {
  blockLightIntensity,
  selectLoadedBlockLights,
  type IBlockLightPlacement,
} from "./block-lights";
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

function BlockLight({ placement }: { placement: IBlockLightPlacement }): ReactElement {
  const lightRef = useRef<IPointLightHandle | null>(null);
  const phase: number = phaseOf(placement.key);
  const { profile } = placement;
  useFrame(({ clock }): void => {
    const light = lightRef.current;
    if (light) {
      light.intensity = blockLightIntensity(clock.elapsedTime, phase, profile);
    }
  });
  return (
    <PooledPointLight
      ref={lightRef}
      position={placement.position}
      color={profile.color}
      distance={profile.distance}
      intensity={profile.intensity}
      decay={2}
    />
  );
}

/**
 * Point lights over the nearest few glowing blocks in the loaded blocks —
 * campfires and lanterns (see `block-lights.ts` for which blocks glow and
 * the selection) — so a goblin camp blazes and a cottage's lanterns glow
 * at night. Re-selected whenever the blocks change — from the glowing
 * blocks each chunk was filtered for once — from where the camera stood
 * at that moment; the scene's point light pool then lends its lights to
 * whichever of them (and of the other glowing things) are nearest the
 * camera each frame.
 */
export default function BlockLights(): ReactElement {
  const block_chunks = useBlocksStore((store) => store.block_chunks);
  const camera = useThree((state) => state.camera);
  const placements = useMemo(
    (): IBlockLightPlacement[] =>
      measurePerf("blocks.blockLights", () =>
        selectLoadedBlockLights(block_chunks, [
          camera.position.x,
          camera.position.y,
          camera.position.z,
        ]),
      ),
    [block_chunks, camera],
  );
  return (
    <>
      {placements.map((placement) => (
        <BlockLight key={placement.key} placement={placement} />
      ))}
    </>
  );
}
