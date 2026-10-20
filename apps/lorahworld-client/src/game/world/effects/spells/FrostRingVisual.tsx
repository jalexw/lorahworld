"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { CircleGeometry, ConeGeometry, Mesh, RingGeometry, Group} from "three";
import PooledPointLight, { type IPointLightHandle } from "@/game/world/lights/PooledPointLight";
import useDisposable from "../shared/useDisposable";
import useEffectLifetime from "../shared/useEffectLifetime";
import { createGlowMaterial, createIceMaterial, createVeilMaterial } from "../shared/effect-materials";
import { createSeededRandom, seedFromString } from "../shared/effect-seed";
import { easeOutCubic, effectProgress, fadeEnvelope } from "../shared/effect-timeline";
import { ICE_SPIKE_GROW_SPAN, iceSpikeGrowth } from "./spell-visual-motion";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ CircleGeometry, ConeGeometry, Group, Mesh, RingGeometry });

/** The outer ring of spikes and the shorter inner one. */
const OUTER_SPIKES = 18;
const INNER_SPIKES = 10;
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

/**
 * Frost Nova: a ring of frost bursting out from the caster — ice spikes
 * shooting up out of the ground as the cold sweeps past them, leaning
 * outward, two rings of them; a skin of frost spreading over the ground
 * inside and a cold mist racing ahead. The spikes hold a moment, then sink.
 */
export default function FrostRingVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const spikeRefs = useRef<(Mesh | null)[]>([]);
  const mistRef = useRef<Mesh | null>(null);
  const frostRef = useRef<Mesh | null>(null);
  const lightRef = useRef<IPointLightHandle | null>(null);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);
  const radius: number = Math.max(1, effect.radius);

  // A spike stands on its base along +Y
  const spikeGeometry = useDisposable(() => new ConeGeometry(0.16, 1, 5).translate(0, 0.5, 0), []);
  const spikeMaterial = useDisposable(() => createIceMaterial(style.accent_color, style.color), [style.accent_color, style.color]);
  const mistMaterial = useDisposable(() => createGlowMaterial(style.color, 0.5), [style.color]);
  const frostMaterial = useDisposable(() => createVeilMaterial(style.accent_color, 0.3), [style.accent_color]);
  const spikes = useMemo(() => {
    const random = createSeededRandom(seedFromString(effect.effect_id));
    const ring = (count: number, reach: number, height: number) =>
      Array.from({ length: count }, (_, index) => ({
        angle: (index / count) * Math.PI * 2 + random() * 0.25,
        reach: reach * (0.92 + random() * 0.08),
        height: height * (0.7 + random() * 0.6),
        lean: 0.25 + random() * 0.3,
      }));
    return [...ring(OUTER_SPIKES, 1, 1.3), ...ring(INNER_SPIKES, 0.55, 0.8)];
  }, [effect.effect_id]);

  useFrame(() => {
    const progress: number = effectProgress(effect.started_at_ms, performance.now(), style.duration_ms);
    // The cold sweeps on a little past the rim so the outer spikes finish growing
    const ringReach: number = easeOutCubic(Math.min(1, progress / 0.4)) * (1 + ICE_SPIKE_GROW_SPAN);
    spikes.forEach((spike, index) => {
      const mesh = spikeRefs.current[index];
      if (!mesh) return;
      const growth: number = iceSpikeGrowth(ringReach, spike.reach, progress);
      const distance: number = spike.reach * radius;
      mesh.position.set(Math.cos(spike.angle) * distance, 0, Math.sin(spike.angle) * distance);
      // Leaning outward, away from the caster
      mesh.rotation.set(0, -spike.angle, -spike.lean, "YXZ");
      mesh.scale.set(Math.max(0.001, growth), Math.max(0.001, growth * spike.height), Math.max(0.001, growth));
    });
    spikeMaterial.opacity = 0.85 * fadeEnvelope(progress, 0, 0.2);
    mistRef.current?.scale.setScalar(Math.max(0.05, Math.min(1, ringReach) * radius * 1.05));
    mistMaterial.opacity = 0.5 * (1 - progress);
    frostRef.current?.scale.setScalar(Math.max(0.05, Math.min(1, ringReach) * radius));
    frostMaterial.opacity = 0.3 * fadeEnvelope(progress, 0.1, 0.35);
    if (lightRef.current) lightRef.current.intensity = style.light_intensity * fadeEnvelope(progress, 0.05, 0.5);
    finishIfDone(progress);
  });

  return (
    <group position={effect.position}>
      {spikes.map((_, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            spikeRefs.current[index] = mesh;
          }}
          geometry={spikeGeometry}
          material={spikeMaterial}
          scale={0.001}
        />
      ))}
      {/* Cold mist racing out ahead of the spikes */}
      <mesh ref={mistRef} material={mistMaterial} position={[0, 0.15, 0]} rotation={FLAT}>
        <ringGeometry args={[0.88, 1, 64]} />
      </mesh>
      {/* Frost spreading over the ground */}
      <mesh ref={frostRef} material={frostMaterial} position={[0, 0.04, 0]} rotation={FLAT}>
        <circleGeometry args={[1, 48]} />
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
