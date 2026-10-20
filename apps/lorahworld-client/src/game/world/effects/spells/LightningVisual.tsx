"use client";

import { useLayoutEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  CylinderGeometry,
  Mesh,
  RingGeometry,
  SphereGeometry,
  Group,
} from "three";
import PooledPointLight, { type IPointLightHandle } from "@/game/world/lights/PooledPointLight";
import useDisposable from "../shared/useDisposable";
import useEffectLifetime from "../shared/useEffectLifetime";
import { createCoreMaterial, createGlowMaterial } from "../shared/effect-materials";
import { placeSegment, type TPoint3 } from "../shared/effect-layout";
import { createSeededRandom, seedFromString } from "../shared/effect-seed";
import { easeOutCubic, effectProgress } from "../shared/effect-timeline";
import { buildLightningBolt, lightningFlash } from "./lightning-bolt";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ CylinderGeometry, Group, Mesh, RingGeometry, SphereGeometry });

/** How thick the bolt's white core and its glow are (forks are thinner). */
const CORE_THICKNESS = 0.09;
const GLOW_THICKNESS = 0.42;
const FORK_SCALE = 0.55;

interface IBoltPiece {
  readonly from: TPoint3;
  readonly to: TPoint3;
  readonly scale: number;
}

/**
 * Judradjim: a jagged bolt of lightning crashing down out of the sky onto
 * the struck point — a white core inside a violet glow, forking as it
 * falls, striking twice in a flicker — with a blinding flash of light and
 * a ring of sparks bursting across the ground round the strike.
 */
export default function LightningVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const boltRef = useRef<Group | null>(null);
  const burstRef = useRef<Mesh | null>(null);
  const ringRef = useRef<Mesh | null>(null);
  const lightRef = useRef<IPointLightHandle | null>(null);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);

  const unitSegment = useDisposable(() => new CylinderGeometry(0.5, 0.5, 1, 6, 1, true), []);
  const coreMaterial = useDisposable(() => createCoreMaterial(style.accent_color), [style.accent_color]);
  const glowMaterial = useDisposable(() => createGlowMaterial(style.color, 0.55), [style.color]);
  const burstMaterial = useDisposable(() => createGlowMaterial(style.accent_color, 0.8), [style.accent_color]);
  const ringMaterial = useDisposable(() => createGlowMaterial(style.color, 0.7), [style.color]);

  // The bolt's path, forked from the effect's own dice
  const pieces = useMemo((): IBoltPiece[] => {
    const { trunk, forks } = buildLightningBolt(createSeededRandom(seedFromString(effect.effect_id)));
    const along = (points: readonly TPoint3[], scale: number): IBoltPiece[] =>
      points.slice(1).map((to, index) => ({ from: points[index]!, to, scale }));
    return [...along(trunk, 1), ...forks.flatMap((fork) => along(fork, FORK_SCALE))];
  }, [effect.effect_id]);
  const coreRefs = useRef<(Mesh | null)[]>([]);
  const glowRefs = useRef<(Mesh | null)[]>([]);

  // Lay every piece of the bolt once; only its brightness changes after
  useLayoutEffect(() => {
    pieces.forEach((piece, index) => {
      const core = coreRefs.current[index];
      const glow = glowRefs.current[index];
      if (core) placeSegment(core, piece.from, piece.to, CORE_THICKNESS * piece.scale);
      if (glow) placeSegment(glow, piece.from, piece.to, GLOW_THICKNESS * piece.scale);
    });
  }, [pieces]);

  useFrame(() => {
    const elapsed: number = performance.now() - effect.started_at_ms;
    const progress: number = effectProgress(effect.started_at_ms, performance.now(), style.duration_ms);
    const flash: number = lightningFlash(elapsed, style.duration_ms);
    const bolt = boltRef.current;
    if (bolt) bolt.visible = flash > 0.1 && elapsed < 420;
    glowMaterial.opacity = 0.55 * flash;
    burstRef.current?.scale.setScalar(0.4 + flash * 1.1);
    burstMaterial.opacity = 0.85 * flash;
    const sweep: number = easeOutCubic(Math.min(1, progress / 0.5));
    ringRef.current?.scale.setScalar(Math.max(0.05, sweep * Math.max(1, effect.radius)));
    ringMaterial.opacity = 0.75 * (1 - progress);
    if (lightRef.current) lightRef.current.intensity = style.light_intensity * flash;
    finishIfDone(progress);
  });

  return (
    <group position={effect.position}>
      <group ref={boltRef}>
        {pieces.map((piece, index) => (
          <group key={index}>
            <mesh
              ref={(mesh) => {
                coreRefs.current[index] = mesh;
              }}
              geometry={unitSegment}
              material={coreMaterial}
            />
            <mesh
              ref={(mesh) => {
                glowRefs.current[index] = mesh;
              }}
              geometry={unitSegment}
              material={glowMaterial}
            />
          </group>
        ))}
      </group>
      {/* The blinding burst where it lands */}
      <mesh ref={burstRef} material={burstMaterial} position={[0, 0.3, 0]}>
        <sphereGeometry args={[1, 14, 10]} />
      </mesh>
      {/* Sparks racing out across the ground */}
      <mesh ref={ringRef} material={ringMaterial} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.85, 1, 48]} />
      </mesh>
      <PooledPointLight
        ref={lightRef}
        position={[0, 2.5, 0]}
        color={style.color}
        intensity={0}
        distance={20}
        decay={2}
      />
    </group>
  );
}
