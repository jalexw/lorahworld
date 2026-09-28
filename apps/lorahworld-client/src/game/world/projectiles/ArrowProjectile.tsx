"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import { Quaternion, Vector3, type Group } from "three";
import {
  getProjectilePositionAt,
  getProjectileVelocityAt,
} from "@lorahworld/common/Combat";
import useProjectile from "./useProjectile";
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import type { ProjectileModelProps } from "./projectile-models";
import ArrowMesh from "@/game/items/arrow/ArrowMesh";

/** An arrow in flight is drawn larger than one in the hand, to read at range. */
const FLYING_ARROW_LENGTH = 1.05;

/** `ArrowMesh` lies along +Z; the arrow flies along its velocity. */
const ARROW_AXIS = new Vector3(0, 0, 1);

/**
 * An arrow in flight: extrapolated from its spawn event along the same arc
 * the server flies it on (straight-line velocity bent down by its gravity,
 * `projectile-flight.ts`), and turned every frame to point along its
 * current velocity, so it noses over as it drops. Centred on the
 * projectile's point; a projectileRemoved event unmounts it.
 */
export default function ArrowProjectile({
  projectile_id,
}: ProjectileModelProps): ReactElement | null {
  const groupRef = useRef<Group | null>(null);
  // Spawn data never changes for a projectile's lifetime
  const projectile = useProjectile(projectile_id);
  const scratch = useMemo(() => new Vector3(), []);
  const heading = useMemo(() => new Quaternion(), []);

  useFrame(() => {
    const group = groupRef.current;
    if (!group || !projectile) return;
    const elapsedSecs: number = Math.max(
      0,
      (Date.now() - projectile.server_timestamp) / 1000,
    );
    const gravity: number = projectile.gravity ?? 0;
    group.position.set(
      ...getProjectilePositionAt(
        projectile.position,
        projectile.velocity,
        gravity,
        elapsedSecs,
      ),
    );
    scratch.set(...getProjectileVelocityAt(projectile.velocity, gravity, elapsedSecs));
    if (scratch.lengthSq() > 0) {
      group.quaternion.copy(heading.setFromUnitVectors(ARROW_AXIS, scratch.normalize()));
    }
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);

  if (!projectile) {
    return null;
  }

  return (
    <group ref={groupRef}>
      {/* Centred on the projectile's point, head leading */}
      <group position={[0, 0, -FLYING_ARROW_LENGTH / 2]}>
        <ArrowMesh length={FLYING_ARROW_LENGTH} />
      </group>
    </group>
  );
}
