"use client";

import type { HairStyle } from "@lorahworld/common/player";
import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Mesh, MeshStandardMaterial } from "three";
import BodyParts from "./CharacterBodyPartEnum";
import { getHairStyle } from "./hair-style-registry";

export interface HairProps {
  hairStyle: HairStyle;
  hairColor: string;
}

extend({
  MeshStandardMaterial,
  Mesh,
});

/**
 * The character's hair, drawn from the hair style registry.
 *
 * Hair is rendered inside the head group, which already applies the head's
 * position and scale — so the style's geometry is authored relative to the
 * head centre and follows head/torso animation automatically. Each style's
 * geometry is built once and shared by every character wearing it, so the
 * mesh opts out of react-three-fiber's unmount disposal.
 */
function Hair({ hairStyle, hairColor }: HairProps): ReactElement {
  const geometry = getHairStyle(hairStyle).getGeometry();

  return (
    <group name={BodyParts.hair}>
      {geometry && (
        <mesh geometry={geometry} dispose={null}>
          <meshStandardMaterial color={hairColor} />
        </mesh>
      )}
    </group>
  );
}

export default Hair;
