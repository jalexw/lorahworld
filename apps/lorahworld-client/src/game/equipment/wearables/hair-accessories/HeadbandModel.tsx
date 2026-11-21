"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Mesh } from "three";
import type { WearableModelProps } from "../../WearableModelProps";
import FabricMaterial from "../../fabric/FabricMaterial";
import { getBandPieceGeometry, HEADBAND } from "./band-pieces";

extend({ Mesh });

/** A padded headband over the hair from ear to ear, in a soft sheen. */
export default function HeadbandModel({ color, pattern, hairStyle }: WearableModelProps): ReactElement {
  return (
    <mesh geometry={getBandPieceGeometry(HEADBAND, hairStyle)} dispose={null}>
      <FabricMaterial color={color} pattern={pattern} roughness={0.45} />
    </mesh>
  );
}
