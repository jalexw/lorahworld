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
}

/**
 * The features drawn on the face beyond the eyes: the brows and the mouth's
 * parts (the nose and chin are sculpted into the head itself). Geometry is
 * the shared face model's, so the meshes never dispose it.
 */
function Face({ model, colors }: FaceProps): ReactElement {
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
    </group>
  );
}

export default Face;
