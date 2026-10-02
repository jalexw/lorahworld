"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Group, Mesh, MeshStandardMaterial } from "three";
import BodyParts from "./CharacterBodyPartEnum";
import type { FaceColors } from "./face/face-colors";
import type { FaceModel } from "./face/face-model";

extend({ Group, Mesh, MeshStandardMaterial });

export interface FaceProps {
  model: FaceModel;
  colors: FaceColors;
  /** How rosy the cheeks are, 0 (none) to 1 (see the appearance's `blush`). */
  blush: number;
  /** How strongly the freckles show, 0 (none) to 1 (the appearance's `freckles`). */
  freckles: number;
}

/** How opaque the blush's solid middle is at full blush. */
const BLUSH_MAX_OPACITY: number = 0.9;
/** How opaque the freckles are at their strongest. */
const FRECKLES_MAX_OPACITY: number = 0.85;

/**
 * The features drawn on the face beyond the eyes: the brows, the mouth's
 * parts and the blush and freckles on the cheeks (the nose and chin are
 * sculpted into the head itself). Geometry is the shared face model's, so the meshes
 * never dispose it. The blush is a soft-edged transparent layer just off
 * the skin (its edge fades out through its vertex alpha), drawn after the
 * skin and pulled toward the camera so it never z-fights it; the freckles
 * are spots floated just over it the same way.
 */
function Face({ model, colors, blush, freckles }: FaceProps): ReactElement {
  return (
    <group name={BodyParts.face}>
      <mesh geometry={model.browGeometry} dispose={null}>
        <meshStandardMaterial color={colors.brow} roughness={0.9} />
      </mesh>
      {model.mouthParts.map((part, index) => (
        <mesh key={index} geometry={part.geometry} dispose={null}>
          <meshStandardMaterial color={colors[part.color]} roughness={0.6} />
        </mesh>
      ))}
      {blush > 0 && (
        <mesh geometry={model.blushGeometry} dispose={null} renderOrder={1}>
          <meshStandardMaterial
            color={colors.blush}
            vertexColors
            transparent
            opacity={BLUSH_MAX_OPACITY * blush}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
            roughness={0.9}
          />
        </mesh>
      )}
      {freckles > 0 && (
        <mesh geometry={model.frecklesGeometry} dispose={null} renderOrder={2}>
          <meshStandardMaterial
            color={colors.freckle}
            transparent
            opacity={FRECKLES_MAX_OPACITY * freckles}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-3}
            polygonOffsetUnits={-3}
            roughness={0.9}
          />
        </mesh>
      )}
    </group>
  );
}

export default Face;
