"use client";

import { useEffect, useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Mesh, MeshStandardMaterial, type BufferGeometry } from "three";
import type { ILimbSegmentRadii } from "@lorahworld/common/player";
import type { TrouserFit } from "@/game/equipment/legwear-styles";
import { createRoundedLimbGeometry } from "./body/limb-geometry";
import { PLATE_METALNESS, PLATE_ROUGHNESS } from "@/game/equipment/torso-wear-styles";
import {
  bareLegRadius,
  createTrouserCuffGeometry,
  trouserLegRadius,
  type LegSegmentId,
} from "./body/trouser-leg";

extend({ Mesh, MeshStandardMaterial });

export interface LegSegmentProps {
  segment: LegSegmentId;
  length: number;
  radii: ILimbSegmentRadii;
  /** How much of the segment the trousers cover (0 bare, 1 all of it). */
  cover: number;
  fit: TrouserFit;
  skinColor: string;
  /** The trousers' colour (unused when the segment is bare). */
  pantsColor: string;
  /** The trouser leg is plate (greaves): polished metal. */
  plated?: boolean;
}

interface LegSegmentGeometries {
  /** The segment itself: in trousers when fully covered, else the bare limb. */
  readonly limb: BufferGeometry;
  /** A trouser leg ending partway down the bare limb, if any. */
  readonly cuff: BufferGeometry | null;
}

/**
 * One turned segment of a leg (thigh or shin), hanging down from its joint
 * at the origin: the trouser leg in its fit where the trousers cover all of
 * it, the bare limb in skin where they cover none of it, and the bare limb
 * under a cuffed trouser leg where the hem falls partway down (shorts).
 */
export default function LegSegment({
  segment,
  length,
  radii,
  cover,
  fit,
  skinColor,
  pantsColor,
  plated = false,
}: LegSegmentProps): ReactElement {
  const metalness: number = plated ? PLATE_METALNESS : 0;
  const roughness: number = plated ? PLATE_ROUGHNESS : 1;
  const covered: boolean = cover >= 1;
  const geometries: LegSegmentGeometries = useMemo(() => {
    if (covered) {
      return {
        limb: createRoundedLimbGeometry(length, trouserLegRadius(segment, fit, radii)),
        cuff: null,
      };
    }
    return {
      limb: createRoundedLimbGeometry(length, bareLegRadius(segment, radii)),
      cuff:
        cover > 0
          ? createTrouserCuffGeometry(length, trouserLegRadius(segment, fit, radii), cover)
          : null,
    };
  }, [segment, length, radii, cover, covered, fit]);

  useEffect(
    () => () => {
      geometries.limb.dispose();
      geometries.cuff?.dispose();
    },
    [geometries],
  );

  return (
    <>
      <mesh geometry={geometries.limb} rotation={[Math.PI, 0, 0]} dispose={null}>
        <meshStandardMaterial
          color={covered ? pantsColor : skinColor}
          metalness={covered ? metalness : 0}
          roughness={covered ? roughness : 1}
        />
      </mesh>
      {geometries.cuff && (
        <mesh geometry={geometries.cuff} rotation={[Math.PI, 0, 0]} dispose={null}>
          <meshStandardMaterial color={pantsColor} metalness={metalness} roughness={roughness} />
        </mesh>
      )}
    </>
  );
}
