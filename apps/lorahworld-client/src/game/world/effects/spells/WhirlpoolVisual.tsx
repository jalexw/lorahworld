"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { CircleGeometry, ConeGeometry, Mesh, TorusGeometry, Group } from "three";
import PooledPointLight, { type IPointLightHandle } from "@/game/world/lights/PooledPointLight";
import useDisposable from "../shared/useDisposable";
import useEffectLifetime from "../shared/useEffectLifetime";
import { createGlowMaterial } from "../shared/effect-materials";
import { effectProgress, fadeEnvelope, loopPhase } from "../shared/effect-timeline";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ CircleGeometry, ConeGeometry, Group, Mesh, TorusGeometry });

/** The swirling arms: each a part-circle of water drawn in toward the eye. */
const ARM_COUNT = 6;
/** How much of a circle each arm sweeps. */
const ARM_ARC = Math.PI * 1.1;
/** Seconds an arm takes to be drawn from the rim into the eye. */
const ARM_INFLOW_SECONDS = 0.9;
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

/**
 * Maelstrom: the water drawn down into a whirlpool over the struck circle —
 * curling arms of foam spinning ever faster as they are dragged in from
 * the rim toward the eye, a funnel of water churning in the middle and a
 * dark-blue swirl over the ground beneath.
 */
export default function WhirlpoolVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const swirlRef = useRef<Group | null>(null);
  const armRefs = useRef<(Mesh | null)[]>([]);
  const funnelRef = useRef<Mesh | null>(null);
  const basinRef = useRef<Mesh | null>(null);
  const lightRef = useRef<IPointLightHandle | null>(null);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);
  const radius: number = Math.max(1, effect.radius);

  const armGeometry = useDisposable(() => new TorusGeometry(1, 0.035, 5, 40, ARM_ARC), []);
  const armMaterial = useDisposable(() => createGlowMaterial(style.accent_color, 0.7), [style.accent_color]);
  const funnelMaterial = useDisposable(() => createGlowMaterial(style.color, 0.4), [style.color]);
  const basinMaterial = useDisposable(() => createGlowMaterial(style.color, 0.25), [style.color]);

  useFrame((state) => {
    const now: number = performance.now();
    const progress: number = effectProgress(effect.started_at_ms, now, style.duration_ms);
    const fade: number = fadeEnvelope(progress, 0.12, 0.35);
    const t: number = (now - effect.started_at_ms) / 1000;
    const swirl = swirlRef.current;
    // Spinning up: faster and faster as the water is drawn in
    if (swirl) swirl.rotation.y = -(t * 2.5 + t * t * 2);
    armRefs.current.forEach((arm, index) => {
      if (!arm) return;
      const inflow: number = loopPhase(t, ARM_INFLOW_SECONDS, index / ARM_COUNT);
      // From the rim to the eye, thinning to nothing as it goes under
      const reach: number = radius * (1 - inflow * 0.85);
      arm.scale.set(reach, reach, 1 + (1 - inflow));
      arm.rotation.z = (index / ARM_COUNT) * Math.PI * 2 + inflow * Math.PI;
    });
    armMaterial.opacity = 0.7 * fade;
    const funnel = funnelRef.current;
    if (funnel) {
      funnel.rotation.y = -state.clock.elapsedTime * 7;
      funnel.scale.set(1, 0.6 + fade * 0.6, 1);
    }
    funnelMaterial.opacity = 0.42 * fade;
    basinRef.current?.scale.setScalar(radius * (0.6 + fade * 0.4));
    basinMaterial.opacity = 0.28 * fade;
    if (lightRef.current) lightRef.current.intensity = style.light_intensity * fade;
    finishIfDone(progress);
  });

  return (
    <group position={effect.position}>
      <group ref={swirlRef} position={[0, 0.12, 0]}>
        {Array.from({ length: ARM_COUNT }, (_, index) => (
          <mesh
            key={index}
            ref={(mesh) => {
              armRefs.current[index] = mesh;
            }}
            geometry={armGeometry}
            material={armMaterial}
            rotation={FLAT}
          />
        ))}
      </group>
      {/* The funnel in the eye, its point down in the water */}
      <mesh ref={funnelRef} material={funnelMaterial} position={[0, 0.6, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[Math.min(1.6, radius * 0.35), 1.2, 16, 1, true]} />
      </mesh>
      {/* The swirl over the ground beneath */}
      <mesh ref={basinRef} material={basinMaterial} position={[0, 0.05, 0]} rotation={FLAT}>
        <circleGeometry args={[1, 40]} />
      </mesh>
      <PooledPointLight
        ref={lightRef}
        position={[0, 1, 0]}
        color={style.color}
        intensity={0}
        distance={radius + 4}
        decay={2}
      />
    </group>
  );
}
