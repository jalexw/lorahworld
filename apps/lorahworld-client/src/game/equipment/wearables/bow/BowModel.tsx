"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Mesh } from "three";
import type { IWearablePattern } from "@lorahworld/common/Equipment";
import FabricMaterial from "../../fabric/FabricMaterial";
import { getBowGeometry, type IBowShape } from "./bow-geometry";

extend({ Mesh });

/** Satin: smoother than plain cloth, with a soft sheen. */
export const SATIN_ROUGHNESS: number = 0.5;

export interface BowModelProps {
  shape: IBowShape;
  color: string;
  pattern?: IWearablePattern | null;
}

/** A tied ribbon bow (`bow-geometry.ts`) in satin, facing +z with its knot at the origin. */
export default function BowModel({ shape, color, pattern = null }: BowModelProps): ReactElement {
  return (
    <mesh geometry={getBowGeometry(shape).geometry} dispose={null}>
      <FabricMaterial color={color} pattern={pattern} roughness={SATIN_ROUGHNESS} />
    </mesh>
  );
}
