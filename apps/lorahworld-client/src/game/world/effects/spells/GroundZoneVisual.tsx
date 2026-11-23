"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { CircleGeometry, Mesh, RingGeometry } from "three";
import { getSpellDefinition } from "@lorahworld/common/Combat";
import PooledPointLight, { type IPointLightHandle } from "@/game/world/lights/PooledPointLight";
import useDisposable from "../shared/useDisposable";
import useEffectLifetime from "../shared/useEffectLifetime";
import { createGlowMaterial, createVeilMaterial } from "../shared/effect-materials";
import { easeOutCubic, effectProgress, fadeEnvelope, loopPhase, loopSwell } from "../shared/effect-timeline";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ CircleGeometry, Mesh, RingGeometry });

const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];
/** The zone spreads out to its radius over this long at the start (ms). */
const SPREAD_MS = 450;

/**
 * A lingering zone (Wildfire, Quicksand, the Sacred Grove) for as long as
 * it lasts: a wash of the spell's colour over the ground it covers, ringed
 * by a brighter edge, and a ripple running in from the edge with every
 * pulse — so a player can see when it bites (or mends) — its light swelling
 * with the pulses. It spreads out quickly when laid and fades as it ends;
 * its flames, sand or petals are the particle system's.
 */
export default function GroundZoneVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const washRef = useRef<Mesh | null>(null);
  const edgeRef = useRef<Mesh | null>(null);
  const rippleRef = useRef<Mesh | null>(null);
  const lightRef = useRef<IPointLightHandle | null>(null);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);
  const radius: number = Math.max(1, effect.radius);
  const spell = getSpellDefinition(effect.spell_id);
  const pulse_seconds: number = spell.effect.kind === "zone" ? spell.effect.pulse_seconds : 1;

  const washMaterial = useDisposable(() => createVeilMaterial(style.color, 0.25), [style.color]);
  const edgeMaterial = useDisposable(() => createGlowMaterial(style.accent_color, 0.6), [style.accent_color]);
  const rippleMaterial = useDisposable(() => createGlowMaterial(style.color, 0.5), [style.color]);

  useFrame(() => {
    const now: number = performance.now();
    const progress: number = effectProgress(effect.started_at_ms, now, style.duration_ms);
    const spread: number = easeOutCubic(Math.min(1, (now - effect.started_at_ms) / SPREAD_MS));
    const fade: number = fadeEnvelope(progress, 0.02, Math.min(0.5, 800 / style.duration_ms));
    const t: number = (now - effect.started_at_ms) / 1000;
    // Each pulse: a ripple running in from the edge to the heart, the glow swelling
    const phase: number = loopPhase(t, pulse_seconds);
    const beat: number = loopSwell(Math.min(1, phase * 2));
    const reach: number = Math.max(0.05, spread * radius);
    washRef.current?.scale.setScalar(reach);
    washMaterial.opacity = (0.2 + 0.08 * beat) * fade;
    edgeRef.current?.scale.setScalar(reach);
    edgeMaterial.opacity = (0.45 + 0.35 * beat) * fade;
    rippleRef.current?.scale.setScalar(Math.max(0.05, reach * (1 - phase)));
    rippleMaterial.opacity = 0.45 * fade * (1 - phase);
    if (lightRef.current) lightRef.current.intensity = style.light_intensity * fade * (0.7 + 0.3 * beat);
    finishIfDone(progress);
  });

  return (
    <group position={effect.position}>
      <mesh ref={washRef} material={washMaterial} position={[0, 0.04, 0]} rotation={FLAT}>
        <circleGeometry args={[1, 48]} />
      </mesh>
      <mesh ref={edgeRef} material={edgeMaterial} position={[0, 0.06, 0]} rotation={FLAT}>
        <ringGeometry args={[0.93, 1, 64]} />
      </mesh>
      <mesh ref={rippleRef} material={rippleMaterial} position={[0, 0.05, 0]} rotation={FLAT}>
        <ringGeometry args={[0.9, 1, 64]} />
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
