"use client";

import { useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Group, Mesh } from "three";
import type { WearableModelProps } from "../../WearableModelProps";
import FabricMaterial from "../../fabric/FabricMaterial";
import BowModel, { SATIN_ROUGHNESS } from "../bow/BowModel";
import { getBandPieceGeometry, HAIR_RIBBON } from "./band-pieces";
import { HAIR_RIBBON_BOW, hairRibbonBowSeat } from "./accessory-placements";

extend({ Group, Mesh });

/** A satin ribbon over the hair, tied in a bow above one ear with its tails trailing. */
export default function HairRibbonModel({ color, pattern, hairStyle }: WearableModelProps): ReactElement {
  const seat = useMemo(() => hairRibbonBowSeat(hairStyle), [hairStyle]);
  return (
    <>
      <mesh geometry={getBandPieceGeometry(HAIR_RIBBON, hairStyle)} dispose={null}>
        <FabricMaterial color={color} pattern={pattern} roughness={SATIN_ROUGHNESS} />
      </mesh>
      <group position={seat.position} quaternion={seat.quaternion}>
        <BowModel shape={HAIR_RIBBON_BOW} color={color} pattern={pattern} />
      </group>
    </>
  );
}
