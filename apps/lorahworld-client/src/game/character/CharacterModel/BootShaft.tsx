"use client";

import { useEffect, useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Color, Mesh, MeshStandardMaterial, TorusGeometry, type BufferGeometry } from "three";
import type { ILimbSegmentRadii } from "@lorahworld/common/player";
import type { IWornTrousers } from "@/game/equipment/legwear-styles";
import { PLATE_METALNESS, PLATE_ROUGHNESS } from "@/game/equipment/torso-wear-styles";
import { createLimbGeometry } from "./body/limb-geometry";
import { bareLegRadius, trouserLegCover, trouserLegRadius } from "./body/trouser-leg";

extend({ Mesh, MeshStandardMaterial });

export interface BootShaftProps {
  color: string;
  /** How far up the shin the shaft reaches (0–1). */
  shaft: number;
  metal: boolean;
  shinLength: number;
  shinRadii: ILimbSegmentRadii;
  /** The trousers it is pulled on over, if any. */
  trousers: IWornTrousers | null;
}

/** How far outside the leg (or the trouser leg) the boot stands. */
const BOOT_EASE: number = 0.018;
/** How far its top flares out. */
const TOP_FLARE: number = 0.012;

/**
 * A boot's shaft: a tube up the shin from the ankle (where the shoe takes
 * over) over the bare calf or the trouser leg tucked into it, flaring a
 * touch at its top, with a darker cuff round the top. Rendered in the
 * lower leg's group (its origin at the knee), so it bends with the knee.
 */
export default function BootShaft({
  color,
  shaft,
  metal,
  shinLength,
  shinRadii,
  trousers,
}: BootShaftProps): ReactElement {
  const height: number = shinLength * Math.max(0.05, Math.min(1, shaft));
  const geometries = useMemo((): { tube: BufferGeometry; cuff: BufferGeometry; cuffRadius: number } => {
    const bare = bareLegRadius("shin", shinRadii);
    const tucked =
      trousers && trouserLegCover("shin", trousers.hem) > 0
        ? trouserLegRadius("shin", trousers.fit, shinRadii)
        : null;
    // Along the shin from the knee (0) to the ankle (1)
    const legRadius = (t: number): number => Math.max(bare(t), tucked ? tucked(t) : 0);
    // u runs up the shaft from the ankle (0) to its top (1)
    const radius = (u: number): number => {
      const t: number = 1 - (u * height) / shinLength;
      return legRadius(t) + BOOT_EASE + TOP_FLARE * u * u;
    };
    const cuffRadius: number = radius(1);
    return {
      tube: createLimbGeometry(height, radius, 8, 16),
      cuff: new TorusGeometry(cuffRadius, 0.018, 6, 18).rotateX(Math.PI / 2),
      cuffRadius,
    };
  }, [height, shinLength, shinRadii, trousers]);
  useEffect(
    () => () => {
      geometries.tube.dispose();
      geometries.cuff.dispose();
    },
    [geometries],
  );
  const cuffColor: string = `#${new Color(color).multiplyScalar(0.7).getHexString()}`;
  const metalness: number = metal ? PLATE_METALNESS : 0;
  const roughness: number = metal ? PLATE_ROUGHNESS : 0.8;
  return (
    <group position={[0, -shinLength, 0]}>
      <mesh geometry={geometries.tube} dispose={null}>
        <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} />
      </mesh>
      <mesh geometry={geometries.cuff} position={[0, height, 0]} dispose={null}>
        <meshStandardMaterial color={cuffColor} metalness={metalness} roughness={roughness} />
      </mesh>
    </group>
  );
}
