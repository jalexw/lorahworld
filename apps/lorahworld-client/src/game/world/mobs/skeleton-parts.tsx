"use client";

// skeleton-parts.tsx
//
// The skeleton's limbs and skull (see SkeletonModel.tsx), each a group the
// model poses from the frame loop through its ref.

import type { ReactElement, RefObject } from "react";
import type { Group, MeshStandardMaterial } from "three";

export const BONE_COLOR = "#e4dcc4";
const SOCKET_COLOR = "#16110e";
const EYE_GLOW_COLOR = "#7cf0ff";

/** Hip height: the leg bones hang from here. */
export const HIP_HEIGHT = 0.95;
const THIGH_LENGTH = 0.46;
const SHIN_LENGTH = 0.45;
export const SHOULDER_HEIGHT = 1.53;
const UPPER_ARM_LENGTH = 0.32;
const FOREARM_LENGTH = 0.3;

/** A thigh and shin, knee bending as it walks. */
export function SkeletonLeg({
  side,
  legRef,
  shinRef,
  bone,
}: {
  side: -1 | 1;
  legRef: RefObject<Group | null>;
  shinRef: RefObject<Group | null>;
  bone: MeshStandardMaterial;
}): ReactElement {
  return (
    <group ref={legRef} position={[side * 0.13, HIP_HEIGHT, 0]}>
      <mesh position={[0, -THIGH_LENGTH / 2, 0]} material={bone}>
        <cylinderGeometry args={[0.032, 0.026, THIGH_LENGTH, 6]} />
      </mesh>
      <group ref={shinRef} position={[0, -THIGH_LENGTH, 0]}>
        <mesh material={bone}>
          <sphereGeometry args={[0.045, 8, 6]} />
        </mesh>
        <mesh position={[0, -SHIN_LENGTH / 2, 0]} material={bone}>
          <cylinderGeometry args={[0.026, 0.022, SHIN_LENGTH, 6]} />
        </mesh>
        <mesh position={[0, -SHIN_LENGTH + 0.02, 0.05]} material={bone}>
          <boxGeometry args={[0.09, 0.045, 0.2]} />
        </mesh>
      </group>
    </group>
  );
}

/** An upper arm, forearm and bony hand, swinging from the shoulder. */
export function SkeletonArm({
  side,
  armRef,
  bone,
}: {
  side: -1 | 1;
  armRef: RefObject<Group | null>;
  bone: MeshStandardMaterial;
}): ReactElement {
  return (
    <group ref={armRef} position={[side * 0.24, SHOULDER_HEIGHT, 0]} rotation={[0, 0, side * 0.12]}>
      <mesh position={[0, -UPPER_ARM_LENGTH / 2, 0]} material={bone}>
        <cylinderGeometry args={[0.026, 0.022, UPPER_ARM_LENGTH, 6]} />
      </mesh>
      {/* The forearm, a little bent at the elbow */}
      <group position={[0, -UPPER_ARM_LENGTH, 0]} rotation={[-0.35, 0, 0]}>
        <mesh material={bone}>
          <sphereGeometry args={[0.035, 6, 5]} />
        </mesh>
        <mesh position={[0, -FOREARM_LENGTH / 2, 0]} material={bone}>
          <cylinderGeometry args={[0.02, 0.018, FOREARM_LENGTH, 6]} />
        </mesh>
        <mesh position={[0, -FOREARM_LENGTH - 0.04, 0]} scale={[0.8, 1.2, 0.5]} material={bone}>
          <sphereGeometry args={[0.05, 6, 5]} />
        </mesh>
      </group>
    </group>
  );
}

/** The skull: a cranium, hollow sockets with a cold glow in them, and a chattering jaw. */
export function SkeletonSkull({
  headRef,
  jawRef,
  bone,
}: {
  headRef: RefObject<Group | null>;
  jawRef: RefObject<Group | null>;
  bone: MeshStandardMaterial;
}): ReactElement {
  return (
    <group ref={headRef} position={[0, 1.68, 0]}>
      <mesh position={[0, 0.13, 0]} scale={[0.92, 1, 1.05]} material={bone}>
        <sphereGeometry args={[0.15, 14, 12]} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.058, 0.13, 0.132]} scale={[1, 1.1, 0.6]}>
            <sphereGeometry args={[0.042, 8, 6]} />
            <meshStandardMaterial color={SOCKET_COLOR} roughness={1} />
          </mesh>
          <mesh position={[side * 0.058, 0.13, 0.152]}>
            <sphereGeometry args={[0.014, 6, 5]} />
            <meshStandardMaterial color={EYE_GLOW_COLOR} emissive={EYE_GLOW_COLOR} emissiveIntensity={1.5} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.07, 0.145]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[0.025, 0.04, 0.02]} />
        <meshStandardMaterial color={SOCKET_COLOR} roughness={1} />
      </mesh>
      {/* The jaw hinges just in front of the ears */}
      <group ref={jawRef} position={[0, 0.03, 0.02]}>
        <mesh position={[0, -0.025, 0.06]} material={bone}>
          <boxGeometry args={[0.16, 0.05, 0.13]} />
        </mesh>
      </group>
    </group>
  );
}
