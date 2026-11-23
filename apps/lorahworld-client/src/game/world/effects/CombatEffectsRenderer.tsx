"use client";

import { useEffect, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  type Group,
} from "three";
import useCombatEffectsStore, {
  type CombatEffect,
} from "@/stores/useCombatEffectsStore";
import PooledPointLight, {
  type IPointLightHandle,
} from "@/game/world/lights/PooledPointLight";
import { getCombatEffectStyle } from "./combat-effect-styles";
import SpellEffectsRenderer from "./spells/SpellEffectsRenderer";
import SpellParticles from "./particles/SpellParticles";

extend({ Mesh, MeshBasicMaterial, SphereGeometry });

export { EFFECT_STYLES } from "./combat-effect-styles";

export interface ExplosionEffectProps {
  effect: CombatEffect;
  /**
   * Called once the animation has played out (and again as a fallback if
   * frames stop); defaults to removing the effect from the store.
   */
  onFinished?: (effect_id: string) => void;
}

function clearEffectFromStore(effect_id: string): void {
  useCombatEffectsStore.getState().clearEffect(effect_id);
}

/**
 * A one-shot expanding, fading blast sphere. Removes itself from the store
 * once its animation has played out.
 */
export function ExplosionEffect({
  effect,
  onFinished = clearEffectFromStore,
}: ExplosionEffectProps): ReactElement {
  const groupRef = useRef<Group | null>(null);
  const shellMaterialRef = useRef<MeshBasicMaterial | null>(null);
  const coreMaterialRef = useRef<MeshBasicMaterial | null>(null);
  const lightRef = useRef<IPointLightHandle | null>(null);
  const style = getCombatEffectStyle(effect.kind);

  // Guarantee cleanup even if the tab is backgrounded and frames stop
  useEffect(() => {
    const timeout = setTimeout(
      () => onFinished(effect.effect_id),
      style.durationMs + 250,
    );
    return () => clearTimeout(timeout);
  }, [effect.effect_id, style.durationMs, onFinished]);

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const progress: number = Math.min(
      1,
      (performance.now() - effect.started_at_ms) / style.durationMs,
    );
    // Ease out: fast initial expansion that settles at the full radius
    const eased: number = 1 - Math.pow(1 - progress, 3);
    group.scale.setScalar(Math.max(0.05, eased * style.radius));
    const fade: number = 1 - progress;
    if (shellMaterialRef.current) {
      shellMaterialRef.current.opacity = 0.6 * fade;
    }
    if (coreMaterialRef.current) {
      coreMaterialRef.current.opacity = 0.9 * fade;
    }
    if (lightRef.current) {
      lightRef.current.intensity = style.lightIntensity * fade;
    }
    if (progress >= 1) {
      onFinished(effect.effect_id);
    }
  });

  return (
    <group position={effect.position}>
      <group ref={groupRef}>
        <mesh>
          <sphereGeometry args={[1, 16, 12]} />
          <meshBasicMaterial
            ref={shellMaterialRef}
            color={style.color}
            transparent
            opacity={0.6}
          />
        </mesh>
        <mesh scale={0.55}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshBasicMaterial
            ref={coreMaterialRef}
            color={style.coreColor}
            transparent
            opacity={0.9}
          />
        </mesh>
      </group>
      <PooledPointLight
        ref={lightRef}
        color={style.color}
        intensity={style.lightIntensity}
        distance={9}
        decay={2}
      />
    </group>
  );
}

/**
 * Renders the transient combat effects: impact blasts, heal glows and death
 * poofs, the spells' own visuals (buff sparkles, aura rings and the great
 * strikes — `spells/`), and the particles all of them shed, with the
 * projectiles' trails (`particles/`).
 */
export default function CombatEffectsRenderer(): ReactElement {
  const effects = useCombatEffectsStore((state) => state.effects);

  return (
    <>
      {effects.map((effect: CombatEffect) => (
        <ExplosionEffect key={effect.effect_id} effect={effect} />
      ))}
      <SpellEffectsRenderer />
      <SpellParticles />
    </>
  );
}
