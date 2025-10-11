"use client";

import type {
  IPlayerModelShape,
  PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import type { ReactElement } from "react";
import BodyParts from "./CharacterBodyPartEnum";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";
import { extend } from "@react-three/fiber";

import {
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";

export interface HairProps {
  hairStyle: PlayerAppearanceDefinition["hairStyle"];
  headScale: number;
  hairColor: string;
}

extend({
  SphereGeometry,
  MeshStandardMaterial,
  CylinderGeometry,
  ConeGeometry,
  Mesh,
});

function Dreadlocks({ hairColor }: HairProps): ReactElement {
  return (
    <>
      <mesh position={[0, 0.3, 0]}>
        <sphereGeometry args={[0.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={hairColor} />
      </mesh>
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
  return (
    <mesh position={[0, 0.3, 0]}>
      <sphereGeometry args={[0.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color={hairColor} />
    </mesh>
  );
}

function LongHair({ hairColor }: HairProps): ReactElement {
  const hairRadius: number = 0.75;
  const widthSegments: number = 16;
  const heightSegments: number = 8;
  const hairLength: number = 0.8;
  const openEndedCylinder: boolean = true;

  const hairAngle: number = Math.PI * 1.4;
  const hairStartAngle: number = Math.PI / 2 - 0.2 * Math.PI;

  return (
    <>
      <mesh position={[0, 0.3, 0]}>
        <sphereGeometry
          args={[
            hairRadius,
            widthSegments,
            heightSegments,
            0,
            Math.PI * 2,
            0,
            Math.PI / 2,
          ]}
        />
        <meshStandardMaterial color={hairColor} />
      </mesh>
      <mesh position={[0, 0.3 - hairLength / 2, 0]}>
        <cylinderGeometry
          args={[
            hairRadius,
            hairRadius,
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
    <>
      <mesh position={[0, 0.3, 0]}>
        <sphereGeometry args={[0.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={hairColor} />
      </mesh>
      <mesh position={[0, 0.8, 0]}>
        <coneGeometry args={[0.1, 0.4, 6]} />
        <meshStandardMaterial color={hairColor} />
      </mesh>
      <mesh position={[-0.3, 0.7, 0.3]}>
        <coneGeometry args={[0.08, 0.3, 6]} />
        <meshStandardMaterial color={hairColor} />
      </mesh>
      <mesh position={[0.3, 0.7, 0.3]}>
        <coneGeometry args={[0.08, 0.3, 6]} />
        <meshStandardMaterial color={hairColor} />
      </mesh>
    </>
  );
}

function CurlyHair({ hairColor }: HairProps): ReactElement {
  return (
    <>
      <mesh position={[0, 0.3, 0]}>
        <sphereGeometry args={[0.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={hairColor} />
      </mesh>
      <mesh position={[-0.4, 0.5, 0.4]}>
        <sphereGeometry args={[0.15, 8, 8]} />
        <meshStandardMaterial color={hairColor} />
      </mesh>
      <mesh position={[0.4, 0.5, 0.4]}>
        <sphereGeometry args={[0.15, 8, 8]} />
        <meshStandardMaterial color={hairColor} />
      </mesh>
      <mesh position={[0, 0.6, 0.5]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial color={hairColor} />
      </mesh>
    </>
  );
}

function Hair(props: HairProps): ReactElement {
  const { hairStyle, headScale } = props;

  const jointPositions: IPlayerModelShape = useCharacterModelJoints();

  const headPosition = jointPositions.head;

  return (
    <group
      position={[headPosition.x, headPosition.y, headPosition.z]}
      scale={[headScale, headScale, headScale]}
      name={BodyParts.hair}
    >
      {hairStyle === "short" && <ShortHair {...props} />}

      {hairStyle === "dreads" && <Dreadlocks {...props} />}

      {hairStyle === "long" && <LongHair {...props} />}

      {hairStyle === "spiky" && <SpikyHair {...props} />}

      {hairStyle === "curly" && <CurlyHair {...props} />}
    </group>
  );
}

export default Hair;
