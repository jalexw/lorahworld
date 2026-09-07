"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  DodecahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  type Group,
} from "three";
import useProjectilesStore from "@/stores/useProjectilesStore";
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import type { ProjectileModelProps } from "./projectile-models";

extend({
  DodecahedronGeometry,
  Mesh,
  MeshStandardMaterial,
});

const ROCK_COLOR = "#8c7351";
const ROCK_SHARD_COLOR = "#b39a70";

/** Small shards tumbling along with the boulder, relative to its centre. */
const TRAILING_SHARDS: readonly {
  readonly offset: readonly [number, number, number];
  readonly size: number;
}[] = [
  { offset: [0.3, 0.12, -0.1], size: 0.07 },
  { offset: [-0.26, -0.15, 0.08], size: 0.06 },
  { offset: [0.05, -0.3, 0.2], size: 0.05 },
];

/**
 * A rock blast in flight: a jagged, matte boulder tumbling end over end
 * with a few shards tumbling along beside it. It sheds no light of its own.
 * Like every projectile its position is extrapolated exactly from the spawn
 * event (straight-line flight at constant velocity); a projectileRemoved
 * event unmounts it.
 */
export default function RockBlastProjectile({
  projectile_id,
}: ProjectileModelProps): ReactElement | null {
  const groupRef = useRef<Group | null>(null);
  const tumbleRef = useRef<Group | null>(null);
  // Spawn data never changes for a projectile's lifetime
  const projectile = useProjectilesStore(
    (state) => state.projectiles[projectile_id],
  );

  useFrame((state) => {
    const group = groupRef.current;
    if (!group || !projectile) return;
    const elapsedSecs: number =
      (Date.now() - projectile.server_timestamp) / 1000;
    group.position.set(
      projectile.position[0] + projectile.velocity[0] * elapsedSecs,
      projectile.position[1] + projectile.velocity[1] * elapsedSecs,
      projectile.position[2] + projectile.velocity[2] * elapsedSecs,
    );
    const tumble = tumbleRef.current;
    if (tumble) {
      // Tumbling end over end as it flies
      const t: number = state.clock.elapsedTime;
      tumble.rotation.set(t * 7, t * 3.5, t * 2);
    }
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);

  if (!projectile) {
    return null;
  }

  return (
    <group ref={groupRef}>
      <group ref={tumbleRef}>
        {/* The boulder */}
        <mesh>
          <dodecahedronGeometry args={[0.3, 0]} />
          <meshStandardMaterial
            color={ROCK_COLOR}
            roughness={1}
            metalness={0}
            flatShading
          />
        </mesh>
        {/* Shards tumbling alongside */}
        {TRAILING_SHARDS.map((shard) => (
          <mesh key={shard.offset.join(",")} position={[...shard.offset]}>
            <dodecahedronGeometry args={[shard.size, 0]} />
            <meshStandardMaterial
              color={ROCK_SHARD_COLOR}
              roughness={1}
              flatShading
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
