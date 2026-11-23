"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { ConeGeometry, Group, Quaternion, Vector3, type BufferGeometry } from "three";
import { getSpellDefinition } from "@lorahworld/common/Combat";
import PooledPointLight, { type IPointLightHandle } from "@/game/world/lights/PooledPointLight";
import useDisposable from "../shared/useDisposable";
import useEffectLifetime from "../shared/useEffectLifetime";
import { createGlowMaterial } from "../shared/effect-materials";
import { easeOutCubic, effectProgress, fadeEnvelope } from "../shared/effect-timeline";
import { twoSidedGeometry } from "../shared/two-sided-geometry";
import { unitBetween } from "../particles/spell-particle-context";
import type { SpellVisualProps } from "./SpellVisualProps";

extend({ Group });

/** The cone is built along +Z from its apex; this turns +Z onto the breath's axis. */
const CONE_AXIS = new Vector3(0, 0, 1);
/** How much of the effect the breath takes to reach its full range. */
const REACH_FRACTION = 0.35;

/**
 * A unit-long open cone with its apex at the origin and its mouth at +Z,
 * `half_angle` wide — seen from inside too (the caster stands at its apex).
 */
function createBreathCone(half_angle: number): BufferGeometry {
  const cone = new ConeGeometry(Math.tan(half_angle), 1, 28, 1, true);
  // Apex to the origin, then the mouth out along +Z
  cone.translate(0, -0.5, 0);
  cone.rotateX(-Math.PI / 2);
  const geometry: BufferGeometry = twoSidedGeometry(cone);
  cone.dispose();
  return geometry;
}

/**
 * A breath or a wave (Dragon's Breath, Tidal Wave): a cone of the spell's
 * light roaring out from the caster's chest along the way they aimed, to
 * its range and as wide as the spell — an outer veil and a brighter core —
 * lighting what it fills, then guttering out. The particles that fill it
 * (flame, spray) are the particle system's.
 */
export default function ConeBlastVisual({ effect, style, onFinished }: SpellVisualProps): ReactElement {
  const groupRef = useRef<Group | null>(null);
  const lightRef = useRef<IPointLightHandle | null>(null);
  const finishIfDone = useEffectLifetime(effect.effect_id, style.duration_ms, onFinished);
  const range: number = Math.max(1, effect.radius);
  const spell = getSpellDefinition(effect.spell_id);
  const half_angle: number = spell.effect.kind === "cone_strike" ? spell.effect.half_angle_radians : 0.4;

  const outerGeometry = useDisposable(() => createBreathCone(half_angle), [half_angle]);
  const coreGeometry = useDisposable(() => createBreathCone(half_angle * 0.55), [half_angle]);
  const outerMaterial = useDisposable(() => createGlowMaterial(style.color, 0.35), [style.color]);
  const coreMaterial = useDisposable(() => createGlowMaterial(style.accent_color, 0.45), [style.accent_color]);
  const { origin, turn } = useMemo(() => {
    const path = effect.path ?? [];
    const from = path[0] ?? effect.position;
    const to = path[path.length - 1] ?? effect.position;
    const direction = unitBetween(from, to);
    return {
      origin: from,
      turn: new Quaternion().setFromUnitVectors(CONE_AXIS, new Vector3(...direction)),
    };
  }, [effect.path, effect.position]);

  useFrame(() => {
    const progress: number = effectProgress(effect.started_at_ms, performance.now(), style.duration_ms);
    const reach: number = Math.max(0.05, easeOutCubic(Math.min(1, progress / REACH_FRACTION)) * range);
    const fade: number = fadeEnvelope(progress, 0.04, 0.55);
    groupRef.current?.scale.setScalar(reach);
    outerMaterial.opacity = 0.32 * fade;
    coreMaterial.opacity = 0.45 * fade;
    if (lightRef.current) lightRef.current.intensity = style.light_intensity * fade;
    finishIfDone(progress);
  });

  return (
    <group position={origin}>
      <group ref={groupRef} quaternion={turn}>
        <mesh geometry={outerGeometry} material={outerMaterial} />
        <mesh geometry={coreGeometry} material={coreMaterial} />
        <PooledPointLight
          ref={lightRef}
          position={[0, 0, 0.5]}
          color={style.color}
          intensity={0}
          distance={range + 3}
          decay={2}
        />
      </group>
    </group>
  );
}
