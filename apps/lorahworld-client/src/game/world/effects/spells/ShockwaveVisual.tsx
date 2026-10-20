"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { DodecahedronGeometry, Mesh, RingGeometry, Group} from "three";
import useDisposable from "../shared/useDisposable";
import useEffectLifetime from "../shared/useEffectLifetime";
import { createGlowMaterial, createRockMaterial, createVeilMaterial } from "../shared/effect-materials";
import { createSeededRandom, seedFromString } from "../shared/effect-seed";
import { easeOutCubic, effectProgress } from "../shared/effect-timeline";
import { rockHopHeight } from "./spell-visual-motion";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ DodecahedronGeometry, Group, Mesh, RingGeometry });

const ROCK_COUNT = 16;
/** How much of the effect the wave takes to sweep out to the radius. */
const WAVE_SECONDS_FRACTION = 0.65;
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

/**
 * Earthquake: the ground heaving out from the caster — a thick ring of
 * churned earth racing out to the quake's reach with a cloud of dust
 * rolling behind it, and rocks thrown up out of the ground as the wave
 * passes under them, tumbling back down.
 */
export default function ShockwaveVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const waveRef = useRef<Mesh | null>(null);
  const dustRef = useRef<Mesh | null>(null);
  const rockRefs = useRef<(Mesh | null)[]>([]);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);
  const radius: number = Math.max(1, effect.radius);

  const rockGeometry = useDisposable(() => new DodecahedronGeometry(1, 0), []);
  const rockMaterial = useDisposable(() => createRockMaterial(style.color), [style.color]);
  const waveMaterial = useDisposable(() => createVeilMaterial(style.color, 0.6), [style.color]);
  const dustMaterial = useDisposable(() => createGlowMaterial(style.accent_color, 0.3), [style.accent_color]);
  // Each rock's place (as a fraction of the reach), size and leap
  const rocks = useMemo(() => {
    const random = createSeededRandom(seedFromString(effect.effect_id));
    return Array.from({ length: ROCK_COUNT }, (_, index) => ({
      angle: (index / ROCK_COUNT) * Math.PI * 2 + random() * 0.4,
      reach: 0.25 + random() * 0.7,
      size: 0.12 + random() * 0.18,
      leap: 0.5 + random() * 0.9,
      spin: random() * 6,
    }));
  }, [effect.effect_id]);

  useFrame(() => {
    const progress: number = effectProgress(effect.started_at_ms, performance.now(), style.duration_ms);
    const wave: number = easeOutCubic(Math.min(1, progress / WAVE_SECONDS_FRACTION));
    const waveRadius: number = Math.max(0.05, wave * radius);
    if (waveRef.current) {
      waveRef.current.scale.setScalar(waveRadius);
      // The heave: the ring rides up out of the ground as it goes
      waveRef.current.position.y = 0.05 + Math.sin(wave * Math.PI) * 0.15;
    }
    waveMaterial.opacity = 0.65 * (1 - progress);
    dustRef.current?.scale.setScalar(Math.max(0.05, easeOutCubic(Math.min(1, progress / 0.85)) * radius * 1.08));
    dustMaterial.opacity = 0.32 * (1 - progress);
    rocks.forEach((rock, index) => {
      const mesh = rockRefs.current[index];
      if (!mesh) return;
      const hop: number = rockHopHeight(wave, rock.reach);
      const distance: number = rock.reach * radius;
      mesh.position.set(Math.cos(rock.angle) * distance, -rock.size + hop * (rock.leap + rock.size), Math.sin(rock.angle) * distance);
      mesh.rotation.set(hop * rock.spin, rock.angle, hop * rock.spin * 0.5);
      mesh.scale.setScalar(hop > 0 ? rock.size : 0.001);
    });
    finishIfDone(progress);
  });

  return (
    <group position={effect.position}>
      {/* The wave of churned earth */}
      <mesh ref={waveRef} material={waveMaterial} rotation={FLAT}>
        <ringGeometry args={[0.78, 1, 64]} />
      </mesh>
      {/* The dust rolling behind it */}
      <mesh ref={dustRef} material={dustMaterial} position={[0, 0.25, 0]} rotation={FLAT}>
        <ringGeometry args={[0.6, 1, 64]} />
      </mesh>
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
