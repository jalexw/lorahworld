"use client";

import { useRef, type ReactElement, type RefObject } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  type Group,
} from "three";
import type { MobModelProps } from "./MobModelProps";
import {
  advanceGaitPhase,
  easeToward,
  gaitAmplitude,
  horizontalSpeed,
} from "./animal-gait";
import { getSheepPalette, type ISheepPalette } from "./animal-palettes";
import {
  SHEEP_BODY,
  SHEEP_SHORN_BODY,
  layQuadrupedLegs,
  type IQuadrupedBody,
} from "./quadruped-bodies";
import { getSheepFleeceGeometry, getSheepShornCoatGeometry } from "./sheep-fleece";

extend({ Mesh, MeshStandardMaterial, SphereGeometry, CylinderGeometry });

/** Hip height: the legs hang from here, their tops sunk into the fleece (`SHEEP_BODY`). */
const LEG_LENGTH = SHEEP_BODY.hipHeight;
/** World units travelled per full cycle of the trot. */
const STRIDE_LENGTH = 0.9;
/** Speed at which the legs swing through their full arc. */
const FULL_STRIDE_SPEED = 3;
/** How far the neck dips to crop the grass (radians). */
const GRAZE_PITCH = 1.1;

/** Height above its base to float a sheep's health bar: clear of the fleece. */
export const SHEEP_HEALTH_BAR_HEIGHT = 1.3 as const satisfies number;

/** Where each leg hangs, and its phase in the trot (diagonal pairs in step). */
const LEGS = layQuadrupedLegs(SHEEP_BODY, "trot");
/** ...and where they hang once shorn: tucked in under the slimmer barrel. */
const SHORN_LEGS = layQuadrupedLegs(SHEEP_SHORN_BODY, "trot");

/**
 * Where the neck pivots to graze: at the shoulders, inside the fleece —
 * or, shorn, lower and further back, inside the slimmer barrel (the head is
 * carried on a short cropped neck from there to the same place).
 */
const NECK_PIVOT = [0, 0.74, 0.36] as const;
const SHORN_NECK_PIVOT = [0, 0.66, 0.28] as const;
/** The head's offset from a shorn sheep's neck pivot: where the woolly sheep's pivot is. */
const SHORN_HEAD_OFFSET = [
  NECK_PIVOT[0] - SHORN_NECK_PIVOT[0],
  NECK_PIVOT[1] - SHORN_NECK_PIVOT[1],
  NECK_PIVOT[2] - SHORN_NECK_PIVOT[2],
] as const;

function SheepLeg({
  x,
  z,
  legRef,
  palette,
}: {
  x: number;
  z: number;
  legRef: RefObject<Group | null>;
  palette: ISheepPalette;
}): ReactElement {
  return (
    <group ref={legRef} position={[x, LEG_LENGTH, z]}>
      <mesh position={[0, -LEG_LENGTH / 2, 0]}>
        <cylinderGeometry args={[SHEEP_BODY.legTopRadius, 0.035, LEG_LENGTH, 6]} />
        <meshStandardMaterial color={palette.face} roughness={0.85} />
      </mesh>
      <mesh position={[0, -LEG_LENGTH + 0.025, 0]}>
        <cylinderGeometry args={[0.036, 0.042, 0.05, 6]} />
        <meshStandardMaterial color={palette.hoof} roughness={0.6} />
      </mesh>
    </group>
  );
}

/**
 * The dark face under a woolly topknot, pivoting at the shoulders to graze
 * — shorn, on a short close-cropped neck from lower in the barrel, so the
 * head sits just where it did and still meets the body.
 */
function SheepHead({
  neckRef,
  palette,
  shorn,
}: {
  neckRef: RefObject<Group | null>;
  palette: ISheepPalette;
  shorn: boolean;
}): ReactElement {
  if (!shorn) {
    return (
      <group ref={neckRef} position={NECK_PIVOT}>
        <SheepFace palette={palette} />
      </group>
    );
  }
  return (
    <group ref={neckRef} position={SHORN_NECK_PIVOT}>
      {/* The cropped neck, from inside the barrel to under the face */}
      <mesh position={[0, 0.04, 0.07]} rotation={[-0.45, 0, 0]} scale={[0.085, 0.095, 0.13]}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color={palette.wool} roughness={1} />
      </mesh>
      <group position={SHORN_HEAD_OFFSET}>
        <SheepFace palette={palette} />
      </group>
    </group>
  );
}

