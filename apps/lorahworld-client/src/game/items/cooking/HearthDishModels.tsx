"use client";

// HearthDishModels.tsx
//
// The held models of the later campfire dishes (beside CookingModels.tsx):
// a joint of roast meat on its bone and a round honey cake with a berry on
// top. Each follows the held-item convention (see HeldItemModel): grip at
// the origin, the dish resting just above the fist on +Y; their colours are
// the hotbar icons' (`game/world/textures/cooking-palette.ts`).

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry } from "three";
import {
  HONEY_CAKE_BERRY_COLOR,
  HONEY_CAKE_COLOR,
  HONEY_CAKE_DARK_COLOR,
  HONEY_GLAZE_COLOR,
  ROAST_BONE_COLOR,
  ROAST_MEAT_COLOR,
  ROAST_MEAT_DARK_COLOR,
} from "@/game/world/textures/cooking-palette";

extend({ CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry });

/** How far above the fist a dish rests. */
const DISH_LIFT = 0.05;

/** A browned joint of meat, its bone poking out of one end. */
export function RoastMeatModel(): ReactElement {
  return (
    <group position={[0, DISH_LIFT + 0.05, 0]} rotation={[0, 0, 0.35]}>
      <mesh scale={[1.25, 0.9, 1]}>
        <sphereGeometry args={[0.075, 14, 10]} />
        <meshStandardMaterial color={ROAST_MEAT_COLOR} roughness={0.55} />
      </mesh>
      {/* Charred where it turned on the spit */}
      <mesh position={[0, -0.025, 0]} scale={[1.2, 0.5, 0.95]}>
        <sphereGeometry args={[0.075, 14, 8]} />
        <meshStandardMaterial color={ROAST_MEAT_DARK_COLOR} roughness={0.8} />
      </mesh>
      {/* The bone, and the knob at its end */}
      <mesh position={[0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.016, 0.02, 0.09, 8]} />
        <meshStandardMaterial color={ROAST_BONE_COLOR} roughness={0.7} />
      </mesh>
      <mesh position={[0.17, 0, 0]}>
        <sphereGeometry args={[0.026, 10, 8]} />
        <meshStandardMaterial color={ROAST_BONE_COLOR} roughness={0.7} />
      </mesh>
    </group>
  );
}

/** A round honey cake, honey glazing its top, a berry pressed on it. */
export function HoneyCakeModel(): ReactElement {
  return (
    <group position={[0, DISH_LIFT, 0]}>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.07, 0.072, 0.06, 16]} />
        <meshStandardMaterial color={HONEY_CAKE_COLOR} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.004, 0]}>
        <cylinderGeometry args={[0.073, 0.073, 0.008, 16]} />
        <meshStandardMaterial color={HONEY_CAKE_DARK_COLOR} roughness={0.9} />
      </mesh>
      {/* The honey glaze, a hair proud of the top */}
      <mesh position={[0, 0.063, 0]}>
        <cylinderGeometry args={[0.068, 0.068, 0.008, 16]} />
        <meshStandardMaterial color={HONEY_GLAZE_COLOR} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.08, 0]}>
        <sphereGeometry args={[0.02, 10, 8]} />
        <meshStandardMaterial color={HONEY_CAKE_BERRY_COLOR} roughness={0.4} />
      </mesh>
    </group>
  );
}
