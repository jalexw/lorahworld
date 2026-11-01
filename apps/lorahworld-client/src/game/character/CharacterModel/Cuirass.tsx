"use client";

import { useEffect, useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Color, Mesh, MeshStandardMaterial, type BufferGeometry } from "three";
import type { BodyType, IPlayerModelShape } from "@lorahworld/common/player";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";
import {
  PLATE_METALNESS,
  PLATE_ROUGHNESS,
  PLATE_TRIM_SHADE,
} from "@/game/equipment/torso-wear-styles";
import { createTorsoRings, createTorsoShapeInput, type TorsoRing } from "./body/torso-profile";
import { createTorsoSectionGeometry } from "./body/torso-geometry";

extend({ Mesh, MeshStandardMaterial });

export interface CuirassProps {
  color: string;
  bodyType: BodyType;
  bodyScale: number;
}

/** How far outside the shirt the plate stands. */
const PLATE_INFLATE: number = 0.036;
/** The rims round its bottom and its neck, a little proud of the plate. */
const RIM_INFLATE: number = 0.046;
const RIM_HEIGHT: number = 0.035;
/** How far below the waistband the plate starts (over the belt) and below the neck it ends. */
const BELOW_WAISTBAND: number = 0.05;
const BELOW_NECK: number = 0.07;

interface CuirassGeometries {
  readonly plate: BufferGeometry;
  readonly lowerRim: BufferGeometry;
  readonly upperRim: BufferGeometry;
}

/**
 * A cuirass: a breastplate and backplate lofted over the wearer's own torso
 * (the same cross sections as the shirt beneath, a little outside it), from
 * over the belt to below the neck, with darker rolled rims at the bottom and
 * round the neck. Rendered in the animated torso group like the shirt; the
 * pauldrons ride on the arms (see `Arm`).
 */
export default function Cuirass({ color, bodyType, bodyScale }: CuirassProps): ReactElement {
  const shape: IPlayerModelShape = useCharacterModelJoints();
  const geometries: CuirassGeometries = useMemo(() => {
    const rings: TorsoRing[] = createTorsoRings(createTorsoShapeInput(shape, bodyType));
    const length: number = shape.torsoTop.y - shape.torsoBottom.y;
    const bottom: number = length * shape.rig.torso.profile[bodyType].waistband - BELOW_WAISTBAND;
    const top: number = rings[rings.length - 1]!.y - BELOW_NECK;
    return {
      plate: createTorsoSectionGeometry(rings, bottom, top, { inflate: PLATE_INFLATE, rows: 18 }),
      lowerRim: createTorsoSectionGeometry(rings, bottom - RIM_HEIGHT / 3, bottom + RIM_HEIGHT, {
        inflate: RIM_INFLATE,
        rows: 2,
      }),
      upperRim: createTorsoSectionGeometry(rings, top - RIM_HEIGHT, top + RIM_HEIGHT / 3, {
        inflate: RIM_INFLATE,
        rows: 2,
        capTop: true,
      }),
    };
  }, [shape, bodyType]);
  useEffect(
    () => () => {
      geometries.plate.dispose();
      geometries.lowerRim.dispose();
      geometries.upperRim.dispose();
    },
    [geometries],
  );
  const trim: string = `#${new Color(color).multiplyScalar(PLATE_TRIM_SHADE).getHexString()}`;
  return (
    <group scale={[bodyScale, 1, bodyScale]}>
      <mesh geometry={geometries.plate} dispose={null}>
        <meshStandardMaterial color={color} metalness={PLATE_METALNESS} roughness={PLATE_ROUGHNESS} />
      </mesh>
      {[geometries.lowerRim, geometries.upperRim].map((rim, index) => (
        <mesh key={index} geometry={rim} dispose={null}>
          <meshStandardMaterial color={trim} metalness={PLATE_METALNESS} roughness={PLATE_ROUGHNESS} />
        </mesh>
      ))}
    </group>
  );
}
