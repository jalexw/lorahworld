"use client";

import type { HairStyle } from "@lorahworld/common/player";
import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Mesh, MeshStandardMaterial } from "three";
import BodyParts from "./CharacterBodyPartEnum";
import { getHairGeometry, type HeadCovering } from "./hair-under-hat";

export interface HairProps {
  hairStyle: HairStyle;
  hairColor: string;
  /** A worn hat's covering: the hair is pressed inside its crown. */
  covering?: HeadCovering | null;
}

extend({
  MeshStandardMaterial,
  Mesh,
});

/** Glossy enough for a streak of light down each lock, never plastic. */
const HAIR_ROUGHNESS: number = 0.62;

/**
 * The character's hair, drawn from the hair style registry.
 *
 * Hair is rendered inside the head group, which already applies the head's
 * position and scale — so the style's geometry is authored relative to the
 * head centre and follows head/torso animation automatically. Each style's
 * geometry is built once and shared by every character wearing it, so the
 * mesh opts out of react-three-fiber's unmount disposal. Under a hat the
 * style is drawn tucked inside the hat's crown (see `hair-under-hat.ts`),
 * also shared, so nothing pokes out through the hat.
 *
 * Every style's geometry carries a grey per-vertex shade (see
 * `hair-geometry/shade.ts`: darker roots, undersides and under-layer,
 * lighter ends), which the material multiplies the hair colour by — one
 * material, and one shader program, for every style. A little gloss lets
 * each lock catch a streak of light along its length.
 */
function Hair({ hairStyle, hairColor, covering = null }: HairProps): ReactElement {
  const geometry = getHairGeometry(hairStyle, covering);

  return (
    <group name={BodyParts.hair}>
      {geometry && (
        <mesh geometry={geometry} dispose={null}>
          <meshStandardMaterial
            color={hairColor}
            vertexColors
            roughness={HAIR_ROUGHNESS}
          />
        </mesh>
      )}
    </group>
  );
}

export default Hair;
