"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { CircleGeometry, Mesh, OctahedronGeometry, SphereGeometry, Group } from "three";
import PooledPointLight, { type IPointLightHandle } from "@/game/world/lights/PooledPointLight";
import useDisposable from "../shared/useDisposable";
import useEffectLifetime from "../shared/useEffectLifetime";
import { createGlowMaterial, createVeilMaterial } from "../shared/effect-materials";
import { scatterInDisc } from "../shared/effect-layout";
import { createSeededRandom, seedFromString } from "../shared/effect-seed";
import { effectProgress, fadeEnvelope } from "../shared/effect-timeline";
import { sampleFallingFlake } from "./spell-visual-motion";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ CircleGeometry, Group, Mesh, OctahedronGeometry, SphereGeometry });

const FLAKE_COUNT = 28;
/** Slivers of ice among the snow, falling harder. */
const SHARD_COUNT = 7;
const CLOUD_HEIGHT = 7;
const CLOUD_PUFFS = 5;
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

/**
 * Blizzard: a sudden, low cloud gathering over the struck circle and snow
 * and slivers of ice driving down out of it, swirling as they fall, while
 * a skin of frost spreads over the ground beneath.
 */
export default function SnowfallVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const flakeRefs = useRef<(Mesh | null)[]>([]);
  const cloudRef = useRef<Group | null>(null);
  const frostRef = useRef<Mesh | null>(null);
  const lightRef = useRef<IPointLightHandle | null>(null);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);
  const radius: number = Math.max(1, effect.radius);

  const flakeGeometry = useDisposable(() => new OctahedronGeometry(1, 0), []);
  const flakeMaterial = useDisposable(() => createGlowMaterial(style.accent_color, 0.9), [style.accent_color]);
  const shardMaterial = useDisposable(() => createGlowMaterial(style.color, 0.8), [style.color]);
  const cloudMaterial = useDisposable(() => createVeilMaterial("#dfe8f0", 0.4), []);
  const frostMaterial = useDisposable(() => createVeilMaterial(style.accent_color, 0.3), [style.accent_color]);
  const { flakes, puffs } = useMemo(() => {
    const random = createSeededRandom(seedFromString(effect.effect_id));
    const columns = scatterInDisc(random, FLAKE_COUNT + SHARD_COUNT, radius * 0.95);
    return {
      flakes: columns.map(([x, z], index) => ({ x, z, seed: random(), shard: index >= FLAKE_COUNT })),
      puffs: scatterInDisc(random, CLOUD_PUFFS, radius * 0.55).map(([x, z]) => ({
        x,
        z,
        size: radius * (0.45 + random() * 0.25),
      })),
    };
  }, [effect.effect_id, radius]);

  useFrame(() => {
    const now: number = performance.now();
    const progress: number = effectProgress(effect.started_at_ms, now, style.duration_ms);
    const t: number = (now - effect.started_at_ms) / 1000;
    const fade: number = fadeEnvelope(progress, 0.12, 0.3);
    flakes.forEach((flake, index) => {
      const mesh = flakeRefs.current[index];
      if (!mesh) return;
      // Ice falls twice as fast as snow
      const sample = sampleFallingFlake(flake.x, flake.z, flake.seed, flake.shard ? t * 2 : t, CLOUD_HEIGHT);
      mesh.position.set(sample.x, sample.y, sample.z);
      mesh.rotation.set(t * 4 + index, t * 3, 0);
      const size: number = (flake.shard ? 0.07 : 0.05) * fade * (1 - sample.fall * 0.5);
      mesh.scale.set(size, flake.shard ? size * 4 : size, size);
    });
    flakeMaterial.opacity = 0.9 * fade;
    shardMaterial.opacity = 0.8 * fade;
    const cloud = cloudRef.current;
    if (cloud) {
      cloud.scale.setScalar(0.5 + fade * 0.5);
      cloud.rotation.y = t * 0.4;
    }
    cloudMaterial.opacity = 0.42 * fade;
    frostRef.current?.scale.setScalar(Math.max(0.05, Math.min(1, progress * 2) * radius));
    frostMaterial.opacity = 0.32 * fade;
    if (lightRef.current) lightRef.current.intensity = style.light_intensity * fade;
    finishIfDone(progress);
  });

  return (
    <group position={effect.position}>
      {flakes.map((flake, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            flakeRefs.current[index] = mesh;
          }}
          geometry={flakeGeometry}
          material={flake.shard ? shardMaterial : flakeMaterial}
          scale={0.001}
        />
      ))}
      {/* The cloud the storm falls from */}
      <group ref={cloudRef} position={[0, CLOUD_HEIGHT, 0]}>
        {puffs.map((puff, index) => (
          <mesh key={index} material={cloudMaterial} position={[puff.x, 0, puff.z]} scale={[puff.size, puff.size * 0.35, puff.size]}>
            <sphereGeometry args={[1, 14, 10]} />
          </mesh>
        ))}
      </group>
      {/* Frost settling on the ground */}
      <mesh ref={frostRef} material={frostMaterial} position={[0, 0.04, 0]} rotation={FLAT}>
        <circleGeometry args={[1, 48]} />
      </mesh>
      <PooledPointLight
        ref={lightRef}
        position={[0, 2, 0]}
        color={style.color}
        intensity={0}
        distance={radius + 4}
        decay={2}
      />
    </group>
  );
}
