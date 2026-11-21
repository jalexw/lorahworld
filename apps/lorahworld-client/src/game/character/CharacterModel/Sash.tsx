"use client";

import { useEffect, useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Color, Mesh, type BufferGeometry } from "three";
import type { BodyType, IPlayerModelShape } from "@lorahworld/common/player";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";
import FabricMaterial from "@/game/equipment/fabric/FabricMaterial";
import BowModel, { SATIN_ROUGHNESS } from "@/game/equipment/wearables/bow/BowModel";
import type { IBowShape } from "@/game/equipment/wearables/bow/bow-geometry";
import { createTorsoRings, createTorsoShapeInput, torsoRingAt } from "./body/torso-profile";
import { createTorsoSectionGeometry } from "./body/torso-geometry";
import { SKIRT_INFLATE } from "./body/skirt-profile";

extend({ Mesh });

/** Half the sash's height, round the waistband. */
const SASH_HALF_HEIGHT: number = 0.045;
/** How far outside the skirt's top the sash sits. */
const SASH_CLEARANCE: number = 0.012;

/** The bow it is tied in at the back. */
export const SASH_BOW_SHAPE: IBowShape = {
  span: 0.62,
  loopHeight: 0.22,
  thickness: 0.09,
  tailLength: 0.42,
  perk: 0.12,
};

/** A sash's ribbon when its style names no colour: the dress's own colour, lightened. */
export function defaultSashColor(dressColor: string): string {
  return `#${new Color(dressColor).lerp(new Color("#ffffff"), 0.45).getHexString()}`;
}

export interface SashProps {
  color: string;
  bodyType: BodyType;
  /** The torso's widening (see `Torso`). */
  bodyScale: number;
  /** How far out the skirt it is tied over hangs at its top (a dress's hem over a skirt). */
  outset: number;
}

/**
 * A broad satin ribbon round the waistband, over the top of a dress's
 * skirt, tied in a bow at the back with its tails hanging down — part of a
 * dress's cut (`TORSO_WEAR_STYLES`' `sash`).
 */
export default function Sash({ color, bodyType, bodyScale, outset }: SashProps): ReactElement {
  const shape: IPlayerModelShape = useCharacterModelJoints();
  const { band, bowZ, waistband } = useMemo(() => {
    const input = createTorsoShapeInput(shape, bodyType);
    const rings = createTorsoRings(input);
    const waist: number = input.length * shape.rig.torso.profile[bodyType].waistband;
    // In the torso's widened frame, just outside the skirt hung over it
    const inflate: number = (SKIRT_INFLATE + outset + SASH_CLEARANCE) / bodyScale;
    const ring = torsoRingAt(rings, waist);
    return {
      band: createTorsoSectionGeometry(rings, waist - SASH_HALF_HEIGHT, waist + SASH_HALF_HEIGHT, {
        inflate,
        rows: 3,
        capBottom: true,
        capTop: true,
      }) as BufferGeometry,
      bowZ: (ring.z - ring.back - inflate) * bodyScale,
      waistband: waist,
    };
  }, [shape, bodyType, bodyScale, outset]);
  useEffect(() => () => band.dispose(), [band]);

  return (
    <>
      <group scale={[bodyScale, 1, bodyScale]}>
        <mesh geometry={band} dispose={null}>
          <FabricMaterial color={color} roughness={SATIN_ROUGHNESS} />
        </mesh>
      </group>
      <group position={[0, waistband, bowZ - SASH_BOW_SHAPE.thickness * 0.3]} rotation={[0, Math.PI, 0]}>
        <BowModel shape={SASH_BOW_SHAPE} color={color} />
      </group>
    </>
  );
}
