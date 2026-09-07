"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  ConeGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type Group,
} from "three";
import useProjectilesStore from "@/stores/useProjectilesStore";
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import type { ProjectileModelProps } from "./projectile-models";

extend({
  ConeGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
});

const WIND_CORE_COLOR = "#f2fffb";
const WIND_SHELL_COLOR = "#b8f5e6";

/** The cone geometry points along +Y; the gust flies along its velocity. */
const CONE_AXIS = new Vector3(0, 1, 0);

/**
 * A wind gust in flight: a near-transparent whirl of air, rings spinning
 * around the direction of travel, trailing a faint cone behind it. Like
 * every projectile its position is extrapolated exactly from the spawn
 * event (straight-line flight at constant velocity); a projectileRemoved
 * event unmounts it.
 */
export default function WindGustProjectile({
  projectile_id,
}: ProjectileModelProps): ReactElement | null {
  const groupRef = useRef<Group | null>(null);
  const whirlRef = useRef<Group | null>(null);
  // Spawn data never changes for a projectile's lifetime
  const projectile = useProjectilesStore(
    (state) => state.projectiles[projectile_id],
  );

  // Orient the gust so its whirl spins around its own line of flight
  const flightQuaternion = useMemo<Quaternion | null>(() => {
    if (!projectile) return null;
    const direction = new Vector3(...projectile.velocity);
    if (direction.lengthSq() === 0) return new Quaternion();
    return new Quaternion().setFromUnitVectors(CONE_AXIS, direction.normalize());
  }, [projectile]);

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
    const whirl = whirlRef.current;
    if (whirl) {
      // The rings spin fast around the line of flight
      whirl.rotation.y = state.clock.elapsedTime * 22;
    }
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);

  if (!projectile || !flightQuaternion) {
    return null;
  }

  return (
    <group ref={groupRef}>
      <group quaternion={flightQuaternion}>
        {/* A faint eye at the heart of the gust */}
        <mesh>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshBasicMaterial color={WIND_CORE_COLOR} transparent opacity={0.6} />
        </mesh>
        {/* Rings of air whirling around the line of flight */}
        <group ref={whirlRef}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.24, 0.035, 6, 20]} />
            <meshStandardMaterial
              color={WIND_SHELL_COLOR}
              emissive={WIND_SHELL_COLOR}
              emissiveIntensity={0.7}
              transparent
              opacity={0.55}
            />
          </mesh>
          <mesh position={[0, -0.18, 0]} rotation={[Math.PI / 2, 0, 0.9]}>
            <torusGeometry args={[0.32, 0.025, 6, 20]} />
            <meshStandardMaterial
              color={WIND_SHELL_COLOR}
              emissive={WIND_SHELL_COLOR}
              emissiveIntensity={0.5}
              transparent
              opacity={0.35}
            />
          </mesh>
        </group>
        {/* A tapering wake trailing behind the gust */}
        <mesh position={[0, -0.45, 0]}>
          <coneGeometry args={[0.28, 0.7, 10, 1, true]} />
          <meshBasicMaterial
            color={WIND_SHELL_COLOR}
            transparent
            opacity={0.18}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}
