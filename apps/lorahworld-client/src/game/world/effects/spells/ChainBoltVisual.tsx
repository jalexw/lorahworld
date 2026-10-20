"use client";

import { useLayoutEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { CylinderGeometry, Group, Mesh, SphereGeometry } from "three";
import PooledPointLight, { type IPointLightHandle } from "@/game/world/lights/PooledPointLight";
import useDisposable from "../shared/useDisposable";
import useEffectLifetime from "../shared/useEffectLifetime";
import { createCoreMaterial, createGlowMaterial } from "../shared/effect-materials";
import { placeSegment, type TPoint3 } from "../shared/effect-layout";
import { createSeededRandom, seedFromString } from "../shared/effect-seed";
import { effectProgress } from "../shared/effect-timeline";
import { buildChainBolt, chainLeapFlash } from "./chain-bolt";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ CylinderGeometry, Group, Mesh, SphereGeometry });

const CORE_THICKNESS = 0.06;
const GLOW_THICKNESS = 0.3;
/** How big the spark bursting off each foe struck grows. */
const BURST_RADIUS = 0.55;

interface IBoltPiece {
  readonly from: TPoint3;
  readonly to: TPoint3;
  readonly leap: number;
}

/**
 * Chain Lightning: a jagged bolt racing from the caster's hand to the first
 * foe and leaping on from foe to foe along the way it went (the event's
 * `path`), each leap flickering in a beat after the one before, a spark
 * bursting off every foe it strikes and a flash lighting the first. Drawn
 * in world space, since it runs between several points.
 */
export default function ChainBoltVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const leapRefs = useRef<(Group | null)[]>([]);
  const burstRefs = useRef<(Mesh | null)[]>([]);
  const coreRefs = useRef<(Mesh | null)[]>([]);
  const glowRefs = useRef<(Mesh | null)[]>([]);
  const lightRef = useRef<IPointLightHandle | null>(null);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);

  const unitSegment = useDisposable(() => new CylinderGeometry(0.5, 0.5, 1, 6, 1, true), []);
  const coreMaterial = useDisposable(() => createCoreMaterial(style.accent_color), [style.accent_color]);
  const glowMaterial = useDisposable(() => createGlowMaterial(style.color, 0.5), [style.color]);
  const burstMaterial = useDisposable(() => createGlowMaterial(style.accent_color, 0.8), [style.accent_color]);

  // The way it went; without one, a short bolt down onto the point
  const path = useMemo((): TPoint3[] => {
    const [x, y, z] = effect.position;
    return effect.path && effect.path.length >= 2
      ? effect.path.map((point): TPoint3 => [...point])
      : [[x, y + 3, z], [x, y, z]];
  }, [effect.path, effect.position]);
  const leaps = useMemo(
    () => buildChainBolt(createSeededRandom(seedFromString(effect.effect_id)), path),
    [effect.effect_id, path],
  );
  const pieces = useMemo(
    (): IBoltPiece[] =>
      leaps.flatMap((leap) =>
        leap.points.slice(1).map((to, index) => ({ from: leap.points[index]!, to, leap: leap.index })),
      ),
    [leaps],
  );

  // Lay every piece once; only which leaps show changes after
  useLayoutEffect(() => {
    pieces.forEach((piece, index) => {
      const core = coreRefs.current[index];
      const glow = glowRefs.current[index];
      if (core) placeSegment(core, piece.from, piece.to, CORE_THICKNESS);
      if (glow) placeSegment(glow, piece.from, piece.to, GLOW_THICKNESS);
    });
  }, [pieces]);

  useFrame(() => {
    const now: number = performance.now();
    const elapsed: number = now - effect.started_at_ms;
    let brightest: number = 0;
    leaps.forEach((leap) => {
      const flash: number = chainLeapFlash(leap.index, elapsed, style.duration_ms);
      brightest = Math.max(brightest, flash);
      const group = leapRefs.current[leap.index];
      if (group) group.visible = flash > 0.1;
      const burst = burstRefs.current[leap.index];
      if (burst) {
        burst.visible = flash > 0.02;
        burst.scale.setScalar(Math.max(0.01, flash * BURST_RADIUS));
      }
    });
    glowMaterial.opacity = 0.5 * brightest;
    if (lightRef.current) {
      lightRef.current.intensity = style.light_intensity * chainLeapFlash(0, elapsed, style.duration_ms);
    }
    finishIfDone(effectProgress(effect.started_at_ms, now, style.duration_ms));
  });

  return (
    <group>
      {leaps.map((leap) => (
        <group
          key={leap.index}
          ref={(group) => {
            leapRefs.current[leap.index] = group;
          }}
          visible={false}
        >
          {pieces.map((piece, index) =>
            piece.leap === leap.index ? (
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
            ) : null,
          )}
        </group>
      ))}
      {/* A spark bursting off every foe struck */}
      {leaps.map((leap) => (
        <mesh
          key={`burst-${leap.index}`}
          ref={(mesh) => {
            burstRefs.current[leap.index] = mesh;
          }}
          material={burstMaterial}
          position={leap.points[leap.points.length - 1]!}
          visible={false}
        >
          <sphereGeometry args={[1, 10, 8]} />
        </mesh>
      ))}
      <PooledPointLight
        ref={lightRef}
        position={path[1] ?? path[0]!}
        color={style.color}
        intensity={0}
        distance={12}
        decay={2}
      />
    </group>
  );
}