/** The head itself, about the neck pivot of a woolly sheep. */
function SheepFace({ palette }: { palette: ISheepPalette }): ReactElement {
  return (
    <>
      <mesh position={[0, 0.04, 0.22]} scale={[0.78, 0.85, 1.2]}>
        <sphereGeometry args={[0.12, 12, 10]} />
        <meshStandardMaterial color={palette.face} roughness={0.85} />
      </mesh>
      {/* Woolly topknot */}
      <mesh position={[0, 0.13, 0.15]} scale={[1.1, 0.8, 1]}>
        <sphereGeometry args={[0.085, 10, 8]} />
        <meshStandardMaterial color={palette.wool} roughness={1} />
      </mesh>
      {/* Ears, sticking out sideways */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.12, 0.07, 0.15]}
          rotation={[0, 0, side * -0.35]}
          scale={[1.8, 0.45, 0.9]}
        >
          <sphereGeometry args={[0.045, 8, 6]} />
          <meshStandardMaterial color={palette.face} roughness={0.85} />
        </mesh>
      ))}
      {/* Amber eyes and a dark nose */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.075, 0.08, 0.27]}>
          <sphereGeometry args={[0.018, 6, 6]} />
          <meshStandardMaterial color={palette.eye} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0, 0.01, 0.36]} scale={[1.3, 0.8, 0.8]}>
        <sphereGeometry args={[0.025, 6, 6]} />
        <meshStandardMaterial color={palette.hoof} roughness={0.5} />
      </mesh>
    </>
  );
}

/**
 * A sheep: a round, woolly fleece on four short dark legs, a dark face
 * under a topknot of wool, in the fleece of its variant (white, grey,
 * brown or black; `SHEEP_PALETTES`). Shorn, it is a comically slim barrel
 * cropped to a stubble of the same wool, a pompom left on its rump, until
 * its fleece grows back. It trots with its speed (diagonal legs in step)
 * and, standing still, dips its head to crop the grass — looking up now
 * and then. Sits on the ground with its origin between its hooves, facing
 * +z (the server's mob position convention).
 */
export default function SheepModel({
  bodyMaterialRef,
  movementRef,
  variant_id,
  shorn = false,
}: MobModelProps): ReactElement {
  const palette: ISheepPalette = getSheepPalette(variant_id);
  const body: IQuadrupedBody = shorn ? SHEEP_SHORN_BODY : SHEEP_BODY;
  const legs = shorn ? SHORN_LEGS : LEGS;
  const legRefs = [
    useRef<Group | null>(null),
    useRef<Group | null>(null),
    useRef<Group | null>(null),
    useRef<Group | null>(null),
  ];
  const neckRef = useRef<Group | null>(null);
  const gaitPhaseRef = useRef<number>(0);
  // Desynchronize grazing across the flock
  const lookOffsetRef = useRef<number>(Math.random() * Math.PI * 2);

  useFrame((state, delta) => {
    const speed: number = horizontalSpeed(movementRef?.current?.velocity);
    gaitPhaseRef.current = advanceGaitPhase(gaitPhaseRef.current, speed, delta, STRIDE_LENGTH);
    const amplitude: number = gaitAmplitude(speed, FULL_STRIDE_SPEED);
    legs.forEach((leg, index) => {
      const legGroup = legRefs[index]?.current;
      if (legGroup) {
        legGroup.rotation.x =
          Math.sin(gaitPhaseRef.current + leg.phaseOffset) * body.legSwing * amplitude;
      }
    });
    const neck = neckRef.current;
    if (neck) {
      // Grazing while it stands still (only in the game: the wiki preview
      // has no movement and stands tall), lifting its head every so often
      const lookingUp: boolean =
        Math.sin(state.clock.elapsedTime * 0.4 + lookOffsetRef.current) > 0.7;
      const grazing: boolean = !!movementRef && amplitude === 0 && !lookingUp;
      const bob: number = Math.sin(gaitPhaseRef.current * 2) * 0.06 * amplitude;
      neck.rotation.x = easeToward(neck.rotation.x, grazing ? GRAZE_PITCH : bob, delta, 0.3);
    }
  });

  return (
    <group>
      {legs.map((leg, index) => (
        <SheepLeg key={index} x={leg.x} z={leg.z} legRef={legRefs[index]!} palette={palette} />
      ))}
      {/* The fleece (or what the shears left of it): one geometry, so its
          material is the one that flashes */}
      <mesh geometry={shorn ? getSheepShornCoatGeometry(palette) : getSheepFleeceGeometry(palette)}>
        <meshStandardMaterial ref={bodyMaterialRef} vertexColors roughness={1} />
      </mesh>
      <SheepHead neckRef={neckRef} palette={palette} shorn={shorn} />
    </group>
  );
}
