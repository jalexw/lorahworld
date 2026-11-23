"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { BoxGeometry, DodecahedronGeometry, Mesh } from "three";
import useDisposable from "../shared/useDisposable";
import useEffectLifetime from "../shared/useEffectLifetime";
import { createRockMaterial, createVeilMaterial } from "../shared/effect-materials";
import { createSeededRandom, seedFromString } from "../shared/effect-seed";
import { easeOutCubic, effectProgress } from "../shared/effect-timeline";
import { groundLine } from "../particles/spell-particle-context";
import { rockHopHeight } from "./spell-visual-motion";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ BoxGeometry, DodecahedronGeometry, Mesh });

/** How many zigzag pieces the crack is drawn in. */
const CRACK_PIECES = 12;
const ROCK_COUNT = 14;
/** How much of the effect the crack takes to run out to its end. */
const SPLIT_FRACTION = 0.4;

type TPoint = [number, number, number];

/**
 * Fissure: the ground splitting in a straight line ahead of the caster — a
 * dark, jagged crack racing out from their feet to the spell's range, and
 * rocks thrown up out of it as the split runs under them, tumbling back.
 * The dust and grit it throws are the particle system's. The crack closes
 * over (fades) as it settles.
 */
export default function GroundCrackVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const pieceRefs = useRef<(Mesh | null)[]>([]);
  const rockRefs = useRef<(Mesh | null)[]>([]);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);

  const pieceGeometry = useDisposable(() => new BoxGeometry(1, 1, 1), []);
  const rockGeometry = useDisposable(() => new DodecahedronGeometry(1, 0), []);
  const crackMaterial = useDisposable(() => createVeilMaterial("#22170d", 0.85), []);
  const rockMaterial = useDisposable(() => createRockMaterial(style.color), [style.color]);
  // The crack's zigzag (in the effect's frame, from the caster's feet) and the rocks along it
  const { points, rocks } = useMemo(() => {
    const random = createSeededRandom(seedFromString(effect.effect_id));
    const [from, to] = groundLine(effect.position, effect.path ?? [], Math.max(1, effect.radius));
    const dx: number = to![0] - from![0];
    const dz: number = to![2] - from![2];
    const length: number = Math.hypot(dx, dz) || 1;
    const side: [number, number] = [-dz / length, dx / length];
    const zigzag: TPoint[] = Array.from({ length: CRACK_PIECES + 1 }, (_, index): TPoint => {
      const t: number = index / CRACK_PIECES;
      const wobble: number = index === 0 ? 0 : (random() - 0.5) * 0.45;
      return [dx * t + side[0] * wobble, 0.03, dz * t + side[1] * wobble];
    });
    return {
      points: zigzag,
      rocks: Array.from({ length: ROCK_COUNT }, () => {
        const t: number = 0.08 + random() * 0.92;
        const offset: number = (random() - 0.5) * 1.2;
        return {
          t,
          x: dx * t + side[0] * offset,
          z: dz * t + side[1] * offset,
          size: 0.1 + random() * 0.16,
          leap: 0.4 + random() * 0.8,
          spin: random() * 6,
        };
      }),
    };
  }, [effect.effect_id, effect.position, effect.path, effect.radius]);

  useFrame(() => {
    const progress: number = effectProgress(effect.started_at_ms, performance.now(), style.duration_ms);
    const front: number = easeOutCubic(Math.min(1, progress / SPLIT_FRACTION));
    const close: number = progress > 0.6 ? Math.max(0, 1 - (progress - 0.6) / 0.4) : 1;
    for (let index = 0; index < CRACK_PIECES; index++) {
      const mesh = pieceRefs.current[index];
      if (!mesh) continue;
      const opened: number = Math.min(1, Math.max(0, front * CRACK_PIECES - index));
      mesh.visible = opened > 0;
      if (!mesh.visible) continue;
      const a: TPoint = points[index]!;
      const b: TPoint = points[index + 1]!;
      const dx: number = (b[0] - a[0]) * opened;
      const dz: number = (b[2] - a[2]) * opened;
      // A thin slab laid flat along the piece, as wide as the split has opened
      mesh.position.set(a[0] + dx / 2, a[1], a[2] + dz / 2);
      mesh.rotation.set(0, Math.atan2(dx, dz), 0);
      mesh.scale.set(0.12 + 0.16 * close * (1 - index / CRACK_PIECES), 0.02, Math.max(1e-3, Math.hypot(dx, dz)));
    }
    crackMaterial.opacity = 0.85 * close;
    rocks.forEach((rock, index) => {
      const mesh = rockRefs.current[index];
      if (!mesh) return;
      const hop: number = rockHopHeight(front, rock.t, 0.3);
      mesh.position.set(rock.x, -rock.size + hop * (rock.leap + rock.size), rock.z);
      mesh.rotation.set(hop * rock.spin, rock.t * 7, hop * rock.spin * 0.5);
      mesh.scale.setScalar(hop > 0 ? rock.size : 0.001);
    });
    finishIfDone(progress);
  });

  return (
    <group position={effect.position}>
      {points.slice(1).map((_, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            pieceRefs.current[index] = mesh;
          }}
          geometry={pieceGeometry}
          material={crackMaterial}
          visible={false}
        />
      ))}
      {rocks.map((_, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            rockRefs.current[index] = mesh;
          }}
          geometry={rockGeometry}
          material={rockMaterial}
          scale={0.001}
        />
      ))}
    </group>
  );
}
