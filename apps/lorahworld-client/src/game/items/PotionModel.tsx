"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry } from "three";
import { FLASK_MODEL_LOOKS, POTION_LIQUID_GLOW, type FlaskItemTypeId } from "./potion-palettes";

extend({ CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry });

/** The flask's round body. */
const BODY_RADIUS = 0.065;
/**
 * How far above the fist the body's bottom sits: held by its base, like a
 * bunch of berries, so the fingers do not hide the liquid.
 */
const BODY_BASE = 0.05;
const BODY_CENTER_Y = BODY_BASE + BODY_RADIUS;
/** The neck rising out of the body, and the lip round its mouth. */
const NECK_RADIUS = 0.021;
const NECK_HEIGHT = 0.05;
const NECK_BASE_Y = BODY_CENTER_Y + BODY_RADIUS * 0.82;
const LIP_RADIUS = 0.027;
const LIP_HEIGHT = 0.01;
/** The cork pushed into the mouth, standing a little proud of it. */
const CORK_RADIUS_TOP = 0.022;
const CORK_RADIUS_BOTTOM = 0.018;
const CORK_HEIGHT = 0.028;
/** How much of the body the liquid fills: a sphere a little inside the glass, squashed low. */
const LIQUID_RADIUS = BODY_RADIUS * 0.86;
const LIQUID_SQUASH = 0.78;
const GLASS_OPACITY = 0.32;

export interface PotionModelProps {
  item_type_id: FlaskItemTypeId;
}

/**
 * 3D model of the glass flask and of every potion: one parametric flask —
 * a round body of clear glass, a narrow neck with a lip and a cork — and,
 * for a potion, its liquid filling the body most of the way up, glowing a
 * little in the potion's light colour. Painted from the icon palette
 * (`potion-palettes.ts`), so the flask in hand is the one in the hotbar.
 *
 * Follows the held-item convention (see {@link HeldItemModel}): grip at
 * the origin, the flask standing above the fist on +Y.
 */
export default function PotionModel({ item_type_id }: PotionModelProps): ReactElement {
  const look = FLASK_MODEL_LOOKS[item_type_id];
  const neckTopY: number = NECK_BASE_Y + NECK_HEIGHT;
  return (
    <group>
      {/* The liquid, drawn first so the glass is seen over it */}
      {look.liquid && (
        <mesh
          position={[0, BODY_CENTER_Y - BODY_RADIUS * (1 - LIQUID_SQUASH) * 0.9, 0]}
          scale={[1, LIQUID_SQUASH, 1]}
        >
          <sphereGeometry args={[LIQUID_RADIUS, 14, 10]} />
          <meshStandardMaterial
            color={look.liquid.color}
            emissive={look.liquid.glow}
            emissiveIntensity={POTION_LIQUID_GLOW}
            roughness={0.25}
          />
        </mesh>
      )}
      {/* The round body of glass */}
      <mesh position={[0, BODY_CENTER_Y, 0]}>
        <sphereGeometry args={[BODY_RADIUS, 16, 12]} />
        <meshStandardMaterial
          color={look.glass}
          roughness={0.08}
          transparent
          opacity={GLASS_OPACITY}
          depthWrite={false}
        />
      </mesh>
      {/* The neck */}
      <mesh position={[0, NECK_BASE_Y + NECK_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[NECK_RADIUS, NECK_RADIUS * 1.15, NECK_HEIGHT, 12, 1, true]} />
        <meshStandardMaterial
          color={look.glass}
          roughness={0.08}
          transparent
          opacity={GLASS_OPACITY + 0.15}
          depthWrite={false}
        />
      </mesh>
      {/* The lip round the mouth, the glass's edge colour */}
      <mesh position={[0, neckTopY - LIP_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[LIP_RADIUS, LIP_RADIUS, LIP_HEIGHT, 12]} />
        <meshStandardMaterial color={look.glass_edge} roughness={0.2} />
      </mesh>
      {/* The cork */}
      <mesh position={[0, neckTopY + CORK_HEIGHT / 2 - 0.006, 0]}>
        <cylinderGeometry args={[CORK_RADIUS_TOP, CORK_RADIUS_BOTTOM, CORK_HEIGHT, 10]} />
        <meshStandardMaterial color={look.cork} roughness={0.9} />
      </mesh>
      <mesh position={[0, neckTopY + CORK_HEIGHT - 0.005, 0]}>
        <cylinderGeometry args={[CORK_RADIUS_TOP * 0.8, CORK_RADIUS_TOP, 0.004, 10]} />
        <meshStandardMaterial color={look.cork_shade} roughness={0.9} />
      </mesh>
    </group>
  );
}
