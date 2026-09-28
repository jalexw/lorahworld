"use client";

import { useContext, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  SphereGeometry,
  type Group,
} from "three";
import type { BowId } from "@lorahworld/common/Archery";
import { CHARACTER_RIG_NAME } from "@/game/character/CharacterModel/character-rig-name";
import ArrowMesh from "../arrow/ArrowMesh";
import HeldBowDrawContext, { type IHeldBowDrawSource } from "./HeldBowDrawContext";
import {
  BOW_LIMB_SEGMENTS,
  BOW_MODEL_SPECS,
  bowSegmentTransform,
  computeBowPose,
  type BowModelSpec,
  type IBowPose,
  type TBowPoint,
} from "./bow-geometry";

extend({ CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry });

const STRING_RADIUS = 0.008;
/** The arrow rests against the side of the grip, not through it. */
const ARROW_REST_OFFSET_X = 0.035;
const DRAW_HAND_RADIUS = 0.055;

const IDENTITY = new Quaternion();

/** The character rig this object hangs in, if it is in one. */
function findRigAncestor(object: Object3D): Object3D | null {
  let current: Object3D | null = object.parent;
  while (current) {
    if (current.name === CHARACTER_RIG_NAME) {
      return current;
    }
    current = current.parent;
  }
  return null;
}

function applySegment(mesh: Mesh | null, from: TBowPoint, to: TBowPoint): void {
  if (!mesh) {
    return;
  }
  const segment = bowSegmentTransform(from, to);
  mesh.position.set(...segment.position);
  mesh.rotation.set(segment.rotation_x, 0, 0);
  mesh.scale.set(1, Math.max(1e-4, segment.length), 1);
}

