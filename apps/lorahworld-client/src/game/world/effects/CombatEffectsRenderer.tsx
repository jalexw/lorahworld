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

extend({ Mesh, MeshBasicMaterial, SphereGeometry });

/** Look of each effect kind: color, final blast radius, and duration. */
const EFFECT_STYLES = {
  fireball_impact: {
    color: "#ff7a1a",
    coreColor: "#ffd23f",
    radius: 1.4,
    durationMs: 450,
    lightIntensity: 14,
  },
  waterball_impact: {
    color: "#1ac8ff",
    coreColor: "#c9f6ff",
    radius: 1.3,
    durationMs: 400,
    lightIntensity: 8,
  },
  // A gust scatters wide and fast, but there is little to light
  wind_gust_impact: {
    color: "#b8f5e6",
    coreColor: "#f2fffb",
    radius: 1.6,
    durationMs: 320,
    lightIntensity: 3,
  },
  // A boulder shatters into a tight, dusty burst with no glow of its own
  rock_blast_impact: {
    color: "#8c7351",
    coreColor: "#d9c9a2",
    radius: 1.2,
    durationMs: 500,
    lightIntensity: 2,
  },
  // A healing orb bursts into a soft, slow green bloom wherever it lands
  healing_orb_impact: {
    color: "#5ee878",
    coreColor: "#d8ffe0",
    radius: 1.3,
    durationMs: 480,
    lightIntensity: 6,
  },
  // An arrow striking home: a small, quick puff of dust and splinters
  arrow_impact: {
    color: "#b89a6a",
    coreColor: "#efe2c4",
    radius: 0.45,
    durationMs: 260,
    lightIntensity: 1,
  },
  // Healing landing on someone: a gentle glow blooming from their body,
  // smaller and longer than a burst so it reads as mending, not an impact
  heal_glow: {
    color: "#8effa6",
    coreColor: "#ffffff",
    radius: 0.9,
    durationMs: 650,
    lightIntensity: 5,
  },
  mob_death: {
    color: "#b8f5c0",
    coreColor: "#ffffff",
    radius: 1.0,
    durationMs: 350,
    lightIntensity: 4,
  },
} as const;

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
  const style = EFFECT_STYLES[effect.kind];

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

/** Renders the transient combat effects (explosions, death poofs). */
export default function CombatEffectsRenderer(): ReactElement {
  const effects = useCombatEffectsStore((state) => state.effects);

  return (
    <>
      {effects.map((effect: CombatEffect) => (
        <ExplosionEffect key={effect.effect_id} effect={effect} />
      ))}
    </>
  );
}
