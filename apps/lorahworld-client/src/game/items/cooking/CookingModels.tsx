"use client";

// CookingModels.tsx
//
// The held models of the campfire's dishes: a crusty loaf of bread, a
// little berry tart, a slice of pumpkin pie with a dollop of cream and a
// wooden bowl of mushroom stew. Each follows the held-item convention (see
// HeldItemModel): grip at the origin, the dish resting just above the fist
// on +Y; their colours are the hotbar icons'
// (`game/world/textures/cooking-palette.ts`).

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";
import {
  BREAD_CRUMB_COLOR,
  BREAD_CRUST_COLOR,
  BREAD_CRUST_DARK_COLOR,
  PASTRY_COLOR,
  PASTRY_DARK_COLOR,
  PIE_CREAM_COLOR,
  PIE_FILLING_COLOR,
  STEW_BOWL_COLOR,
  STEW_BOWL_DARK_COLOR,
  STEW_COLOR,
  STEW_MUSHROOM_COLOR,
  STEW_MUSHROOM_SPOT_COLOR,
  TART_BERRY_COLOR,
  TART_GLAZE_COLOR,
} from "@/game/world/textures/cooking-palette";

extend({ BoxGeometry, CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry });

/** How far above the fist a dish rests. */
const DISH_LIFT = 0.05;

/** A crusty loaf, longer than it is wide, three scores across its top. */
export function BreadModel(): ReactElement {
  return (
    <group position={[0, DISH_LIFT + 0.05, 0]}>
      <mesh scale={[1.6, 0.85, 1]}>
        <sphereGeometry args={[0.07, 14, 10]} />
        <meshStandardMaterial color={BREAD_CRUST_COLOR} roughness={0.85} />
      </mesh>
      {/* The browner base it baked on */}
      <mesh position={[0, -0.03, 0]} scale={[1.55, 0.35, 0.95]}>
        <sphereGeometry args={[0.07, 14, 8]} />
        <meshStandardMaterial color={BREAD_CRUST_DARK_COLOR} roughness={0.9} />
      </mesh>
      {[-0.05, 0, 0.05].map((x) => (
        <mesh key={x} position={[x, 0.058, 0]} rotation={[0, 0.5, 0]}>
          <boxGeometry args={[0.018, 0.006, 0.07]} />
          <meshStandardMaterial color={BREAD_CRUMB_COLOR} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/** A little round tart: a fluted pastry case brimming with glazed berries. */
export function BerryTartModel(): ReactElement {
  const berries: readonly [number, number][] = [
    [0, 0],
    [0.035, 0.02],
    [-0.03, 0.025],
    [0.01, -0.035],
    [-0.03, -0.02],
  ];
  return (
    <group position={[0, DISH_LIFT, 0]}>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.08, 0.065, 0.04, 16]} />
        <meshStandardMaterial color={PASTRY_COLOR} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.041, 0]}>
        <cylinderGeometry args={[0.068, 0.068, 0.006, 16]} />
        <meshStandardMaterial color={TART_BERRY_COLOR} roughness={0.35} />
      </mesh>
      {berries.map(([x, z]) => (
        <mesh key={`${x},${z}`} position={[x, 0.05, z]}>
          <sphereGeometry args={[0.017, 8, 6]} />
          <meshStandardMaterial color={TART_GLAZE_COLOR} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

/** A slice of pumpkin pie: a wedge of orange filling on its crust, a dollop of cream on top. */
export function PumpkinPieModel(): ReactElement {
  const wedge = Math.PI / 3;
  return (
    <group position={[0, DISH_LIFT, 0.02]} rotation={[0, Math.PI / 2 + wedge / 2, 0]}>
      {/* The crust under the slice, and the filling on it */}
      <mesh position={[0, 0.01, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.02, 12, 1, false, 0, wedge]} />
        <meshStandardMaterial color={PASTRY_DARK_COLOR} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.035, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 0.03, 12, 1, false, 0, wedge]} />
        <meshStandardMaterial color={PIE_FILLING_COLOR} roughness={0.6} />
      </mesh>
      {/* The raised crust round the slice's outer edge */}
      <mesh position={[0, 0.038, 0]}>
        <cylinderGeometry args={[0.135, 0.135, 0.036, 12, 1, true, 0, wedge]} />
        <meshStandardMaterial color={PASTRY_COLOR} roughness={0.8} side={DoubleSide} />
      </mesh>
      <mesh position={[Math.sin(wedge / 2) * 0.07, 0.058, Math.cos(wedge / 2) * 0.07]}>
        <sphereGeometry args={[0.022, 10, 8]} />
        <meshStandardMaterial color={PIE_CREAM_COLOR} roughness={0.5} />
      </mesh>
    </group>
  );
}

/** A wooden bowl of mushroom stew, a red mushroom cap bobbing in it. */
export function MushroomStewModel(): ReactElement {
  return (
    <group position={[0, DISH_LIFT, 0]}>
      <mesh position={[0, 0.035, 0]}>
        <cylinderGeometry args={[0.085, 0.055, 0.07, 16]} />
        <meshStandardMaterial color={STEW_BOWL_COLOR} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.002, 0]}>
        <cylinderGeometry args={[0.045, 0.05, 0.01, 12]} />
        <meshStandardMaterial color={STEW_BOWL_DARK_COLOR} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.066, 0]}>
        <cylinderGeometry args={[0.076, 0.076, 0.006, 16]} />
        <meshStandardMaterial color={STEW_COLOR} roughness={0.4} />
      </mesh>
      <mesh position={[0.02, 0.072, -0.01]} scale={[1, 0.55, 1]}>
        <sphereGeometry args={[0.028, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={STEW_MUSHROOM_COLOR} roughness={0.5} />
      </mesh>
      <mesh position={[0.026, 0.085, -0.004]}>
        <sphereGeometry args={[0.006, 6, 5]} />
        <meshStandardMaterial color={STEW_MUSHROOM_SPOT_COLOR} roughness={0.6} />
      </mesh>
    </group>
  );
}
