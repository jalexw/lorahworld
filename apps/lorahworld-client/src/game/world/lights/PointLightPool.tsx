"use client";

import { useMemo, useRef, type ReactElement, type ReactNode } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { PointLight, Vector3 } from "three";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import {
  choosePointLightSources,
  createPointLightSlots,
  litPointLightSources,
  POINT_LIGHT_POOL_SIZE,
  stepPointLightSlots,
  type IPointLightCandidate,
} from "./point-light-pool";
import {
  createPointLightRegistry,
  PointLightPoolContext,
  type IPointLightRegistry,
} from "./point-light-registry";

extend({ PointLight });

export interface PointLightPoolProps {
  children?: ReactNode;
  /** How many lights to keep mounted (fixed for the pool's lifetime). */
  size?: number;
}

/**
 * The game scene's point lights: a fixed set, always mounted, lent each
 * frame to the `<PooledPointLight>` sources nearest the camera (see
 * `point-light-pool.ts`). Unused lights stay in the scene at intensity 0,
 * so the scene's light count — which three.js compiles into every lit
 * shader — never changes while playing. Wrap everything that may render a
 * `<PooledPointLight>`.
 */
export default function PointLightPool({
  children,
  size = POINT_LIGHT_POOL_SIZE,
}: PointLightPoolProps): ReactElement {
  const registry: IPointLightRegistry = useMemo(createPointLightRegistry, []);
  const slots = useMemo(() => createPointLightSlots(size), [size]);
  const lightsRef = useRef<(PointLight | null)[]>([]);
  // The intensity each slot's source last asked for, so a light whose
  // source has unmounted fades out from where it was rather than snapping.
  const baseIntensities = useMemo(() => new Float32Array(size), [size]);
  const viewer = useMemo(() => new Vector3(), []);
  const candidates = useRef<IPointLightCandidate[]>([]);

  useFrame(({ camera }, delta: number): void => {
    measurePerf("lights.pool", (): void => {
      camera.getWorldPosition(viewer);
      const list: IPointLightCandidate[] = candidates.current;
      list.length = 0;
      for (const source of registry.sources.values()) {
        if (!source.anchor) {
          continue;
        }
        source.anchor.getWorldPosition(source.world_position);
        list.push({
          id: source.id,
          viewer_distance: source.world_position.distanceTo(viewer),
          reach: source.distance,
          intensity: source.intensity,
        });
      }
      const chosen: number[] = choosePointLightSources(
        list,
        litPointLightSources(slots),
        slots.length,
      );
      stepPointLightSlots(slots, chosen, delta);

      for (let i = 0; i < slots.length; i++) {
        const light: PointLight | null | undefined = lightsRef.current[i];
        const slot = slots[i];
        if (!light || !slot) {
          continue;
        }
        const source =
          slot.source_id !== null ? registry.sources.get(slot.source_id) : undefined;
        if (source) {
          light.position.copy(source.world_position);
          light.color.copy(source.color);
          light.distance = source.distance;
          light.decay = source.decay;
          baseIntensities[i] = source.intensity;
        }
        light.intensity =
          slot.source_id === null ? 0 : (baseIntensities[i] ?? 0) * slot.weight;
      }
    });
  });

  return (
    <PointLightPoolContext.Provider value={registry}>
      {slots.map((_slot, index) => (
        <pointLight
          key={index}
          ref={(light: PointLight | null): void => {
            lightsRef.current[index] = light;
          }}
          intensity={0}
          decay={2}
        />
      ))}
      {children}
    </PointLightPoolContext.Provider>
  );
}
