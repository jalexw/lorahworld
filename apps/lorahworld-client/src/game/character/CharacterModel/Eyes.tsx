"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { DoubleSide, Group, Mesh, MeshStandardMaterial } from "three";
import type { EyeType } from "@lorahworld/common/player";
import BodyParts, { type CharacterBodyPart } from "./CharacterBodyPartEnum";
import {
  getEyeHighlightGeometry,
  getEyeHighlightPosition,
  getEyeStyle,
  type EyeHighlight,
  type EyeStyleDefinition,
} from "./eye-style-registry";
import type { EyePlacement } from "./face/face-layout";

extend({ Group, Mesh, MeshStandardMaterial });

export interface EyesProps {
  eyeType: EyeType;
  eyeColor: string;
  /**
   * Where each eye sits in its socket (see `face/face-layout.ts`): placed,
   * turned to follow the face, and scaled by the appearance's `eyeSize` —
   * flattened front to back so it sits in the face rather than bulging out.
   */
  rightEye: EyePlacement;
  leftEye: EyePlacement;
  /** Colours the eyelid of styles that draw one. */
  skinColor: string;
  /** The catchlights on an iris eye (see `face/body-type-face-style.ts`). */
  highlights: readonly EyeHighlight[];
}

const PUPIL_COLOR: string = "#000000";
/** The white of the eye, for styles with an iris (a touch off pure white). */
const SCLERA_COLOR: string = "#f6f6f2";
/** The catchlight glints on the pupil. */
const HIGHLIGHT_COLOR: string = "#ffffff";
/** The lash line along the eyelid (and the lashes style's liner and lashes): a soft near-black. */
const LINER_COLOR: string = "#1e1418";

interface EyeProps {
  style: EyeStyleDefinition;
  eyeColor: string;
  placement: EyePlacement;
  skinColor: string;
  name: CharacterBodyPart;
  pupilName: CharacterBodyPart;
  highlights: readonly EyeHighlight[];
  /**
   * The eye on the -x side: its style's liner (authored for the +x eye) is
   * drawn mirrored so its lashes flick outward.
   */
  mirrored: boolean;
}

/**
 * One eye: the style's eyeball, optional iris, pupil, catchlights,
 * optional lid and optional liner, authored in unit eye space and placed,
 * turned and scaled together by its placement — so the pupil stays on the surface of a big
 * eye instead of sinking inside it. A style with an iris draws a white eyeball with the
 * eye colour on the iris; one without paints the whole eyeball in the eye
 * colour (the cat eye's yellow ball). Geometries are shared per style (see
 * the registry), so the meshes never dispose them.
 */
function Eye({
  style,
  eyeColor,
  placement,
  skinColor,
  name,
  pupilName,
  mirrored,
  highlights,
}: EyeProps): ReactElement {
  const iris = style.iris;
  return (
    <group
      name={name}
      position={[...placement.position]}
      rotation={[0, placement.rotationY, 0]}
      scale={[...placement.scale]}
    >
      <mesh geometry={style.getEyeGeometry()} dispose={null}>
        <meshStandardMaterial color={iris ? SCLERA_COLOR : eyeColor} />
      </mesh>

      {iris && (
        <mesh geometry={iris.getGeometry()} position={[0, 0, iris.z]} dispose={null}>
          <meshStandardMaterial color={eyeColor} />
        </mesh>
      )}

      <mesh
        name={pupilName}
        geometry={style.getPupilGeometry()}
        position={[0, 0, style.pupilZ]}
        dispose={null}
      >
        <meshStandardMaterial color={PUPIL_COLOR} />
      </mesh>

      {iris &&
        highlights.map((highlight, index) => (
          <mesh
            key={index}
            geometry={getEyeHighlightGeometry(highlight)}
            position={getEyeHighlightPosition(style, highlight)}
            dispose={null}
          >
            <meshStandardMaterial
              color={HIGHLIGHT_COLOR}
              emissive={HIGHLIGHT_COLOR}
              emissiveIntensity={0.6}
            />
          </mesh>
        ))}

      {style.getLidGeometry && (
        <mesh geometry={style.getLidGeometry()} dispose={null}>
          <meshStandardMaterial color={skinColor} />
        </mesh>
      )}

      {style.getLinerGeometry && (
        <mesh
          geometry={style.getLinerGeometry()}
          scale={[mirrored ? -1 : 1, 1, 1]}
          dispose={null}
        >
          <meshStandardMaterial color={LINER_COLOR} roughness={0.8} side={DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

/**
 * Both eyes, rendered inside the head group (which applies the head's
 * position and scale, so the eyes follow head and torso animation).
 */
function Eyes({
  eyeType,
  eyeColor,
  rightEye,
  leftEye,
  skinColor,
  highlights,
}: EyesProps): ReactElement {
  const style: EyeStyleDefinition = getEyeStyle(eyeType);

  return (
    <group name={BodyParts.eyes}>
      <Eye
        style={style}
        eyeColor={eyeColor}
        placement={leftEye}
        skinColor={skinColor}
        name={BodyParts.eyeLeft}
        pupilName={BodyParts.eyePupilLeft}
        mirrored={leftEye.position[0] < 0}
        highlights={highlights}
      />
      <Eye
        style={style}
        eyeColor={eyeColor}
        placement={rightEye}
        skinColor={skinColor}
        name={BodyParts.eyeRight}
        pupilName={BodyParts.eyePupilRight}
        mirrored={rightEye.position[0] < 0}
        highlights={highlights}
      />
    </group>
  );
}

export default Eyes;
