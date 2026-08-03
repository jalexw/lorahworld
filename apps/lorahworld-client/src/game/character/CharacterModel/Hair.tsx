"use client";

import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { ReactElement } from "react";
import BodyParts from "./CharacterBodyPartEnum";
import { extend } from "@react-three/fiber";

import {
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export interface HairProps {
  hairStyle: PlayerAppearanceDefinition["hairStyle"];
  hairColor: string;
}

extend({
  SphereGeometry,
  MeshStandardMaterial,
  CylinderGeometry,
  ConeGeometry,
  Mesh,
});

/** Radius of the bowl-cut shell every hair style is built on top of. */
const HAIR_CAP_RADIUS: number = 0.75;
/** Height of the hair cap's center above the head center. */
const HAIR_CAP_Y: number = 0.3;

const UP = new Vector3(0, 1, 0);

function degrees(value: number): number {
  return (value * Math.PI) / 180;
}

/**
 * Unit direction for a point on the hair cap.
 *
 * `theta` is the polar angle down from straight up; `phi` is the azimuth
 * measured from the character's forward axis (+z, i.e. the face) toward +x.
 */
function capDirection(theta: number, phi: number): Vector3 {
  const sinTheta: number = Math.sin(theta);
  return new Vector3(
    sinTheta * Math.sin(phi),
    Math.cos(theta),
    sinTheta * Math.cos(phi),
  );
}

/** How far `phi` sits from the face, wrapped into [0, PI]. */
function angleFromFace(phi: number): number {
  return Math.abs(Math.atan2(Math.sin(phi), Math.cos(phi)));
}

function createHairCapGeometry(radius: number = HAIR_CAP_RADIUS): BufferGeometry {
  return new SphereGeometry(
    radius,
    16,
    8,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2,
  ).translate(0, HAIR_CAP_Y, 0);
}

/** The bowl-cut shell shared by every non-bald style. */
function HairCap({ hairColor }: { hairColor: string }): ReactElement {
  return (
    <mesh position={[0, HAIR_CAP_Y, 0]}>
      <sphereGeometry
        args={[HAIR_CAP_RADIUS, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]}
      />
      <meshStandardMaterial color={hairColor} />
    </mesh>
  );
}

interface HairRing {
  /** Polar angle down from the top of the head, in radians. */
  theta: number;
  /** How many evenly spaced clumps to place around the ring. */
  count: number;
  /** Azimuth of the first clump, so neighbouring rings can interleave. */
  phiOffset: number;
  /**
   * Half-width of the bare arc kept in front of the face, in radians. Clumps
   * inside it are dropped so the hairline stops above the eyes.
   */
  frontalGap: number;
}

/**
 * Walk a ring, skipping the clumps that would fall over the face.
 */
function forEachRingDirection(
  ring: HairRing,
  visit: (direction: Vector3, index: number) => void,
): void {
  const step: number = (Math.PI * 2) / ring.count;

  for (let index = 0; index < ring.count; index++) {
    const phi: number = ring.phiOffset + step * index;

    if (angleFromFace(phi) < ring.frontalGap) {
      continue;
    }

    visit(capDirection(ring.theta, phi), index);
  }
}

/**
 * Merged geometries are built once and shared by every character wearing the
 * style, so the meshes below opt out of react-three-fiber's unmount disposal.
 */
function memoizeGeometry(build: () => BufferGeometry): () => BufferGeometry {
  let cached: BufferGeometry | null = null;

  return function getGeometry(): BufferGeometry {
    cached ??= build();
    return cached;
  };
}

/** Curls sit level with the cap so they bulge out of it instead of hiding inside. */
const CURL_SHELL_RADIUS: number = 0.74;

const CURL_RINGS: readonly (HairRing & { curlRadius: number })[] = [
  { theta: degrees(0), count: 1, phiOffset: 0, frontalGap: 0, curlRadius: 0.26 },
  { theta: degrees(32), count: 6, phiOffset: 0, frontalGap: 0, curlRadius: 0.24 },
  {
    theta: degrees(58),
    count: 10,
    phiOffset: degrees(18),
    frontalGap: 0,
    curlRadius: 0.23,
  },
  { theta: degrees(80), count: 12, phiOffset: 0, frontalGap: 0, curlRadius: 0.21 },
  {
    theta: degrees(99),
    count: 12,
    phiOffset: 0,
    frontalGap: degrees(52),
    curlRadius: 0.19,
  },
  {
    theta: degrees(116),
    count: 10,
    phiOffset: 0,
    frontalGap: degrees(75),
    curlRadius: 0.17,
  },
];

const getCurlyHairGeometry = memoizeGeometry(
  function buildCurlyHairGeometry(): BufferGeometry {
    const parts: BufferGeometry[] = [createHairCapGeometry()];

    for (const ring of CURL_RINGS) {
      forEachRingDirection(ring, (direction, index) => {
        // Alternate the clump size a little so the cluster doesn't read as a
        // regular grid of identical bumps.
        const radius: number = ring.curlRadius * (index % 2 === 0 ? 1 : 0.88);
        const center: Vector3 = direction.multiplyScalar(CURL_SHELL_RADIUS);

        parts.push(
          new SphereGeometry(radius, 8, 6).translate(
            center.x,
            center.y + HAIR_CAP_Y,
            center.z,
          ),
        );
      });
    }

    const merged: BufferGeometry | null = mergeGeometries(parts, false);

    if (!merged) {
      throw new Error("Failed to merge curly hair geometry!");
    }

    return merged;
  },
);

/** Spikes are rooted just inside the cap so only the tapered tips show. */
const SPIKE_ROOT_RADIUS: number = 0.6;
/** Spikes lean toward straight up rather than following the cap normal exactly. */
const SPIKE_UPWARD_LEAN: number = 0.55;

const SPIKE_RINGS: readonly (HairRing & {
  length: number;
  baseRadius: number;
})[] = [
  {
    theta: degrees(0),
    count: 1,
    phiOffset: 0,
    frontalGap: 0,
    length: 0.5,
    baseRadius: 0.13,
  },
  {
    theta: degrees(40),
    count: 6,
    phiOffset: degrees(30),
    frontalGap: 0,
    length: 0.55,
    baseRadius: 0.14,
  },
  {
    theta: degrees(72),
    count: 8,
    phiOffset: 0,
    frontalGap: 0,
    length: 0.45,
    baseRadius: 0.12,
  },
];

const getSpikyHairGeometry = memoizeGeometry(
  function buildSpikyHairGeometry(): BufferGeometry {
    const parts: BufferGeometry[] = [createHairCapGeometry()];

    for (const ring of SPIKE_RINGS) {
      forEachRingDirection(ring, (normal, index) => {
        // Alternate the spike length so the ring reads as messy hair rather
        // than as an evenly pointed crown.
        const length: number = ring.length * (index % 2 === 0 ? 1 : 0.72);

        const direction: Vector3 = normal
          .clone()
          .addScaledVector(UP, SPIKE_UPWARD_LEAN)
          .normalize();

        const center: Vector3 = normal
          .multiplyScalar(SPIKE_ROOT_RADIUS)
          .addScaledVector(direction, length / 2);

        const spike: BufferGeometry = new ConeGeometry(
          ring.baseRadius,
          length,
          7,
        );

        // Cones point along +y, so rotate each one onto its outward direction.
        spike.applyQuaternion(
          new Quaternion().setFromUnitVectors(UP, direction),
        );

        parts.push(
          spike.translate(center.x, center.y + HAIR_CAP_Y, center.z),
        );
      });
    }

    const merged: BufferGeometry | null = mergeGeometries(parts, false);

    if (!merged) {
      throw new Error("Failed to merge spiky hair geometry!");
    }

    return merged;
  },
);

function Dreadlocks({ hairColor }: HairProps): ReactElement {
  return (
    <>
      <HairCap hairColor={hairColor} />
      <mesh position={[-0.6, -0.2, 0]}>
        <cylinderGeometry args={[0.15, 0.2, 1, 8]} />
        <meshStandardMaterial color={hairColor} />
      </mesh>
      <mesh position={[0.6, -0.2, 0]}>
        <cylinderGeometry args={[0.15, 0.2, 1, 8]} />
        <meshStandardMaterial color={hairColor} />
      </mesh>
      <mesh position={[0, -0.2, -0.6]}>
        <cylinderGeometry args={[0.15, 0.2, 1, 8]} />
        <meshStandardMaterial color={hairColor} />
      </mesh>
      <mesh position={[-0.4, -0.2, -0.4]}>
        <cylinderGeometry args={[0.15, 0.2, 1, 8]} />
        <meshStandardMaterial color={hairColor} />
      </mesh>
      <mesh position={[0.4, -0.2, -0.4]}>
        <cylinderGeometry args={[0.15, 0.2, 1, 8]} />
        <meshStandardMaterial color={hairColor} />
      </mesh>
    </>
  );
}

function ShortHair({ hairColor }: HairProps): ReactElement {
  return <HairCap hairColor={hairColor} />;
}

function LongHair({ hairColor }: HairProps): ReactElement {
  const widthSegments: number = 16;
  const heightSegments: number = 8;
  const hairLength: number = 0.8;
  const openEndedCylinder: boolean = true;

  const hairAngle: number = Math.PI * 1.4;
  const hairStartAngle: number = Math.PI / 2 - 0.2 * Math.PI;

  return (
    <>
      <HairCap hairColor={hairColor} />
      <mesh position={[0, HAIR_CAP_Y - hairLength / 2, 0]}>
        <cylinderGeometry
          args={[
            HAIR_CAP_RADIUS,
            HAIR_CAP_RADIUS,
            hairLength,
            widthSegments,
            heightSegments,
            openEndedCylinder,
            hairStartAngle,
            hairAngle,
          ]}
        />
        <meshStandardMaterial color={hairColor} side={DoubleSide} />
      </mesh>
    </>
  );
}

function SpikyHair({ hairColor }: HairProps): ReactElement {
  return (
    <mesh geometry={getSpikyHairGeometry()} dispose={null}>
      <meshStandardMaterial color={hairColor} />
    </mesh>
  );
}

function CurlyHair({ hairColor }: HairProps): ReactElement {
  return (
    <mesh geometry={getCurlyHairGeometry()} dispose={null}>
      <meshStandardMaterial color={hairColor} />
    </mesh>
  );
}

// Hair is rendered inside the head group, which already applies the head's
// position and scale — so hair meshes are positioned relative to the head
// center and follow head/torso animation automatically.
function Hair(props: HairProps): ReactElement {
  const { hairStyle } = props;

  return (
    <group name={BodyParts.hair}>
      {hairStyle === "short" && <ShortHair {...props} />}

      {hairStyle === "dreads" && <Dreadlocks {...props} />}

      {hairStyle === "long" && <LongHair {...props} />}

      {hairStyle === "spiky" && <SpikyHair {...props} />}

      {hairStyle === "curly" && <CurlyHair {...props} />}
    </group>
  );
}

export default Hair;
