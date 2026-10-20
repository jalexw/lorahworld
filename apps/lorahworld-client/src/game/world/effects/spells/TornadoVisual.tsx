"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { ConeGeometry, DodecahedronGeometry, Mesh, RingGeometry, TorusGeometry, Group } from "three";
import useDisposable from "../shared/useDisposable";
import useEffectLifetime from "../shared/useEffectLifetime";
import { createGlowMaterial, createRockMaterial } from "../shared/effect-materials";
import { createSeededRandom, seedFromString } from "../shared/effect-seed";
import { easeOutCubic, effectProgress, fadeEnvelope, loopPhase } from "../shared/effect-timeline";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ ConeGeometry, DodecahedronGeometry, Group, Mesh, RingGeometry, TorusGeometry });

const COLUMN_HEIGHT = 7;
/** Rings of whirling air stacked up the funnel. */
const RING_COUNT = 8;
const DEBRIS_COUNT = 9;
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

/**
 * Waldgose — Frieren's tornado magic: a funnel of wind spun up on the
 * struck spot, narrow at the ground and flaring wide overhead, its whirling
 * rings swaying as the column snakes, debris whipped round and up it, and a
 * ring of dust blown out across the ground. It grows in a breath, howls,
 * and blows itself out wide and thin.
 */
export default function TornadoVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const columnRef = useRef<Group | null>(null);
  const ringRefs = useRef<(Mesh | null)[]>([]);
  const debrisRefs = useRef<(Mesh | null)[]>([]);
  const dustRef = useRef<Mesh | null>(null);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);
  const radius: number = Math.max(1, effect.radius);
  const topRadius: number = radius * 0.7;

  const ringGeometry = useDisposable(() => new TorusGeometry(1, 0.06, 5, 28), []);
  const debrisGeometry = useDisposable(() => new DodecahedronGeometry(0.09, 0), []);
  const ringMaterial = useDisposable(() => createGlowMaterial(style.color, 0.45), [style.color]);
  const funnelMaterial = useDisposable(() => createGlowMaterial(style.accent_color, 0.18), [style.accent_color]);
  const dustMaterial = useDisposable(() => createGlowMaterial(style.color, 0.35), [style.color]);
  const debrisMaterial = useDisposable(() => createRockMaterial("#8a7d66"), []);
  const debris = useMemo(() => {
    const random = createSeededRandom(seedFromString(effect.effect_id));
    return Array.from({ length: DEBRIS_COUNT }, () => ({ phase: random(), angle: random() * Math.PI * 2 }));
  }, [effect.effect_id]);

  /** The funnel's radius at a height up it (0..1). */
  const widthAt = (heightFraction: number): number => 0.35 + (topRadius - 0.35) * heightFraction * heightFraction;

  useFrame(() => {
    const now: number = performance.now();
    const progress: number = effectProgress(effect.started_at_ms, now, style.duration_ms);
    const t: number = (now - effect.started_at_ms) / 1000;
    const grow: number = easeOutCubic(Math.min(1, progress / 0.18));
    const fade: number = fadeEnvelope(progress, 0.08, 0.3);
    // Blowing itself out at the end: flaring wider as it thins
    const blowOut: number = 1 + Math.max(0, progress - 0.7) * 1.5;
    const column = columnRef.current;
    if (column) column.scale.set(blowOut, grow, blowOut);
    ringRefs.current.forEach((ring, index) => {
      if (!ring) return;
      const h: number = index / (RING_COUNT - 1);
      const width: number = widthAt(h);
      // The column snakes: each ring sways a little more the higher it is
      ring.position.set(Math.sin(t * 3 + h * 2.5) * 0.5 * h, h * COLUMN_HEIGHT, Math.cos(t * 2.4 + h * 2) * 0.5 * h);
      ring.scale.set(width, width, 1);
      ring.rotation.z = t * (14 - h * 6) + index;
    });
    ringMaterial.opacity = 0.45 * fade;
    funnelMaterial.opacity = 0.2 * fade;
    debris.forEach((piece, index) => {
      const mesh = debrisRefs.current[index];
      if (!mesh) return;
      const climb: number = loopPhase(t, 1.1, piece.phase);
      const angle: number = piece.angle + t * 9;
      const width: number = widthAt(climb) * 1.05;
      mesh.position.set(Math.cos(angle) * width, climb * COLUMN_HEIGHT * 0.85, Math.sin(angle) * width);
      mesh.rotation.set(t * 7 + index, t * 5, 0);
      mesh.scale.setScalar(fade);
    });
    dustRef.current?.scale.setScalar(Math.max(0.05, easeOutCubic(progress) * radius));
    dustMaterial.opacity = 0.4 * (1 - progress);
    finishIfDone(progress);
  });

  return (
    <group position={effect.position}>
      <group ref={columnRef}>
        {Array.from({ length: RING_COUNT }, (_, index) => (
          <mesh
            key={index}
            ref={(mesh) => {
              ringRefs.current[index] = mesh;
            }}
            geometry={ringGeometry}
            material={ringMaterial}
            rotation={FLAT}
          />
        ))}
        {/* The funnel's faint body, flaring up from a point at the ground */}
        <mesh material={funnelMaterial} position={[0, COLUMN_HEIGHT / 2, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[topRadius, COLUMN_HEIGHT, 20, 1, true]} />
        </mesh>
      </group>
      {debris.map((_, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            debrisRefs.current[index] = mesh;
          }}
          geometry={debrisGeometry}
          material={debrisMaterial}
        />
      ))}
      {/* Dust blown out across the ground */}
      <mesh ref={dustRef} material={dustMaterial} position={[0, 0.06, 0]} rotation={FLAT}>
        <ringGeometry args={[0.8, 1, 48]} />
      </mesh>
    </group>
  );
}
