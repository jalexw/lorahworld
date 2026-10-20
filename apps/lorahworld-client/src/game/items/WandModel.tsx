"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  type Group,
} from "three";
import type { WandItemTypeId } from "@lorahworld/common/Inventory";
import PooledPointLight from "@/game/world/lights/PooledPointLight";
import {
  WAND_BELOW_GRIP,
  WAND_COLLAR_HEIGHT,
  WAND_GRIP_LENGTH,
  WAND_GRIP_RADIUS,
  WAND_SHAFT_LENGTH,
  WAND_SHAFT_RADIUS_BOTTOM,
  WAND_SHAFT_RADIUS_TOP,
  WAND_SHAFT_TOP_Y,
  WAND_TIP_Y,
} from "./wand-dimensions";
import { WAND_MODEL_LOOKS, type IWandModelLook } from "./wand-palettes";
import WandTip from "./wand/WandTip";
import WandAccents from "./wand/WandAccents";

extend({ CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry });

export interface WandModelProps {
  wand_id: WandItemTypeId;
}

/**
 * 3D model of a wand: one parametric wand — a short tapering shaft, a
 * wrapped grip, a pommel, a collar and the wand's own tip (a crystal, an
 * ice shard, a glowing bead, a feather, a pebble or a bud), marked along
 * its length by its accent — painted from the wand's icon palette
 * (`wand-palettes.ts`). The tip breathes softly and throws a little light
 * of its colour (a pooled light, never a raw `<pointLight>`).
 *
 * Follows the held-item convention (see {@link HeldItemModel}): the grip
 * point sits at the origin and the wand extends along the +Y axis.
 */
export default function WandModel({ wand_id }: WandModelProps): ReactElement {
  const look: IWandModelLook = WAND_MODEL_LOOKS[wand_id];
  const tipRef = useRef<Group | null>(null);

  useFrame((state) => {
    const tip = tipRef.current;
    if (!tip) {
      return;
    }
    const t: number = state.clock.elapsedTime;
    tip.scale.setScalar(1 + Math.sin(t * 2.2) * 0.05);
    // A cut crystal turns slowly to catch the light
    tip.rotation.y = look.tip === "crystal" ? t * 0.8 : 0;
  });

  return (
    <group>
      {/* The shaft, tapering toward the tip */}
      <mesh position={[0, WAND_SHAFT_LENGTH / 2 - WAND_BELOW_GRIP, 0]}>
        <cylinderGeometry
          args={[WAND_SHAFT_RADIUS_TOP, WAND_SHAFT_RADIUS_BOTTOM, WAND_SHAFT_LENGTH, 8]}
        />
        <meshStandardMaterial color={look.wood} roughness={0.8} />
      </mesh>

      {/* The wrapped grip under the fist, and the pommel below it */}
      <mesh>
        <cylinderGeometry args={[WAND_GRIP_RADIUS, WAND_GRIP_RADIUS, WAND_GRIP_LENGTH, 8]} />
        <meshStandardMaterial color={look.grip} roughness={0.85} />
      </mesh>
      <mesh position={[0, -WAND_BELOW_GRIP, 0]}>
        <sphereGeometry args={[0.021, 8, 8]} />
        <meshStandardMaterial color={look.pommel} roughness={0.7} />
      </mesh>

      <WandAccents look={look} />

      {/* The collar the tip is set in */}
      <mesh position={[0, WAND_SHAFT_TOP_Y + WAND_COLLAR_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[0.017, 0.013, WAND_COLLAR_HEIGHT, 8]} />
        <meshStandardMaterial
          color={look.collar}
          metalness={look.collar_metalness}
          roughness={0.4}
        />
      </mesh>

      <group ref={tipRef} position={[0, WAND_TIP_Y, 0]}>
        <WandTip look={look} />
      </group>

      {/* A soft glow of the tip's colour on the hand and the ground */}
      {look.glow_intensity > 0 && (
        <PooledPointLight
          position={[0, WAND_TIP_Y, 0]}
          color={look.tip_highlight}
          intensity={look.glow_intensity}
          distance={1.8}
          decay={2}
        />
      )}
    </group>
  );
}
