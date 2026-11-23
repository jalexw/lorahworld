"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { CircleGeometry, Group, Mesh, RingGeometry } from "three";
import { getSpellDefinition } from "@lorahworld/common/Combat";
import PooledPointLight, { type IPointLightHandle } from "@/game/world/lights/PooledPointLight";
import useDisposable from "../shared/useDisposable";
import useEffectLifetime from "../shared/useEffectLifetime";
import { createGlowMaterial, createVeilMaterial } from "../shared/effect-materials";
import { easeOutCubic, effectProgress, fadeEnvelope } from "../shared/effect-timeline";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ CircleGeometry, Group, Mesh, RingGeometry });

const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];
/** Facing down, so the rift is seen from below. */
const FACING_DOWN: [number, number, number] = [Math.PI / 2, 0, 0];

/**
 * A barrage's rift in the sky (Starfall, Hailstorm): a swirling disc torn
 * open over the struck circle at the height its projectiles fall from —
 * a dark heart ringed by two bands of the spell's light turning against
 * each other — and a ring on the ground beneath marking where they will
 * land, both opening quickly and closing once the last has fallen. The
 * falling stars or hailstones are projectiles of their own; the starlight
 * or cloud gathering in the rift is the particle system's.
 */
export default function SkyRiftVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const riftRef = useRef<Group | null>(null);
  const outerRef = useRef<Mesh | null>(null);
  const innerRef = useRef<Mesh | null>(null);
  const markRef = useRef<Mesh | null>(null);
  const lightRef = useRef<IPointLightHandle | null>(null);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);
  const radius: number = Math.max(1, effect.radius);
  const spell = getSpellDefinition(effect.spell_id);
  const height: number = spell.effect.kind === "sky_barrage" ? spell.effect.height : 12;

  const heartMaterial = useDisposable(() => createVeilMaterial(style.color, 0.5), [style.color]);
  const outerMaterial = useDisposable(() => createGlowMaterial(style.color, 0.6), [style.color]);
  const innerMaterial = useDisposable(() => createGlowMaterial(style.accent_color, 0.6), [style.accent_color]);
  const markMaterial = useDisposable(() => createGlowMaterial(style.accent_color, 0.4), [style.accent_color]);

  useFrame(() => {
    const now: number = performance.now();
    const progress: number = effectProgress(effect.started_at_ms, now, style.duration_ms);
    const open: number = easeOutCubic(Math.min(1, progress / 0.2));
    const fade: number = fadeEnvelope(progress, 0.05, 0.3);
    const t: number = (now - effect.started_at_ms) / 1000;
    const rift = riftRef.current;
    if (rift) rift.scale.setScalar(Math.max(0.05, open * radius * 1.15));
    if (outerRef.current) outerRef.current.rotation.z = t * 1.4;
    if (innerRef.current) innerRef.current.rotation.z = -t * 2.2;
    heartMaterial.opacity = 0.55 * fade;
    outerMaterial.opacity = 0.6 * fade;
    innerMaterial.opacity = 0.65 * fade;
    markRef.current?.scale.setScalar(Math.max(0.05, open * radius));
    markMaterial.opacity = 0.4 * fade;
    if (lightRef.current) lightRef.current.intensity = style.light_intensity * fade;
    finishIfDone(progress);
  });

  return (
    <group position={effect.position}>
      <group ref={riftRef} position={[0, height, 0]}>
        <mesh material={heartMaterial} rotation={FACING_DOWN}>
          <circleGeometry args={[0.8, 40]} />
        </mesh>
        {/* Two bands, broken into arcs so their turning shows */}
        <mesh ref={outerRef} material={outerMaterial} rotation={FACING_DOWN}>
          <ringGeometry args={[0.78, 1, 48, 1, 0, Math.PI * 1.6]} />
        </mesh>
        <mesh ref={innerRef} material={innerMaterial} position={[0, -0.05, 0]} rotation={FACING_DOWN}>
          <ringGeometry args={[0.45, 0.6, 40, 1, 0, Math.PI * 1.4]} />
        </mesh>
      </group>
      {/* Where they will land */}
      <mesh ref={markRef} material={markMaterial} position={[0, 0.06, 0]} rotation={FLAT}>
        <ringGeometry args={[0.94, 1, 64]} />
      </mesh>
      <PooledPointLight
        ref={lightRef}
        position={[0, height - 1, 0]}
        color={style.color}
        intensity={0}
        distance={height + 6}
        decay={2}
      />
    </group>
  );
}
