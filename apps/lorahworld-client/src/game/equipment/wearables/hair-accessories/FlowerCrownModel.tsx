"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Mesh, MeshStandardMaterial } from "three";
import type { WearableModelProps } from "../../WearableModelProps";
import { getFlowerCrownGeometry } from "./flower-crown-geometry";

extend({ Mesh, MeshStandardMaterial });

/** A wreath of meadow flowers round the head, its colours its own (painted per vertex). */
export default function FlowerCrownModel({ hairStyle }: WearableModelProps): ReactElement {
  return (
    <mesh geometry={getFlowerCrownGeometry(hairStyle)} dispose={null}>
      <meshStandardMaterial vertexColors roughness={0.8} />
    </mesh>
  );
}
