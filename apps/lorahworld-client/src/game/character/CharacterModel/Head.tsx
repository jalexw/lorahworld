"use client";

import { useMemo, type ReactElement, type ReactNode, type RefObject } from "react";
import BodyParts from "./CharacterBodyPartEnum";
import type {
  BodyType,
  EyeType,
  HairStyle,
  IFaceFeatures,
  IPlayerModelShape,
} from "@lorahworld/common/player";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";
import { extend } from "@react-three/fiber";
import { CylinderGeometry, Mesh, MeshStandardMaterial } from "three";
import Hair from "./Hair";
import Eyes from "./Eyes";
import Glasses from "./Glasses";
import Face from "./Face";
import Ears from "./ears/Ears";
import { getHairStyle } from "./hair-style-registry";
import useFaceModel from "./face/use-face-model";
import { getFaceColors, type FaceColors } from "./face/face-colors";
import { getBodyTypeFaceStyle } from "./face/body-type-face-style";
import type { HeadCovering } from "./hair-under-hat";

extend({
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
});

export interface HeadProps {
  headScale: number;
  bodyType: BodyType;
  skinColor: string;
  eyeSize: number;
  eyeColor: string;
  eyeType: EyeType;
  /** The face's tunable features (chin, cheekbones, nose, mouth, eye spacing, blush, freckles). */
  face: IFaceFeatures;
  hasGlasses: boolean;
  hairStyle: HairStyle;
  hairColor: string;
  /**
   * What a worn hat or helmet covers of the head, if one is worn: the hair
   * is tucked inside it rather than poking through (see `hair-under-hat.ts`).
   */
  headCovering?: HeadCovering | null;
  /**
   * The head's material, exposed so whoever wears this rig as a mob can
   * flash it when the mob takes damage.
   */
  headMaterialRef?: RefObject<MeshStandardMaterial | null>;
  /**
   * Extra nodes worn on the head (a mob's horns, say), authored in head
   * space like the hair: the cranium is a sphere of radius 0.7 at the
   * origin and +z is the face. They scale with `headScale` and follow head
   * nods.
   */
  accessory?: ReactNode;
}

/** How far up into the head the neck reaches (head space), hidden inside it. */
const NECK_TOP_IN_HEAD: number = -0.2;
/** How far down into the torso the neck reaches below its top. */
const NECK_DEPTH_INTO_TORSO: number = 0.12;

/**
 * Head, face, ears, eyes, glasses, and hair, parented inside the animated
 * `torso` group, on a neck.
 *
 * The outer group is an unanimated "socket" placed at the head joint (relative
 * to the torso bottom), which also holds the neck rising out of the torso; the
 * named `head` group inside rests at the origin so animation rotation tracks
 * nod/turn the head around its joint — and the head follows torso bobs and
 * leans automatically.
 *
 * The head itself is sculpted per face (see `face/`): the cranium is the
 * same sphere the hair and hats are fitted to, with the jaw, chin,
 * cheekbones and nose blended onto it and sockets the eyes sit in.
 */
function Head({
  headScale,
  bodyType,
  skinColor,
  eyeSize,
  eyeColor,
  eyeType,
  face,
  hasGlasses,
  hairStyle,
  hairColor,
  headCovering = null,
  headMaterialRef,
  accessory,
}: HeadProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();
  // The rig style's own head size (the petite build's bigger head)
  // multiplies the appearance's head scale; everything in head space — the
  // head, face, hair, hats — scales together, so styles authored for the
  // classic head keep fitting. The whole head space is drawn a little
  // shallower front to back than it is wide (the rig's head depth), so the
  // round head does not run long from the face to the back of the skull
  const rigHead = jointPositions.rig.head;
  const totalHeadScale: number = rigHead.scale * headScale;
  const headDepthScale: number = totalHeadScale * rigHead.depth;

  const faceModel = useFaceModel({ features: face, eyeType, eyeSize });
  // A boy's face is finished with fainter blush and less sparkle
  const faceStyle = getBodyTypeFaceStyle(bodyType);
  const faceColors: FaceColors = useMemo(
    () => getFaceColors(skinColor, hairColor),
    [skinColor, hairColor],
  );

  const headPosition = jointPositions.head;
  const torsoOrigin = jointPositions.torsoBottom;
  const socketOffset = {
    x: headPosition.x - torsoOrigin.x,
    y: headPosition.y - torsoOrigin.y,
    z: headPosition.z - torsoOrigin.z,
  };

  // The neck runs from inside the top of the torso up into the head
  const neckBottom: number =
    jointPositions.torsoTop.y - headPosition.y - NECK_DEPTH_INTO_TORSO;
  const neckTop: number = NECK_TOP_IN_HEAD * totalHeadScale;
  const neckLength: number = Math.max(0.01, neckTop - neckBottom);
  const neckRadius: number = jointPositions.rig.neck.radius[bodyType];

  return (
    <group position={[socketOffset.x, socketOffset.y, socketOffset.z]}>
      <mesh name={BodyParts.neck} position={[0, neckBottom + neckLength / 2, -0.02]}>
        <cylinderGeometry args={[neckRadius * 0.92, neckRadius, neckLength, 14]} />
        <meshStandardMaterial color={skinColor} />
      </mesh>

      <group name={BodyParts.head}>
        <group scale={[totalHeadScale, totalHeadScale, headDepthScale]}>
          <mesh geometry={faceModel.headGeometry} dispose={null}>
            <meshStandardMaterial ref={headMaterialRef} color={skinColor} />
          </mesh>

          <Face
            model={faceModel}
            colors={faceColors}
            blush={face.blush * faceStyle.blushStrength}
            freckles={face.freckles}
          />

          <Eyes
            eyeType={eyeType}
            eyeColor={eyeColor}
            rightEye={faceModel.layout.rightEye}
            leftEye={faceModel.layout.leftEye}
            skinColor={skinColor}
            highlights={faceStyle.highlights}
          />

          {hasGlasses && (
            <Glasses eyeType={eyeType} eyeSize={eyeSize} face={faceModel.layout} />
          )}

          {!getHairStyle(hairStyle).coversEars && (
            <Ears earStyle={face.earStyle} skinColor={skinColor} bowlColor={faceColors.earBowl} />
          )}

          <Hair
            hairStyle={hairStyle}
            hairColor={hairColor}
            covering={headCovering}
          />

          {accessory}
        </group>
      </group>
    </group>
  )
}

export default Head;
