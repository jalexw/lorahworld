"use client";

import type { EarStyle } from "@lorahworld/common/player";
import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Group, Mesh, MeshStandardMaterial } from "three";
import BodyParts from "../CharacterBodyPartEnum";
import { EAR_STYLE_REGISTRY } from "./ear-styles";

extend({ Group, Mesh, MeshStandardMaterial });

export interface EarsProps {
  earStyle: EarStyle;
  skinColor: string;
  /** The inner bowl: the skin, a little deeper and rosier. */
  bowlColor: string;
}

/** Each ear, the right as authored and the left mirrored across the face. */
const SIDES: readonly (1 | -1)[] = [1, -1];

/**
 * Both ears, in head space (inside the head group, so they turn and scale
 * with the head). The geometry is shared by everyone with the style, so
 * the meshes opt out of unmount disposal. Hair that hangs over the ears
 * hides them — `Head` leaves them out under such a style.
 */
function Ears({ earStyle, skinColor, bowlColor }: EarsProps): ReactElement {
  const { outer, bowl } = EAR_STYLE_REGISTRY[earStyle].getGeometry();
  return (
    <group name={BodyParts.ears}>
      {SIDES.map((side) => (
        <group key={side} scale={[side, 1, 1]}>
          <mesh geometry={outer} dispose={null}>
            <meshStandardMaterial color={skinColor} />
          </mesh>
          <mesh geometry={bowl} dispose={null}>
            <meshStandardMaterial color={bowlColor} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default Ears;
