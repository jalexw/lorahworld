"use client";

import { useContext, useEffect, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  TorusGeometry,
} from "three";
import HeldItemHolderContext from "@/game/items/held-item-holder";
import { registerRodTipAnchor } from "@/game/fishing/rod-tip-anchors";
import { getFishingLineView } from "@/stores/useFishingLinesStore";
import FishingFloat from "./FishingFloat";
import {
  FISHING_ROD_BASE_RADIUS,
  FISHING_ROD_BUTT_BELOW_GRIP,
  FISHING_ROD_COLORS,
  FISHING_ROD_GRIP_TOP,
  FISHING_ROD_GUIDE_HEIGHTS,
  FISHING_ROD_LENGTH,
  FISHING_ROD_STOWED_FLOAT_HEIGHT,
  FISHING_ROD_TIP_RADIUS,
} from "./fishing-rod-dimensions";

extend({ CylinderGeometry, Group, Mesh, MeshStandardMaterial, Object3D, SphereGeometry, TorusGeometry });

const BLANK_LENGTH: number = FISHING_ROD_LENGTH - FISHING_ROD_GRIP_TOP;
const GRIP_LENGTH: number = FISHING_ROD_GRIP_TOP + FISHING_ROD_BUTT_BELOW_GRIP;

/** The radius of the tapering rod `height` above the fist. */
function rodRadiusAt(height: number): number {
  const along: number = (height - FISHING_ROD_GRIP_TOP) / BLANK_LENGTH;
  return FISHING_ROD_BASE_RADIUS + (FISHING_ROD_TIP_RADIUS - FISHING_ROD_BASE_RADIUS) * along;
}

/**
 * 3D model for the `fishing_rod` item: a long tapering rod of whittled
 * wood on a cork grip, a reel hung under it by the fist, line guides along
 * its underside and a ring at the tip — where the line out to the float
 * starts (its holder's tip registers with `rod-tip-anchors.ts`, so the line
 * is drawn from it). While no line is out, the little float rides hooked
 * on the first guide. Follows the held-item convention (see
 * {@link HeldItemModel}): the fist at the origin, the rod up +Y, its
 * underside toward +Z.
 */
export default function FishingRodModel(): ReactElement {
  const holder = useContext(HeldItemHolderContext);
  const tipRef = useRef<Object3D>(null);
  const stowedFloatRef = useRef<Group>(null);

  useEffect(() => {
    const tip = tipRef.current;
    if (!holder || !tip) {
      return;
    }
    return registerRodTipAnchor(holder, tip);
  }, [holder]);

  // The float leaves the rod for the water while its holder's line is out
  useFrame(() => {
    const stowed = stowedFloatRef.current;
    if (stowed) {
      stowed.visible = !holder || getFishingLineView(holder.uid) === null;
    }
  });

  return (
    <group>
      {/* The cork grip, the fist round its middle */}
      <mesh position={[0, GRIP_LENGTH / 2 - FISHING_ROD_BUTT_BELOW_GRIP, 0]}>
        <cylinderGeometry args={[0.03, 0.034, GRIP_LENGTH, 10]} />
        <meshStandardMaterial color={FISHING_ROD_COLORS.cork} roughness={0.95} />
      </mesh>
      <mesh position={[0, -FISHING_ROD_BUTT_BELOW_GRIP - 0.012, 0]}>
        <cylinderGeometry args={[0.036, 0.03, 0.024, 10]} />
        <meshStandardMaterial color={FISHING_ROD_COLORS.cork_shade} roughness={0.9} />
      </mesh>
      {/* The reel under the rod, just above the fist, and its handle */}
      <group position={[0, 0.07, 0.06]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.048, 0.048, 0.04, 14]} />
          <meshStandardMaterial color={FISHING_ROD_COLORS.reel} metalness={0.5} roughness={0.45} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.048, 0.007, 6, 16]} />
          <meshStandardMaterial color={FISHING_ROD_COLORS.reel_rim} metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0.035, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.008, 0.008, 0.04, 6]} />
          <meshStandardMaterial color={FISHING_ROD_COLORS.cork_shade} roughness={0.8} />
        </mesh>
        {/* The seat holding it to the rod */}
        <mesh position={[0, 0, -0.03]}>
          <cylinderGeometry args={[0.01, 0.01, 0.06, 6]} />
          <meshStandardMaterial color={FISHING_ROD_COLORS.reel} metalness={0.5} roughness={0.5} />
        </mesh>
      </group>
      {/* The rod itself, tapering to the tip */}
      <mesh position={[0, FISHING_ROD_GRIP_TOP + BLANK_LENGTH / 2, 0]}>
        <cylinderGeometry args={[FISHING_ROD_TIP_RADIUS, FISHING_ROD_BASE_RADIUS, BLANK_LENGTH, 8]} />
        <meshStandardMaterial color={FISHING_ROD_COLORS.wood} roughness={0.75} />
      </mesh>
      {/* The guides along its underside */}
      {FISHING_ROD_GUIDE_HEIGHTS.map((height) => (
        <mesh
          key={height}
          position={[0, height, rodRadiusAt(height) + 0.016]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[0.013, 0.0035, 5, 10]} />
          <meshStandardMaterial color={FISHING_ROD_COLORS.reel_rim} metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
      {/* The tip ring, where the line leaves the rod */}
      <mesh position={[0, FISHING_ROD_LENGTH, 0]}>
        <sphereGeometry args={[FISHING_ROD_TIP_RADIUS * 1.6, 6, 4]} />
        <meshStandardMaterial color={FISHING_ROD_COLORS.wood_tip} roughness={0.7} />
      </mesh>
      <object3D ref={tipRef} position={[0, FISHING_ROD_LENGTH, 0]} />
      {/* The float, hooked on the first guide while no line is out */}
      <group
        ref={stowedFloatRef}
        position={[0, FISHING_ROD_STOWED_FLOAT_HEIGHT, rodRadiusAt(FISHING_ROD_STOWED_FLOAT_HEIGHT) + 0.05]}
      >
        <FishingFloat scale={0.55} />
      </group>
    </group>
  );
}
