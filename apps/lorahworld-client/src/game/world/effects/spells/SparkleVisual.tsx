"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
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
import { createSeededRandom, seedFromString } from "../shared/effect-seed";
import { easeOutCubic, effectProgress, fadeEnvelope, loopSwell } from "../shared/effect-timeline";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ CylinderGeometry, Group, Mesh, OctahedronGeometry, RingGeometry });

const MOTE_COUNT = 10;
/** How high the motes spiral, and how wide round the caster they start. */
const SPARKLE_HEIGHT = 2.3;
const SPARKLE_RADIUS = 0.7;

/**
 * A buff settling on its caster (or an aura reaching an ally): motes of the
 * school's light spiralling up round them from a ring at their feet, inside
 * a faint column of light that fades as they rise.
 */
export default function SparkleVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const motesRef = useRef<(Mesh | null)[]>([]);
  const columnRef = useRef<Group | null>(null);
  const ringRef = useRef<Mesh | null>(null);
  const lightRef = useRef<IPointLightHandle | null>(null);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);

  const moteGeometry = useDisposable(() => new OctahedronGeometry(1, 0), []);
  const moteMaterial = useDisposable(() => createCoreMaterial(style.accent_color), [style.accent_color]);
  const glowMaterial = useDisposable(() => createGlowMaterial(style.color, 0.3), [style.color]);
  const ringMaterial = useDisposable(() => createGlowMaterial(style.color, 0.6), [style.color]);
  // Each mote's own start angle, speed and height, dealt from the effect's id
  const motes = useMemo(() => {
    const random = createSeededRandom(seedFromString(effect.effect_id));
    return Array.from({ length: MOTE_COUNT }, (_, index) => ({
      angle: (index / MOTE_COUNT) * Math.PI * 2 + random() * 0.4,
      turns: 0.6 + random() * 0.6,
      height: 0.6 + random() * 0.4,
      delay: random() * 0.25,
    }));
  }, [effect.effect_id]);

  useFrame(() => {
    const progress: number = effectProgress(effect.started_at_ms, performance.now(), style.duration_ms);
    const fade: number = fadeEnvelope(progress, 0.1, 0.45);
    motes.forEach((mote, index) => {
      const mesh = motesRef.current[index];
      if (!mesh) return;
      const life: number = Math.max(0, (progress - mote.delay) / (1 - mote.delay));
      const angle: number = mote.angle + life * mote.turns * Math.PI * 2;
      const radius: number = SPARKLE_RADIUS * (1 - life * 0.55);
      mesh.position.set(Math.cos(angle) * radius, 0.1 + life * SPARKLE_HEIGHT * mote.height, Math.sin(angle) * radius);
      mesh.scale.setScalar(0.07 * loopSwell(life) + 0.001);
      mesh.rotation.y = angle * 2;
    });
    if (columnRef.current) {
      columnRef.current.scale.set(1, 0.3 + easeOutCubic(progress) * 0.7, 1);
    }
    glowMaterial.opacity = 0.22 * fade;
    if (ringRef.current) {
      ringRef.current.scale.setScalar(0.3 + easeOutCubic(progress) * 0.9);
    }
    ringMaterial.opacity = 0.6 * (1 - progress);
    if (lightRef.current) lightRef.current.intensity = style.light_intensity * fade;
    finishIfDone(progress);
  });

  return (
    <group position={effect.position}>
      {motes.map((mote, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            motesRef.current[index] = mesh;
          }}
          geometry={moteGeometry}
          material={moteMaterial}
          scale={0.001}
        />
      ))}
      {/* A faint column of light, its base on the ground */}
      <group ref={columnRef} position={[0, 0.02, 0]}>
        <mesh material={glowMaterial} position={[0, SPARKLE_HEIGHT / 2, 0]}>
          <cylinderGeometry args={[SPARKLE_RADIUS * 0.7, SPARKLE_RADIUS, SPARKLE_HEIGHT, 16, 1, true]} />
        </mesh>
      </group>
      {/* The ring the motes rise from */}
      <mesh ref={ringRef} material={ringMaterial} position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[SPARKLE_RADIUS * 0.85, SPARKLE_RADIUS, 32]} />
      </mesh>
      <PooledPointLight ref={lightRef} position={[0, 1, 0]} color={style.color} intensity={0} distance={6} decay={2} />
    </group>
  );
}
