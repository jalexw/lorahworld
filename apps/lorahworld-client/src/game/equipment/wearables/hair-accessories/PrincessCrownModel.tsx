"use client";

import { useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Group, Mesh, MeshStandardMaterial, type BufferGeometry } from "three";
import type { WearableModelProps } from "../../WearableModelProps";
import {
  createCrownGemGeometry,
  createCrownGoldGeometry,
  createCrownPearlGeometry,
} from "./crown-geometry";
import { princessCrownSeatY } from "./accessory-placements";

extend({ Group, Mesh, MeshStandardMaterial });

const GOLD_METALNESS: number = 0.75;
const GOLD_ROUGHNESS: number = 0.3;
const PEARL_COLOR: string = "#fdf6ec";
const GEM_COLOR: string = "#e11d48";

interface ICrownGeometry {
  readonly gold: BufferGeometry;
  readonly pearls: BufferGeometry;
  readonly gems: BufferGeometry;
}

/** Built once: every crown is the same gold, pearls and gems. */
let CROWN: ICrownGeometry | null = null;

function getCrown(): ICrownGeometry {
  CROWN ??= {
    gold: createCrownGoldGeometry(),
    pearls: createCrownPearlGeometry(),
    gems: createCrownGemGeometry(),
  };
  return CROWN;
}

/** A little golden crown set level on top of the hair. */
export default function PrincessCrownModel({ color, hairStyle }: WearableModelProps): ReactElement {
  const crown = getCrown();
  const seatY: number = useMemo(() => princessCrownSeatY(hairStyle), [hairStyle]);
  return (
    <group position={[0, seatY, 0]}>
      <mesh geometry={crown.gold} dispose={null}>
        <meshStandardMaterial color={color} metalness={GOLD_METALNESS} roughness={GOLD_ROUGHNESS} />
      </mesh>
      <mesh geometry={crown.pearls} dispose={null}>
        <meshStandardMaterial color={PEARL_COLOR} roughness={0.25} />
      </mesh>
      <mesh geometry={crown.gems} dispose={null}>
        <meshStandardMaterial color={GEM_COLOR} roughness={0.15} metalness={0.2} flatShading />
      </mesh>
    </group>
  );
}
