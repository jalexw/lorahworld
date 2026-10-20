"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { CircleGeometry, ConeGeometry, Mesh, OctahedronGeometry, RingGeometry, Group } from "three";
import PooledPointLight, { type IPointLightHandle } from "@/game/world/lights/PooledPointLight";
import useDisposable from "../shared/useDisposable";
import useEffectLifetime from "../shared/useEffectLifetime";
import { createGlowMaterial } from "../shared/effect-materials";
import { scatterInDisc } from "../shared/effect-layout";
import { createSeededRandom, seedFromString } from "../shared/effect-seed";
import { easeOutCubic, effectProgress, fadeEnvelope } from "../shared/effect-timeline";
import { flameTongueHeight } from "./spell-visual-motion";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ CircleGeometry, ConeGeometry, Group, Mesh, OctahedronGeometry, RingGeometry });

const FLAME_COUNT = 11;
const EMBER_COUNT = 8;
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

/**
 * Hellfire: flames erupting out of the ground across the struck circle —
 * tongues of fire licking up one after another round a central pillar,
 * each a flickering cone with a paler heart, over a glowing pool of fire
 * with a burning rim, embers flying up, and a roaring, flickering light.
 */
export default function FlameEruptionVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const flameRefs = useRef<(Mesh | null)[]>([]);
  const heartRefs = useRef<(Mesh | null)[]>([]);
  const emberRefs = useRef<(Mesh | null)[]>([]);
  const poolRef = useRef<Group | null>(null);
  const lightRef = useRef<IPointLightHandle | null>(null);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);
  const radius: number = Math.max(1, effect.radius);

  const flameGeometry = useDisposable(() => new ConeGeometry(0.32, 1, 8, 1, true).translate(0, 0.5, 0), []);
  const emberGeometry = useDisposable(() => new OctahedronGeometry(0.06, 0), []);
  const flameMaterial = useDisposable(() => createGlowMaterial(style.color, 0.75), [style.color]);
  const heartMaterial = useDisposable(() => createGlowMaterial(style.accent_color, 0.8), [style.accent_color]);
  const poolMaterial = useDisposable(() => createGlowMaterial(style.color, 0.3), [style.color]);
  const rimMaterial = useDisposable(() => createGlowMaterial(style.accent_color, 0.5), [style.accent_color]);

  // Where each flame licks up, how tall and when, dealt from the effect's id
  const { flames, embers } = useMemo(() => {
    const random = createSeededRandom(seedFromString(effect.effect_id));
    const spots = scatterInDisc(random, FLAME_COUNT - 1, radius * 0.9, 0.4);
    return {
      // A tall pillar in the middle, then the rest across the circle
      flames: [[0, 0] as [number, number], ...spots].map(([x, z], index) => ({
        x,
        z,
        height: index === 0 ? 3.2 : 1.2 + random() * 1.4,
        width: index === 0 ? 1.6 : 0.8 + random() * 0.6,
        delay: index === 0 ? 0 : random() * 0.3,
        flicker: random() * Math.PI * 2,
      })),
      embers: scatterInDisc(random, EMBER_COUNT, radius * 0.8).map(([x, z]) => ({
        x,
        z,
        rise: 2 + random() * 2.5,
        delay: random() * 0.4,
      })),
    };
  }, [effect.effect_id, radius]);

  useFrame((state) => {
    const progress: number = effectProgress(effect.started_at_ms, performance.now(), style.duration_ms);
    const t: number = state.clock.elapsedTime;
    const fade: number = fadeEnvelope(progress, 0.06, 0.4);
    flames.forEach((flame, index) => {
      const height: number = flameTongueHeight(progress, flame.delay) * flame.height;
      const flicker: number = 1 + Math.sin(t * 22 + flame.flicker) * 0.15;
      flameRefs.current[index]?.scale.set(flame.width * flicker, Math.max(0.001, height), flame.width * flicker);
      heartRefs.current[index]?.scale.set(flame.width * 0.5, Math.max(0.001, height * 0.6 * flicker), flame.width * 0.5);
    });
    embers.forEach((ember, index) => {
      const mesh = emberRefs.current[index];
      if (!mesh) return;
      const life: number = Math.max(0, (progress - ember.delay) / (1 - ember.delay));
      mesh.position.set(ember.x * (1 + life * 0.3), life * ember.rise, ember.z * (1 + life * 0.3));
      mesh.scale.setScalar(life > 0 && life < 1 ? 1 - life : 0.001);
    });
    poolRef.current?.scale.setScalar(Math.max(0.05, easeOutCubic(Math.min(1, progress / 0.2)) * radius));
    poolMaterial.opacity = 0.32 * fade * (1 + Math.sin(t * 15) * 0.2);
    rimMaterial.opacity = 0.55 * fade;
    if (lightRef.current) {
      lightRef.current.intensity = style.light_intensity * fade * (1 + Math.sin(t * 27) * 0.18);
    }
    finishIfDone(progress);
  });

  return (
    <group position={effect.position}>
      {flames.map((flame, index) => (
        <group key={index} position={[flame.x, 0, flame.z]}>
          <mesh
            ref={(mesh) => {
              flameRefs.current[index] = mesh;
            }}
            geometry={flameGeometry}
            material={flameMaterial}
            scale={0.001}
          />
          <mesh
            ref={(mesh) => {
              heartRefs.current[index] = mesh;
            }}
            geometry={flameGeometry}
            material={heartMaterial}
            scale={0.001}
          />
        </group>
      ))}
      {embers.map((ember, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            emberRefs.current[index] = mesh;
          }}
          geometry={emberGeometry}
          material={heartMaterial}
          scale={0.001}
        />
      ))}
      {/* The pool of fire and its burning rim */}
      <group ref={poolRef}>
        <mesh material={poolMaterial} position={[0, 0.05, 0]} rotation={FLAT}>
          <circleGeometry args={[1, 40]} />
        </mesh>
        <mesh material={rimMaterial} position={[0, 0.06, 0]} rotation={FLAT}>
          <ringGeometry args={[0.9, 1, 48]} />
        </mesh>
      </group>
      <PooledPointLight
        ref={lightRef}
        position={[0, 1.5, 0]}
        color={style.color}
        intensity={0}
        distance={radius + 8}
        decay={2}
      />
    </group>
  );
}
