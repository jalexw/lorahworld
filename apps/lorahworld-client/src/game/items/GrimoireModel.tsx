"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import {
  BoxGeometry,
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  type DataTexture,
} from "three";
import type { GrimoireItemTypeId } from "@lorahworld/common/Inventory";
import { getGrimoireEmblemTexture } from "@/game/world/textures/grimoire-emblem-texture";
import {
  GRIMOIRE_CENTER_Y,
  GRIMOIRE_COVER_THICKNESS,
  GRIMOIRE_EMBLEM_SIZE,
  GRIMOIRE_HEIGHT,
  GRIMOIRE_THICKNESS,
  GRIMOIRE_WIDTH,
} from "./grimoire-dimensions";
import { GRIMOIRE_MODEL_LOOKS, type IGrimoireModelLook } from "./grimoire-palettes";

extend({ BoxGeometry, CylinderGeometry, Mesh, MeshStandardMaterial, PlaneGeometry });

export interface GrimoireModelProps {
  grimoire_id: GrimoireItemTypeId;
}

const W: number = GRIMOIRE_WIDTH;
const H: number = GRIMOIRE_HEIGHT;
const T: number = GRIMOIRE_THICKNESS;
const C: number = GRIMOIRE_COVER_THICKNESS;

/**
 * 3D model of a grimoire: a closed book standing up out of the fist that
 * holds its lower edge — two covers round a block of pages, a rounded spine
 * with its bands toward −X, metal fittings on the outer corners, a clasp
 * strapped across the fore-edge, and the book's emblem stamped on both
 * covers. Painted from the book's icon palette (`grimoire-palettes.ts`); the
 * emblem is the icon's own pixel art, worn as a decal.
 *
 * Follows the held-item convention (see {@link HeldItemModel}): the grip
 * point sits at the origin and the book rises along +Y, its front cover
 * facing +Z.
 */
export default function GrimoireModel({ grimoire_id }: GrimoireModelProps): ReactElement {
  const look: IGrimoireModelLook = GRIMOIRE_MODEL_LOOKS[grimoire_id];
  const emblem: DataTexture = getGrimoireEmblemTexture(grimoire_id);
  const coverZ: number = T / 2 - C / 2;

  return (
    <group position={[0, GRIMOIRE_CENTER_Y, 0]}>
      {/* The page block, set in from the covers' edges */}
      <mesh position={[0.003, 0, 0]}>
        <boxGeometry args={[W - 0.014, H - 0.012, T - 2 * C]} />
        <meshStandardMaterial color={look.pages} roughness={0.95} />
      </mesh>

      {/* Front and back covers */}
      {[1, -1].map((side) => (
        <mesh key={side} position={[0, 0, side * coverZ]}>
          <boxGeometry args={[W, H, C]} />
          <meshStandardMaterial color={look.cover} roughness={0.75} />
        </mesh>
      ))}

      {/* The spine, its hinges rounded where it meets the covers, and its bands */}
      <mesh position={[-W / 2 + C * 0.7, 0, 0]}>
        <boxGeometry args={[C * 1.4, H, T]} />
        <meshStandardMaterial color={look.spine} roughness={0.8} />
      </mesh>
      {[1, -1].map((side) => (
        <mesh key={side} position={[-W / 2 + C * 0.5, 0, side * (T / 2 - C * 0.3)]}>
          <cylinderGeometry args={[C * 0.75, C * 0.75, H, 6]} />
          <meshStandardMaterial color={look.cover_edge} roughness={0.7} />
        </mesh>
      ))}
      {[1, -1].map((side) => (
        <mesh key={side} position={[-W / 2 + C * 0.6, side * H * 0.32, 0]}>
          <boxGeometry args={[C * 1.8, 0.012, T + 0.002]} />
          <meshStandardMaterial color={look.bands} metalness={0.5} roughness={0.5} />
        </mesh>
      ))}

      {/* Metal fittings on the outer corners, front and back */}
      {[1, -1].flatMap((side) =>
        [1, -1].map((end) => (
          <mesh
            key={`${side}${end}`}
            position={[W / 2 - 0.011, end * (H / 2 - 0.011), side * (T / 2 + 0.0015)]}
          >
            <boxGeometry args={[0.024, 0.024, 0.003]} />
            <meshStandardMaterial color={look.bands} metalness={0.6} roughness={0.45} />
          </mesh>
        )),
      )}

      {/* The clasp: a strap round the fore-edge and its buckle on the front */}
      <mesh position={[W / 2 - 0.006, 0, 0]}>
        <boxGeometry args={[0.022, 0.024, T + 0.006]} />
        <meshStandardMaterial
          color={look.clasp}
          emissive={look.clasp}
          emissiveIntensity={look.clasp_glow}
          roughness={0.6}
        />
      </mesh>
      <mesh position={[W / 2 - 0.018, 0, T / 2 + 0.004]}>
        <boxGeometry args={[0.016, 0.03, 0.004]} />
        <meshStandardMaterial
          color={look.buckle}
          emissive={look.buckle}
          emissiveIntensity={look.clasp_glow}
          metalness={0.7}
          roughness={0.35}
        />
      </mesh>

      {/* The emblem, stamped on both covers */}
      {[1, -1].map((side) => (
        <mesh
          key={side}
          position={[0.006, 0.006, side * (T / 2 + 0.0008)]}
          rotation={[0, side > 0 ? 0 : Math.PI, 0]}
        >
          <planeGeometry args={[GRIMOIRE_EMBLEM_SIZE, GRIMOIRE_EMBLEM_SIZE]} />
          <meshStandardMaterial
            map={emblem}
            emissiveMap={emblem}
            emissive="#ffffff"
            emissiveIntensity={look.emblem_glow}
            alphaTest={0.5}
            roughness={0.6}
          />
        </mesh>
      ))}
    </group>
  );
}
