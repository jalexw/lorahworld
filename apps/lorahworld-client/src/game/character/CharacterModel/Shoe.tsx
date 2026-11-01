"use client";

import { useEffect, useMemo, type ReactElement } from "react";
import BodyParts from "./CharacterBodyPartEnum";
import type { IPlayerModelShape } from "@lorahworld/common/player";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";
import { extend } from "@react-three/fiber";
import { Color, Mesh, MeshStandardMaterial } from "three";
import { createShoeGeometry } from "./body/shoe-geometry";
import { PLATE_METALNESS, PLATE_ROUGHNESS } from "@/game/equipment/torso-wear-styles";

extend({
  MeshStandardMaterial,
  Mesh,
});

export interface ShoeProps {
  skinColor: string;
  /** What the feet piece is painted, or null for a bare foot (skin, and smaller). */
  shoeColor: string | null;
  /** Iron-shod: polished metal. */
  metal?: boolean;
  name: typeof BodyParts.footLeft | typeof BodyParts.footRight;
}

/** How far forward of the ankle the shoe's middle sits. */
const SHOE_FORWARD: number = 0.07;
/** How far above the ankle the top of the shoe reaches, as a share of the ankle's height. */
const SHOE_HEIGHT_SHARE: number = 1.3;
/** The sole: a little wider and longer than the shoe, as tall as this share of it. */
const SOLE_GROWTH: number = 1.06;
const SOLE_HEIGHT_SHARE: number = 0.32;

/** A sole a shade darker than the shoe it is under. */
function soleColor(shoeColor: string): string {
  return `#${new Color(shoeColor).multiplyScalar(0.6).getHexString()}`;
}

/**
 * Shoe meshes (or a bare foot, when nothing is worn on the feet),
 * positioned relative to the knee joint (the origin of the `lowerLeg`
 * group this component is rendered inside) so the foot follows knee bends:
 * a round, chunky bean of a shoe (see `body/shoe-geometry.ts`) over a
 * darker sole; a bare foot is the same bean in skin, smaller and without
 * the sole.
 */
function Shoe({ skinColor, shoeColor: wornShoeColor, metal = false, name }: ShoeProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();
  const { shoeLength: wornShoeLength, shoeWidth: wornShoeWidth } =
    jointPositions.rig.legs;
  const bare: boolean = wornShoeColor === null;
  const shoeColor: string = wornShoeColor ?? skinColor;

  if (name !== BodyParts.footLeft && name !== BodyParts.footRight) {
    throw new TypeError(
      "Invalid 'name' property for <Shoe /> component of character model!",
    );
  }

  const isLeft: boolean = name === BodyParts.footLeft;
  const footPosition = isLeft
    ? jointPositions.footLeft
    : jointPositions.footRight;
  const anklePosition = isLeft
    ? jointPositions.ankleLeft
    : jointPositions.ankleRight;
  const kneePosition = isLeft
    ? jointPositions.kneeLeft
    : jointPositions.kneeRight;

  // The foot group pivots (the crouch clips tilt it) halfway between the
  // ground and the ankle, relative to the knee; the sole sits on the ground
  const ankleHeight: number = anklePosition.y - footPosition.y;
  const pivotY: number = (footPosition.y + anklePosition.y) / 2 - kneePosition.y;
  const soleY: number = -ankleHeight / 2;
  const footScale: number = bare ? 0.85 : 1;

  const geometries = useMemo(() => {
    const shape = {
      length: wornShoeLength * footScale,
      width: wornShoeWidth * footScale,
      height: ankleHeight * SHOE_HEIGHT_SHARE * footScale,
    };
    return {
      shoe: createShoeGeometry(shape),
      sole: createShoeGeometry({
        length: shape.length * SOLE_GROWTH,
        width: shape.width * SOLE_GROWTH,
        height: shape.height * SOLE_HEIGHT_SHARE,
      }),
    };
  }, [wornShoeLength, wornShoeWidth, ankleHeight, footScale]);
  useEffect(
    () => () => {
      geometries.shoe.dispose();
      geometries.sole.dispose();
    },
    [geometries],
  );

  return (
    <group name={name} position={[0, pivotY, SHOE_FORWARD]}>
      <mesh geometry={geometries.shoe} position={[0, soleY, 0]} dispose={null}>
        <meshStandardMaterial
          color={shoeColor}
          metalness={metal ? PLATE_METALNESS : 0}
          roughness={metal ? PLATE_ROUGHNESS : 0.7}
        />
      </mesh>
      {!bare && (
        <mesh geometry={geometries.sole} position={[0, soleY - 0.005, 0]} dispose={null}>
          <meshStandardMaterial color={soleColor(shoeColor)} roughness={0.9} />
        </mesh>
      )}
    </group>
  );
}

export default Shoe;
