"use client";

import { useEffect, useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { DoubleSide, Group, Mesh, MeshStandardMaterial, type BufferGeometry } from "three";
import type { EyeType } from "@lorahworld/common/player";
import BodyParts from "./CharacterBodyPartEnum";
import { getEyeStyle } from "./eye-style-registry";
import type { FaceLayout } from "./face/face-layout";
import {
  createGlassesFrameGeometry,
  createGlassesLensGeometry,
  getGlassesLayout,
  type GlassesLayout,
} from "./glasses-geometry";

extend({ Group, Mesh, MeshStandardMaterial });

export interface GlassesProps {
  eyeType: EyeType;
  eyeSize: number;
  /** The face the glasses are fitted to (where its eyes sit). */
  face: FaceLayout;
}

const FRAME_COLOR: string = "#1f2937";
const LENS_COLOR: string = "#bfdbfe";
const LENS_OPACITY: number = 0.28;

/**
 * A pair of glasses fitted around the eyes: sized from the eye style and eye
 * size and hung where the face's layout seats the eyes (see
 * `glasses-geometry.ts`), so the lens rings sit just in front of whatever
 * eyes the character has. Rendered inside the head group like the
 * eyes and hair.
 *
 * The geometry depends on the appearance, so unlike the shared eye and hair
 * geometry it is built per character and disposed when it changes.
 */
function Glasses({ eyeType, eyeSize, face }: GlassesProps): ReactElement {
  const layout: GlassesLayout = useMemo(
    () =>
      getGlassesLayout({
        eyeSize,
        eyeExtent: getEyeStyle(eyeType).extent,
        socketX: face.eyeSocketX,
        socketY: face.eyeSocketY,
        eyeFrontZ: face.eyeFrontZ,
      }),
    [eyeSize, eyeType, face],
  );

  const frameGeometry: BufferGeometry = useMemo(
    () => createGlassesFrameGeometry(layout),
    [layout],
  );
  const lensGeometry: BufferGeometry = useMemo(
    () => createGlassesLensGeometry(layout),
    [layout],
  );

  useEffect(() => {
    return () => {
      frameGeometry.dispose();
      lensGeometry.dispose();
    };
  }, [frameGeometry, lensGeometry]);

  return (
    <group name={BodyParts.glasses}>
      <mesh geometry={frameGeometry} dispose={null}>
        <meshStandardMaterial color={FRAME_COLOR} />
      </mesh>
      <mesh geometry={lensGeometry} dispose={null}>
        <meshStandardMaterial
          color={LENS_COLOR}
          transparent
          opacity={LENS_OPACITY}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
}

export default Glasses;
