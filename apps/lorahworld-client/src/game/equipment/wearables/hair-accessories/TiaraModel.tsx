"use client";

import { useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Group, Mesh, MeshStandardMaterial, type BufferGeometry } from "three";
import type { WearableModelProps } from "../../WearableModelProps";
import { getBandPieceGeometry } from "./band-pieces";
import { tiaraOrnamentSeat } from "./accessory-placements";
import { createTiaraGemGeometry, createTiaraOrnamentGeometry, TIARA } from "./tiara-geometry";

extend({ Group, Mesh, MeshStandardMaterial });

const SILVER_METALNESS: number = 0.8;
const SILVER_ROUGHNESS: number = 0.25;
const GEM_COLOR: string = "#f472b6";

let ORNAMENT: { readonly silver: BufferGeometry; readonly gems: BufferGeometry } | null = null;

/** A silver tiara over the hair, its ornament standing up at the front. */
export default function TiaraModel({ color, hairStyle }: WearableModelProps): ReactElement {
  ORNAMENT ??= { silver: createTiaraOrnamentGeometry(), gems: createTiaraGemGeometry() };
  const seat = useMemo(() => tiaraOrnamentSeat(hairStyle), [hairStyle]);
  return (
    <>
      <mesh geometry={getBandPieceGeometry(TIARA, hairStyle)} dispose={null}>
        <meshStandardMaterial color={color} metalness={SILVER_METALNESS} roughness={SILVER_ROUGHNESS} />
      </mesh>
      <group position={seat.position} quaternion={seat.quaternion}>
        <mesh geometry={ORNAMENT.silver} dispose={null}>
          <meshStandardMaterial color={color} metalness={SILVER_METALNESS} roughness={SILVER_ROUGHNESS} />
        </mesh>
        <mesh geometry={ORNAMENT.gems} dispose={null}>
          <meshStandardMaterial color={GEM_COLOR} roughness={0.12} metalness={0.15} />
        </mesh>
      </group>
    </>
  );
}
