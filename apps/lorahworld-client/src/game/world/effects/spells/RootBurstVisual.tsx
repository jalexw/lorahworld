"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { CylinderGeometry, Mesh, RingGeometry } from "three";
import useDisposable from "../shared/useDisposable";
import useEffectLifetime from "../shared/useEffectLifetime";
import { createGlowMaterial, createRockMaterial } from "../shared/effect-materials";
import { placeSegment } from "../shared/effect-layout";
import { createSeededRandom, seedFromString } from "../shared/effect-seed";
import { easeOutCubic, effectProgress, fadeEnvelope } from "../shared/effect-timeline";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ CylinderGeometry, Mesh, RingGeometry });

const ROOT_COUNT = 9;
/** Pieces per root, base to tip. */
const ROOT_PIECES = 3;
const ROOT_COLOR = "#5a3d22";
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

type TPoint = [number, number, number];

/** A root's bend from its base to its tip, as fractions of its height: rising, then curling in over the struck circle. */
const ROOT_BEND: readonly (readonly [up: number, inward: number])[] = [
  [0, 0],
  [0.45, -0.1],
  [0.85, 0.2],
  [1, 0.55],
];

/**
 * Entangling Roots: gnarled roots bursting up out of the ground all round
 * the struck circle and curling in over it like grasping fingers, a ring of
 * green light on the ground where they hold, then sinking back. The leaves
 * and dust they throw are the particle system's.
 */
export default function RootBurstVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const pieceRefs = useRef<(Mesh | null)[]>([]);
  const ringRef = useRef<Mesh | null>(null);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);
  const radius: number = Math.max(1, effect.radius);

  const pieceGeometry = useDisposable(() => new CylinderGeometry(0.6, 1, 1, 6), []);
  const rootMaterial = useDisposable(() => createRockMaterial(ROOT_COLOR), []);
  const ringMaterial = useDisposable(() => createGlowMaterial(style.color, 0.5), [style.color]);
  const roots = useMemo(() => {
    const random = createSeededRandom(seedFromString(effect.effect_id));
    return Array.from({ length: ROOT_COUNT }, (_, index) => {
      const angle: number = (index / ROOT_COUNT) * Math.PI * 2 + random() * 0.5;
      const reach: number = radius * (0.55 + random() * 0.45);
      const out: [number, number] = [Math.cos(angle), Math.sin(angle)];
      const height: number = 1.1 + random() * 0.9;
      return {
        thickness: 0.09 + random() * 0.06,
        delay: random() * 0.15,
        // The bend laid out in the effect's frame: up, and in towards the heart
        points: ROOT_BEND.map(([up, inward]): TPoint => [
          out[0] * (reach - inward * radius * 0.5),
          up * height,
          out[1] * (reach - inward * radius * 0.5),
        ]),
      };
    });
  }, [effect.effect_id, radius]);

  useFrame(() => {
    const progress: number = effectProgress(effect.started_at_ms, performance.now(), style.duration_ms);
    const sink: number = progress > 0.65 ? Math.max(0, 1 - (progress - 0.65) / 0.35) : 1;
    roots.forEach((root, r) => {
      const grow: number = easeOutCubic(Math.min(1, Math.max(0, (progress - root.delay) / 0.25))) * sink;
      const [base] = root.points;
      // Each point drawn the share of the way up from the base the root has grown
      const at = (index: number): TPoint => {
        const point: TPoint = root.points[index]!;
        return [
          base![0] + (point[0] - base![0]) * grow,
          base![1] + (point[1] - base![1]) * grow - (1 - sink) * 0.6,
          base![2] + (point[2] - base![2]) * grow,
        ];
      };
      for (let piece = 0; piece < ROOT_PIECES; piece++) {
        const mesh = pieceRefs.current[r * ROOT_PIECES + piece];
        if (!mesh) continue;
        mesh.visible = grow > 0.01;
        if (!mesh.visible) continue;
        // Tapering towards the tip
        placeSegment(mesh, at(piece), at(piece + 1), root.thickness * (1 - piece * 0.28));
      }
    });
    ringRef.current?.scale.setScalar(radius);
    ringMaterial.opacity = 0.5 * fadeEnvelope(progress, 0.1, 0.4);
    finishIfDone(progress);
  });

  return (
    <group position={effect.position}>
      {roots.flatMap((_, r) =>
        Array.from({ length: ROOT_PIECES }, (_, piece) => (
          <mesh
            key={`${r}-${piece}`}
            ref={(mesh) => {
              pieceRefs.current[r * ROOT_PIECES + piece] = mesh;
            }}
            geometry={pieceGeometry}
            material={rootMaterial}
            visible={false}
          />
        )),
      )}
      <mesh ref={ringRef} material={ringMaterial} position={[0, 0.06, 0]} rotation={FLAT}>
        <ringGeometry args={[0.85, 1, 56]} />
      </mesh>
    </group>
  );
}