function mirror(point: TBowPoint): TBowPoint {
  return [-point[0], point[1]];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export interface BowModelProps {
  bow_id: BowId;
}

/**
 * 3D model for a bow: two limbs arcing forward of a taut string, a
 * leather-wrapped grip, and — while drawn — an arrow on the string. The
 * string, the limbs' flex, the nocked arrow and the aim all follow the
 * `HeldBowDrawContext` every frame (at rest without one); the shape is the
 * pure `computeBowPose`.
 *
 * Follows the held-item convention (see `HeldItemModel`): the grip at the
 * origin, the bow's length along ±Y, the arrow pointing +Z. In a
 * third-person hand the aim turns the whole bow upright in the character's
 * frame, whatever angle the drawing arm holds it at.
 */
export default function BowModel({ bow_id }: BowModelProps): ReactElement {
  const spec: BowModelSpec = BOW_MODEL_SPECS[bow_id];
  const source: IHeldBowDrawSource | null = useContext(HeldBowDrawContext);
  const rootRef = useRef<Group>(null);
  const upperLimbRefs = useRef<(Mesh | null)[]>([]);
  const lowerLimbRefs = useRef<(Mesh | null)[]>([]);
  const upperStringRef = useRef<Mesh>(null);
  const lowerStringRef = useRef<Mesh>(null);
  const arrowRef = useRef<Group>(null);
  const drawHandRef = useRef<Mesh>(null);
  const scratch = useMemo(
    () => ({ parent: new Quaternion(), rig: new Quaternion(), target: new Quaternion() }),
    [],
  );

  // Each limb piece tapers from the grip toward the tip
  const segmentRadii = useMemo(
    () =>
      Array.from({ length: BOW_LIMB_SEGMENTS }, (_, index) => ({
        near: lerp(spec.limb_radius_grip, spec.limb_radius_tip, index / BOW_LIMB_SEGMENTS),
        far: lerp(spec.limb_radius_grip, spec.limb_radius_tip, (index + 1) / BOW_LIMB_SEGMENTS),
      })),
    [spec],
  );

  useFrame(() => {
    const pull: number = source?.getPull() ?? 0;
    const nocked: boolean = source?.isNocked() ?? false;
    const pose: IBowPose = computeBowPose(spec, pull);

    for (let index = 0; index < BOW_LIMB_SEGMENTS; index++) {
      const from = pose.limb[index]!;
      const to = pose.limb[index + 1]!;
      applySegment(upperLimbRefs.current[index] ?? null, from, to);
      applySegment(lowerLimbRefs.current[index] ?? null, mirror(from), mirror(to));
    }
    const nock: TBowPoint = [0, pose.nock_z];
    applySegment(upperStringRef.current, pose.tip, nock);
    applySegment(lowerStringRef.current, mirror(pose.tip), nock);

    const arrow = arrowRef.current;
    if (arrow) {
      arrow.visible = nocked;
      arrow.position.set(ARROW_REST_OFFSET_X, 0, pose.nock_z);
    }
    const drawHand = drawHandRef.current;
    if (drawHand) {
      drawHand.visible = nocked;
      drawHand.position.set(ARROW_REST_OFFSET_X * 0.5, 0, pose.nock_z - DRAW_HAND_RADIUS * 0.6);
    }

    // Aimed from a third-person hand: right the bow in the character's frame
    const root = rootRef.current;
    if (!root) {
      return;
    }
    const aim: number = source?.getAimWeight() ?? 0;
    const rig: Object3D | null = aim > 0 ? findRigAncestor(root) : null;
    if (!rig || !root.parent) {
      root.quaternion.copy(IDENTITY);
      return;
    }
    root.parent.getWorldQuaternion(scratch.parent);
    rig.getWorldQuaternion(scratch.rig);
    scratch.target.copy(scratch.parent).invert().multiply(scratch.rig);
    root.quaternion.slerpQuaternions(IDENTITY, scratch.target, Math.min(1, aim));
  });

  const gripRadius: number = spec.limb_radius_grip * 1.25;

  return (
    <group ref={rootRef}>
      {/* Leather-wrapped grip */}
      <mesh>
        <cylinderGeometry args={[gripRadius, gripRadius, spec.grip_length, 8]} />
        <meshStandardMaterial color={spec.grip_color} roughness={0.95} />
      </mesh>

      {/* Limbs: unit-height pieces laid along the curve every frame */}
      {segmentRadii.map(({ near, far }, index) => (
        <mesh
          key={`upper-${index}`}
          ref={(mesh: Mesh | null) => {
            upperLimbRefs.current[index] = mesh;
          }}
        >
          <cylinderGeometry args={[far, near, 1, 6]} />
          <meshStandardMaterial
            color={index % 2 === 0 ? spec.wood_color : spec.wood_shade_color}
            roughness={0.85}
          />
        </mesh>
      ))}
      {segmentRadii.map(({ near, far }, index) => (
        <mesh
          key={`lower-${index}`}
          ref={(mesh: Mesh | null) => {
            lowerLimbRefs.current[index] = mesh;
          }}
        >
          <cylinderGeometry args={[far, near, 1, 6]} />
          <meshStandardMaterial
            color={index % 2 === 0 ? spec.wood_color : spec.wood_shade_color}
            roughness={0.85}
          />
        </mesh>
      ))}

      {/* The string, from each tip to the nock */}
      <mesh ref={upperStringRef}>
        <cylinderGeometry args={[STRING_RADIUS, STRING_RADIUS, 1, 4]} />
        <meshStandardMaterial color={spec.string_color} roughness={0.6} />
      </mesh>
      <mesh ref={lowerStringRef}>
        <cylinderGeometry args={[STRING_RADIUS, STRING_RADIUS, 1, 4]} />
        <meshStandardMaterial color={spec.string_color} roughness={0.6} />
      </mesh>

      {/* The arrow on the string while drawn */}
      <group ref={arrowRef} visible={false}>
        <ArrowMesh />
      </group>

      {/* First person: the fist drawing the string */}
      {source?.drawHandColor && (
        <mesh ref={drawHandRef} visible={false}>
          <sphereGeometry args={[DRAW_HAND_RADIUS, 12, 12]} />
          <meshStandardMaterial color={source.drawHandColor} />
        </mesh>
      )}
    </group>
  );
}
