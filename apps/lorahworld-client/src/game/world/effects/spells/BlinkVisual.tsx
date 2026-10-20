"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { CylinderGeometry, DoubleSide, Group, Mesh, RingGeometry, SphereGeometry } from "three";
import PooledPointLight, { type IPointLightHandle } from "@/game/world/lights/PooledPointLight";
import useDisposable from "../shared/useDisposable";
import useEffectLifetime from "../shared/useEffectLifetime";
import { createGlowMaterial } from "../shared/effect-materials";
import { placeSegment, type TPoint3 } from "../shared/effect-layout";
import { easeOutCubic, effectProgress } from "../shared/effect-timeline";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ CylinderGeometry, Group, Mesh, RingGeometry, SphereGeometry });

/** How much of the effect the caster takes to vanish, and to appear. */
const VANISH_FRACTION = 0.35;
const APPEAR_FRACTION = 0.45;
/** How long the streak between the two places lingers. */
const STREAK_FRACTION = 0.3;
const STREAK_THICKNESS = 0.12;

/**
 * Blink: a ring of light opening where the caster stood (stood on its
 * edge, facing the way they went), a glowing sphere collapsing into it as
 * they vanish, a faint streak to where they reappear, and there a burst
 * of light and a second ring spreading out — the two ends of the event's
 * `path`. Drawn in world space, since it spans two places.
 */
export default function BlinkVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const vanishRef = useRef<Mesh | null>(null);
  const appearRef = useRef<Mesh | null>(null);
  const fromRingRef = useRef<Mesh | null>(null);
  const toRingRef = useRef<Mesh | null>(null);
  const streakRef = useRef<Mesh | null>(null);
  const lightRef = useRef<IPointLightHandle | null>(null);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);

  const unitSegment = useDisposable(() => new CylinderGeometry(0.5, 0.5, 1, 6, 1, true), []);
  const sphereMaterial = useDisposable(() => createGlowMaterial(style.color, 0.6), [style.color]);
  const ringMaterial = useDisposable(() => {
    // Stood on its edge, so it must show from behind too
    const material = createGlowMaterial(style.accent_color, 0.8);
    material.side = DoubleSide;
    return material;
  }, [style.accent_color]);
  const streakMaterial = useDisposable(() => createGlowMaterial(style.accent_color, 0.9), [style.accent_color]);

  // Where they stood and where they arrived; without a path, both at the point
  const [from, to] = useMemo((): [TPoint3, TPoint3] => {
    const path = effect.path;
    const first: TPoint3 = path?.[0] ? [...path[0]] : [...effect.position];
    const last: TPoint3 = path && path.length >= 2 ? [...path[path.length - 1]!] : first;
    return [first, last];
  }, [effect.path, effect.position]);
  // The rings face the way they went
  const facing: number = Math.atan2(to[0] - from[0], to[2] - from[2]);
  const travelled: boolean = Math.hypot(to[0] - from[0], to[2] - from[2]) > 0.05;

  useFrame(() => {
    const progress: number = effectProgress(effect.started_at_ms, performance.now(), style.duration_ms);
    const vanish: number = Math.min(1, progress / VANISH_FRACTION);
    vanishRef.current?.scale.setScalar(Math.max(0.01, 0.7 * (1 - easeOutCubic(vanish))));
    fromRingRef.current?.scale.setScalar(Math.max(0.01, 0.4 + easeOutCubic(vanish) * 0.6));
    const appear: number = easeOutCubic(Math.min(1, progress / APPEAR_FRACTION));
    appearRef.current?.scale.setScalar(Math.max(0.01, appear * 0.9));
    toRingRef.current?.scale.setScalar(Math.max(0.01, 0.3 + appear * 1.2));
    sphereMaterial.opacity = 0.6 * (1 - progress);
    ringMaterial.opacity = 0.8 * (1 - progress);
    const streak = streakRef.current;
    if (streak) {
      streak.visible = travelled && progress < STREAK_FRACTION;
      streakMaterial.opacity = 0.9 * (1 - progress / STREAK_FRACTION);
    }
    if (lightRef.current) lightRef.current.intensity = style.light_intensity * (1 - progress);
    finishIfDone(progress);
  });

  return (
    <group>
      <group position={from} rotation={[0, facing, 0]}>
        <mesh ref={vanishRef} material={sphereMaterial}>
          <sphereGeometry args={[1, 14, 10]} />
        </mesh>
        <mesh ref={fromRingRef} material={ringMaterial}>
          <ringGeometry args={[0.8, 1, 40]} />
        </mesh>
      </group>
      <mesh
        ref={(mesh) => {
          streakRef.current = mesh;
          if (mesh && travelled) placeSegment(mesh, from, to, STREAK_THICKNESS);
        }}
        geometry={unitSegment}
        material={streakMaterial}
        visible={false}
      />
      <group position={to} rotation={[0, facing, 0]}>
        <mesh ref={appearRef} material={sphereMaterial}>
          <sphereGeometry args={[1, 14, 10]} />
        </mesh>
        <mesh ref={toRingRef} material={ringMaterial}>
          <ringGeometry args={[0.8, 1, 40]} />
        </mesh>
        <PooledPointLight ref={lightRef} color={style.color} intensity={0} distance={8} decay={2} />
      </group>
    </group>
  );
}
