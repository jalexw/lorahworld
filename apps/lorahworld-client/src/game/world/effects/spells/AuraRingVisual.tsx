"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  CircleGeometry,
  CylinderGeometry,
  Mesh,
  OctahedronGeometry,
  RingGeometry,
  Group,
} from "three";
import PooledPointLight, { type IPointLightHandle } from "@/game/world/lights/PooledPointLight";
import useDisposable from "../shared/useDisposable";
import useEffectLifetime from "../shared/useEffectLifetime";
import { createCoreMaterial, createGlowMaterial } from "../shared/effect-materials";
import { ringPoints } from "../shared/effect-layout";
import { easeOutCubic, effectProgress, fadeEnvelope, loopSwell } from "../shared/effect-timeline";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ CircleGeometry, CylinderGeometry, Group, Mesh, OctahedronGeometry, RingGeometry });

/** Below this reach (a strike with no radius) the ring is still drawn this wide. */
const MIN_AURA_RADIUS = 1.5;
const WALL_HEIGHT = 1.1;
const MOTE_COUNT = 12;
/** Flat on the ground, facing up. */
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

/**
 * A party aura (or a strike with no look of its own) sweeping out over its
 * reach: a bright ring racing out to the radius with a fainter one behind
 * it, a low wall of the school's light rising off the leading ring, a
 * wash of light over the ground inside, and motes lifting from the ring
 * as it settles — sized to the spell's radius so the party can see who it
 * reached.
 */
export default function AuraRingVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const ringRef = useRef<Mesh | null>(null);
  const trailRef = useRef<Mesh | null>(null);
  const wallRef = useRef<Group | null>(null);
  const washRef = useRef<Mesh | null>(null);
  const motesRef = useRef<Group | null>(null);
  const lightRef = useRef<IPointLightHandle | null>(null);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);
  const radius: number = Math.max(MIN_AURA_RADIUS, effect.radius);

  const ringMaterial = useDisposable(() => createGlowMaterial(style.color, 0.8), [style.color]);
  const trailMaterial = useDisposable(() => createGlowMaterial(style.accent_color, 0.4), [style.accent_color]);
  const wallMaterial = useDisposable(() => createGlowMaterial(style.color, 0.25), [style.color]);
  const washMaterial = useDisposable(() => createGlowMaterial(style.color, 0.12), [style.color]);
  const moteMaterial = useDisposable(() => createCoreMaterial(style.accent_color), [style.accent_color]);
  const moteGeometry = useDisposable(() => new OctahedronGeometry(0.07, 0), []);
  const motePoints = useMemo(() => ringPoints(MOTE_COUNT, 1), []);

  useFrame((state) => {
    const progress: number = effectProgress(effect.started_at_ms, performance.now(), style.duration_ms);
    const sweep: number = easeOutCubic(Math.min(1, progress / 0.55));
    const fade: number = fadeEnvelope(progress, 0.05, 0.5);
    const reach: number = Math.max(0.05, sweep * radius);
    ringRef.current?.scale.setScalar(reach);
    ringMaterial.opacity = 0.85 * fade;
    trailRef.current?.scale.setScalar(Math.max(0.05, easeOutCubic(Math.min(1, progress / 0.75)) * radius * 0.92));
    trailMaterial.opacity = 0.45 * fade;
    wallRef.current?.scale.set(reach, WALL_HEIGHT * (1 - sweep * 0.6), reach);
    wallMaterial.opacity = 0.28 * fade * (1 - sweep * 0.5);
    washRef.current?.scale.setScalar(reach);
    washMaterial.opacity = 0.14 * fade;
    const motes = motesRef.current;
    if (motes) {
      // Lifting off the ring once it has swept out, turning slowly
      const lift: number = Math.max(0, (progress - 0.35) / 0.65);
      motes.rotation.y = state.clock.elapsedTime * 0.6;
      motes.visible = lift > 0 && lift < 1;
      motes.children.forEach((mote, index) => {
        const [x, z] = motePoints[index]!;
        mote.position.set(x * reach, 0.1 + lift * 1.6, z * reach);
        mote.scale.setScalar(loopSwell(lift) + 0.001);
      });
    }
    if (lightRef.current) lightRef.current.intensity = style.light_intensity * fade;
    finishIfDone(progress);
  });

  return (
    <group position={effect.position}>
      {/* The leading ring and a fainter one behind it */}
      <mesh ref={ringRef} material={ringMaterial} position={[0, 0.06, 0]} rotation={FLAT}>
        <ringGeometry args={[0.93, 1, 64]} />
      </mesh>
      <mesh ref={trailRef} material={trailMaterial} position={[0, 0.05, 0]} rotation={FLAT}>
        <ringGeometry args={[0.97, 1, 64]} />
      </mesh>
      {/* A low wall of light rising off the leading ring */}
      <group ref={wallRef}>
        <mesh material={wallMaterial} position={[0, 0.5, 0]}>
          <cylinderGeometry args={[1, 1, 1, 48, 1, true]} />
        </mesh>
      </group>
      {/* Light washing over the ground inside */}
      <mesh ref={washRef} material={washMaterial} position={[0, 0.04, 0]} rotation={FLAT}>
        <circleGeometry args={[1, 48]} />
      </mesh>
      <group ref={motesRef} visible={false}>
        {motePoints.map(([x, z], index) => (
          <mesh key={index} geometry={moteGeometry} material={moteMaterial} position={[x, 0.1, z]} />
        ))}
      </group>
      <PooledPointLight
        ref={lightRef}
        position={[0, 1.2, 0]}
        color={style.color}
        intensity={0}
        distance={radius + 4}
        decay={2}
      />
    </group>
  );
}
