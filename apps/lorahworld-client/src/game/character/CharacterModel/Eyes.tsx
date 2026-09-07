"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Group, Mesh, MeshStandardMaterial } from "three";
import type { EyeType } from "@lorahworld/common/player";
import BodyParts, { type CharacterBodyPart } from "./CharacterBodyPartEnum";
import { getEyeStyle, type EyeStyleDefinition } from "./eye-style-registry";
import { EYE_SOCKET_X, EYE_SOCKET_Y, EYE_SOCKET_Z } from "./eye-layout";

extend({ Group, Mesh, MeshStandardMaterial });

export interface EyesProps {
  eyeType: EyeType;
  eyeColor: string;
  /** The appearance's `eyeSize`: a uniform scale on each whole eye. */
  eyeSize: number;
  /** Colours the eyelid of styles that draw one. */
  skinColor: string;
}

const PUPIL_COLOR: string = "#000000";

interface EyeProps {
  style: EyeStyleDefinition;
  eyeColor: string;
  eyeSize: number;
  skinColor: string;
  /** -1 for the character's left eye, +1 for the right. */
  side: -1 | 1;
  name: CharacterBodyPart;
  pupilName: CharacterBodyPart;
}

/**
 * One eye: the style's eyeball, pupil and optional lid, authored in unit eye
 * space and scaled together by `eyeSize` — so the pupil stays on the surface
 * of a big eye instead of sinking inside it. Geometries are shared per style
 * (see the registry), so the meshes never dispose them.
 */
function Eye({
  style,
  eyeColor,
  eyeSize,
  skinColor,
  side,
  name,
  pupilName,
}: EyeProps): ReactElement {
  return (
    <group
      name={name}
      position={[side * EYE_SOCKET_X, EYE_SOCKET_Y, EYE_SOCKET_Z]}
      scale={[eyeSize, eyeSize, eyeSize]}
    >
      <mesh geometry={style.getEyeGeometry()} dispose={null}>
        <meshStandardMaterial color={eyeColor} />
      </mesh>

      <mesh
        name={pupilName}
        geometry={style.getPupilGeometry()}
        position={[0, 0, style.pupilZ]}
        dispose={null}
      >
        <meshStandardMaterial color={PUPIL_COLOR} />
      </mesh>

      {style.getLidGeometry && (
        <mesh geometry={style.getLidGeometry()} dispose={null}>
          <meshStandardMaterial color={skinColor} />
        </mesh>
      )}
    </group>
  );
}

/**
 * Both eyes, rendered inside the head group (which applies the head's
 * position and scale, so the eyes follow head and torso animation).
 */
function Eyes({ eyeType, eyeColor, eyeSize, skinColor }: EyesProps): ReactElement {
  const style: EyeStyleDefinition = getEyeStyle(eyeType);

  return (
    <group name={BodyParts.eyes}>
      <Eye
        style={style}
        eyeColor={eyeColor}
        eyeSize={eyeSize}
        skinColor={skinColor}
        side={-1}
        name={BodyParts.eyeLeft}
        pupilName={BodyParts.eyePupilLeft}
      />
      <Eye
        style={style}
        eyeColor={eyeColor}
        eyeSize={eyeSize}
        skinColor={skinColor}
        side={1}
        name={BodyParts.eyeRight}
        pupilName={BodyParts.eyePupilRight}
      />
    </group>
  );
}

export default Eyes;
