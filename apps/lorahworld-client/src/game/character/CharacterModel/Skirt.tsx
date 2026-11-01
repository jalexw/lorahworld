"use client";

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  type BufferAttribute,
} from "three";
import type { BodyType, IPlayerModelShape } from "@lorahworld/common/player";
import type { SkirtStyle } from "@/game/equipment/legwear-styles";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";
import { createSkirtParts, type ISkirtPart, type ISkirtParts } from "./body/skirt-parts";
import { poseSkirt, type ISkirtLegPose } from "./body/skirt-pose";
import {
  copySkirtLegPose,
  createSkirtLegPose,
  findSkirtRig,
  isSameSkirtLegPose,
  readSkirtLegPose,
  type ISkirtRig,
} from "./skirt-rig";

extend({ Group, Mesh, MeshStandardMaterial });

export interface SkirtProps {
  style: SkirtStyle;
  color: string;
  bodyType: BodyType;
  /** The torso's widening, which the skirt hangs over (see `Torso`). */
  bodyScale: number;
  /**
   * How much further out it hangs than a skirt would: a tunic's or robe's
   * hem over a worn skirt (see `TORSO_WEAR_STYLES`).
   */
  outset?: number;
}

/** A hem trim a shade darker than the skirt. */
function hemTrimColor(color: string): string {
  return `#${new Color(color).multiplyScalar(0.6).getHexString()}`;
}

function posePart(part: ISkirtPart, pose: ISkirtLegPose, thighLength: number): void {
  const position = part.geometry.getAttribute("position") as BufferAttribute;
  const normal = part.geometry.getAttribute("normal") as BufferAttribute;
  poseSkirt(
    part.skin,
    pose,
    thighLength,
    position.array as Float32Array,
    normal.array as Float32Array,
  );
  position.needsUpdate = true;
  normal.needsUpdate = true;
}

/**
 * A worn skirt, hung inside the animated torso group from the waistband
 * (under the belt) over the bare legs. Every frame the legs have moved it
 * is swung with them (`body/skirt-pose.ts`): the front with the leg
 * furthest forward, the back with the leg furthest back, so a stride or a
 * crouch carries the cloth rather than poking through it. A standing
 * character's skirt is left alone.
 */
function Skirt({ style, color, bodyType, bodyScale, outset = 0 }: SkirtProps): ReactElement {
  const shape: IPlayerModelShape = useCharacterModelJoints();
  const parts: ISkirtParts = useMemo(
    () => createSkirtParts(shape, bodyType, bodyScale, style, outset),
    [shape, bodyType, bodyScale, style, outset],
  );
  useEffect(
    () => () => {
      parts.cloth.geometry.dispose();
      parts.trim?.geometry.dispose();
    },
    [parts],
  );

  const groupRef = useRef<Group>(null);
  const rigRef = useRef<ISkirtRig | null>(null);
  const pose = useRef<ISkirtLegPose>(createSkirtLegPose());
  const posed = useRef<{ parts: ISkirtParts | null; pose: ISkirtLegPose }>({
    parts: null,
    pose: createSkirtLegPose(),
  });

  useFrame(() => {
    const group = groupRef.current;
    if (!group) {
      return;
    }
    rigRef.current ??= findSkirtRig(group);
    const rig = rigRef.current;
    if (!rig) {
      return;
    }
    readSkirtLegPose(rig, pose.current);
    if (posed.current.parts === parts && isSameSkirtLegPose(pose.current, posed.current.pose)) {
      return;
    }
    posePart(parts.cloth, pose.current, parts.thighLength);
    if (parts.trim) {
      posePart(parts.trim, pose.current, parts.thighLength);
    }
    posed.current.parts = parts;
    copySkirtLegPose(pose.current, posed.current.pose);
  });

  return (
    <group ref={groupRef}>
      <mesh geometry={parts.cloth.geometry} dispose={null}>
        <meshStandardMaterial color={color} />
      </mesh>
      {parts.trim && (
        <mesh geometry={parts.trim.geometry} dispose={null}>
          <meshStandardMaterial color={hemTrimColor(color)} />
        </mesh>
      )}
    </group>
  );
}

export default Skirt;
