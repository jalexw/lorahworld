"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Mesh, RingGeometry, SphereGeometry } from "three";
import PooledPointLight, { type IPointLightHandle } from "@/game/world/lights/PooledPointLight";
import useDisposable from "../shared/useDisposable";
import useEffectLifetime from "../shared/useEffectLifetime";
import { createGlowMaterial, createVeilMaterial } from "../shared/effect-materials";
import { effectProgress, fadeEnvelope, loopPhase } from "../shared/effect-timeline";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ Mesh, RingGeometry, SphereGeometry });

const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];
/** Rings collapsing in at once, out of step. */
const RING_COUNT = 3;
/** How long one ring takes to fall in from the rim to the heart (s). */
const COLLAPSE_SECONDS = 0.55;
/** How high above the floor the well's heart hangs. */
const HEART_HEIGHT = 0.8;

/**
 * Gravity Well: a point of crushing weight where the caster aimed — a
 * black heart hanging above the floor in a halo of the spell's light,
 * swelling as it draws, with rings of light falling in towards it from the
 * edge of its reach, one after another, the way the mobs are dragged. The
 * motes and shadow drawn in with them are the particle system's.
 */
export default function GravityWellVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const heartRef = useRef<Mesh | null>(null);
  const haloRef = useRef<Mesh | null>(null);
  const ringRefs = useRef<(Mesh | null)[]>([]);
  const lightRef = useRef<IPointLightHandle | null>(null);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);
  const radius: number = Math.max(1, effect.radius);

  const heartMaterial = useDisposable(() => createVeilMaterial("#0c0614", 0.9), []);
  const haloMaterial = useDisposable(() => createGlowMaterial(style.color, 0.5), [style.color]);
  const ringMaterial = useDisposable(() => createGlowMaterial(style.accent_color, 0.5), [style.accent_color]);

  useFrame(() => {
    const now: number = performance.now();
    const progress: number = effectProgress(effect.started_at_ms, now, style.duration_ms);
    const fade: number = fadeEnvelope(progress, 0.08, 0.3);
    const t: number = (now - effect.started_at_ms) / 1000;
    const swell: number = 0.25 + 0.35 * Math.sin(Math.min(1, progress * 1.4) * Math.PI * 0.5);
    heartRef.current?.scale.setScalar(Math.max(0.01, swell * fade));
    haloRef.current?.scale.setScalar(Math.max(0.01, swell * 1.8 * fade));
    heartMaterial.opacity = 0.9 * fade;
    haloMaterial.opacity = 0.5 * fade;
    ringRefs.current.forEach((ring, index) => {
      if (!ring) return;
      const phase: number = loopPhase(t, COLLAPSE_SECONDS, index / RING_COUNT);
      ring.scale.setScalar(Math.max(0.05, radius * (1 - phase)));
    });
    ringMaterial.opacity = 0.5 * fade;
    if (lightRef.current) lightRef.current.intensity = style.light_intensity * fade;
    finishIfDone(progress);
  });

  return (
    <group position={effect.position}>
      <mesh ref={heartRef} material={heartMaterial} position={[0, HEART_HEIGHT, 0]}>
        <sphereGeometry args={[1, 16, 12]} />
      </mesh>
      <mesh ref={haloRef} material={haloMaterial} position={[0, HEART_HEIGHT, 0]}>
        <sphereGeometry args={[1, 16, 12]} />
      </mesh>
      {Array.from({ length: RING_COUNT }, (_, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            ringRefs.current[index] = mesh;
          }}
          material={ringMaterial}
          position={[0, 0.06 + index * 0.01, 0]}
          rotation={FLAT}
        >
          <ringGeometry args={[0.9, 1, 56]} />
        </mesh>
      ))}
      <PooledPointLight
        ref={lightRef}
        position={[0, HEART_HEIGHT, 0]}
        color={style.color}
        intensity={0}
        distance={radius + 3}
        decay={2}
      />
    </group>
  );
}
