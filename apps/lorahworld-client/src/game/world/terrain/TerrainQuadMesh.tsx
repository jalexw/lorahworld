"use client";

import { extend } from "@react-three/fiber";
import { useMemo, type ReactElement } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  FrontSide,
  Mesh,
  MeshStandardMaterial,
  type Texture,
} from "three";

extend({ Mesh, MeshStandardMaterial, BufferGeometry, BufferAttribute });

export type TerrainQuadCorners = readonly [
  a: [number, number, number],
  b: [number, number, number],
  c: [number, number, number],
  d: [number, number, number],
];

/** Texture coordinates for the 4 corners, in the same order as the corners. */
export type TerrainQuadUvs = readonly [
  a: [number, number],
  b: [number, number],
  c: [number, number],
  d: [number, number],
];

export interface TerrainQuadMeshProps {
  /**
   * The 4 corners of a planar quad, ordered so that (a, b, c) and (c, b, d)
   * are counter-clockwise triangles when viewed from the side the surface
   * normal should point towards.
   */
  corners: TerrainQuadCorners;
  /**
   * Tint multiplied into the material: the surface colour when there is no
   * texture, or a brightness/tone adjustment over the texture (white leaves
   * the texture as authored).
   */
  color: string;
  /** Tiling texture, sampled at `uvs` (world-space UVs keep it seamless). */
  map?: Texture;
  /** Per-corner UVs; defaults to the unit square when omitted. */
  uvs?: TerrainQuadUvs;
  doubleSided?: boolean;
}

const UNIT_SQUARE_UVS: TerrainQuadUvs = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
];

function subtract(
  lhs: [number, number, number],
  rhs: [number, number, number],
): [number, number, number] {
  return [lhs[0] - rhs[0], lhs[1] - rhs[1], lhs[2] - rhs[2]];
}

function normalizedCross(
  lhs: [number, number, number],
  rhs: [number, number, number],
): [number, number, number] {
  const cross: [number, number, number] = [
    lhs[1] * rhs[2] - lhs[2] * rhs[1],
    lhs[2] * rhs[0] - lhs[0] * rhs[2],
    lhs[0] * rhs[1] - lhs[1] * rhs[0],
  ];
  const magnitude = Math.hypot(cross[0], cross[1], cross[2]);
  if (magnitude === 0) {
    return [0, 1, 0];
  }
  return [cross[0] / magnitude, cross[1] / magnitude, cross[2] / magnitude];
}

/** A single planar quad (terrain tile surface or cliff face) */
export default function TerrainQuadMesh({
  corners,
  color,
  map,
  uvs = UNIT_SQUARE_UVS,
  doubleSided = false,
}: TerrainQuadMeshProps): ReactElement {
  // Parents rebuild the corners array literal on every render, so key the
  // memo on the corner values: geometry buffers are only rebuilt when the
  // quad actually changes shape, not whenever any sibling terrain streams in.
  const cornersKey: string = corners.flat().join(",") + "|" + uvs.flat().join(",");
  const { positions, normals, texcoords } = useMemo(() => {
    const [a, b, c, d] = corners;
    const vertices: readonly [number, number, number][] = [a, b, c, c, b, d];
    const positions = new Float32Array(vertices.flat());
    // The quad is planar, so every vertex shares one face normal
    const normal = normalizedCross(subtract(b, a), subtract(c, a));
    const normals = new Float32Array(vertices.length * 3);
    for (let vertex = 0; vertex < vertices.length; vertex++) {
      normals.set(normal, vertex * 3);
    }
    const [ua, ub, uc, ud] = uvs;
    const texcoords = new Float32Array([ua, ub, uc, uc, ub, ud].flat());
    return { positions, normals, texcoords };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cornersKey]);

  return (
    <mesh receiveShadow>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-normal" args={[normals, 3]} />
        <bufferAttribute attach="attributes-uv" args={[texcoords, 2]} />
      </bufferGeometry>
      <meshStandardMaterial
        color={color}
        map={map ?? null}
        roughness={0.95}
        side={doubleSided ? DoubleSide : FrontSide}
      />
    </mesh>
  );
}
