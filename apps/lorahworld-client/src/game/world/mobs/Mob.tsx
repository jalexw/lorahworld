"use client";

import { useEffect, useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group, MeshStandardMaterial } from "three";
import { Color } from "three";
import useMobsStore, { type MobsStoreItem } from "@/stores/useMobsStore";
import { shouldSnapCharacterToTarget } from "@/game/hooks/characterPlacement";
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import { getMobModel, type MobModelRegistryEntry } from "./mob-models";
import MobHealthBar from "./MobHealthBar";
import MobStatusEffectVisuals from "@/game/world/effects/status/MobStatusEffectVisuals";
import useShadowCasterRoot from "@/game/world/atmosphere/lights/useShadowCasterRoot";
import { mobContactShadowRadius, useContactShadow } from "@/game/world/contact-shadows";

/** How long the red damage flash lasts on a mob's body. */
const DAMAGE_FLASH_MS = 180;

const FLASH_COLOR = new Color("#ff2222");
const NO_FLASH_COLOR = new Color("#000000");

export interface MobProps {
  mob_id: string;
}

/**
 * One mob in the scene: extrapolates its position from the latest per-tick
 * server snapshot (position + velocity × elapsed time, smoothed by the same
 * exponential lerp remote players use), turns toward its server-reported
 * facing, and flashes red when damaged. Store updates reach the frame loop
 * through a ref subscription, so per-tick snapshots never re-render React.
 */
export default function Mob({ mob_id }: MobProps): ReactElement | null {
  const groupRef = useRef<Group | null>(null);
  const placedRef = useRef<boolean>(false);
  const mobRef = useRef<MobsStoreItem | null>(null);
  const bodyMaterialRef = useRef<MeshStandardMaterial | null>(null);

  // Mob type never changes for a given mob id; health drives the bar and is
  // cheap to subscribe to (it only changes when damage actually lands).
  const mob_type_id = useMobsStore(
    (state) => state.mobs[mob_id]?.mob_type_id,
  );
  // Nor does its variant (the coat it spawned in)
  const variant_id = useMobsStore((state) => state.mobs[mob_id]?.variant_id);
  // Shorn or woolly: a boolean, so the model re-renders only when it flips
  const shorn: boolean = useMobsStore((state) => state.mobs[mob_id]?.shorn === true);
  const health = useMobsStore((state) => state.mobs[mob_id]?.health);
  const max_health = useMobsStore(
    (state) => state.mobs[mob_id]?.max_health,
  );

  useEffect(() => {
    return useMobsStore.subscribe(
      (state) => state.mobs[mob_id],
      (mob: MobsStoreItem | undefined) => {
        mobRef.current = mob ?? null;
      },
      { fireImmediately: true },
    );
  }, [mob_id]);

  useFrame((_state, delta: number) => {
    const group = groupRef.current;
    const mob = mobRef.current;
    if (!group || !mob) return;

    // Dead-reckon from the last server snapshot, like remote players
    const elapsedSecs: number = (Date.now() - mob.server_timestamp) / 1000;
    const target: [number, number, number] = [
      mob.position[0] + mob.velocity[0] * elapsedSecs,
      mob.position[1] + mob.velocity[1] * elapsedSecs,
      mob.position[2] + mob.velocity[2] * elapsedSecs,
    ];

    const current = group.position;
    if (
      shouldSnapCharacterToTarget(
        placedRef.current,
        [current.x, current.y, current.z],
        target,
      )
    ) {
      current.set(target[0], target[1], target[2]);
      placedRef.current = true;
    } else {
      const lerpFactor: number = 1 - Math.pow(0.01, delta);
      current.x += (target[0] - current.x) * lerpFactor;
      current.y += (target[1] - current.y) * lerpFactor;
      current.z += (target[2] - current.z) * lerpFactor;
    }

    // Turn toward the server-reported facing along the shortest arc
    const yawDelta: number = Math.atan2(
      Math.sin(mob.facing_yaw - group.rotation.y),
      Math.cos(mob.facing_yaw - group.rotation.y),
    );
    group.rotation.y += yawDelta * (1 - Math.pow(0.001, delta));

    // Red flash while recently damaged
    const bodyMaterial = bodyMaterialRef.current;
    if (bodyMaterial) {
      const sinceDamaged: number =
        mob.last_damaged_at_ms !== null
          ? performance.now() - mob.last_damaged_at_ms
          : Infinity;
      const flash: number = Math.max(0, 1 - sinceDamaged / DAMAGE_FLASH_MS);
      bodyMaterial.emissive
        .copy(NO_FLASH_COLOR)
        .lerp(FLASH_COLOR, flash * 0.8);
    }
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);

  // Throws a shadow when shadows are on (see world/atmosphere/lights)
  useShadowCasterRoot(groupRef, mob_type_id);
  // ...and stands on a soft one of its own whether they are or not
  useContactShadow(groupRef, mob_type_id ? mobContactShadowRadius(mob_type_id) : 0, true, mob_type_id);

  if (!mob_type_id) {
    return null;
  }
  const { Model, health_bar_height }: MobModelRegistryEntry =
    getMobModel(mob_type_id);

  return (
    <group ref={groupRef}>
      <Model
        bodyMaterialRef={bodyMaterialRef}
        movementRef={mobRef}
        variant_id={variant_id}
        shorn={shorn}
      />
      <MobHealthBarIfKnown
        health={health}
        max_health={max_health}
        heightAboveBase={health_bar_height}
      />
      {/* Bound, chilled, burning */}
      <MobStatusEffectVisuals
        mob_id={mob_id}
        mob_type_id={mob_type_id}
        health_bar_height={health_bar_height}
      />
    </group>
  );
}

function MobHealthBarIfKnown({
  health,
  max_health,
  heightAboveBase,
}: {
  health: number | undefined;
  max_health: number | undefined;
  heightAboveBase: number;
}): ReactElement | null {
  if (typeof health !== "number" || typeof max_health !== "number") {
    return null;
  }
  return (
    <MobHealthBar
      health={health}
      maxHealth={max_health}
      heightAboveBase={heightAboveBase}
    />
  );
}
