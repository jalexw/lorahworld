// block-appearance.ts
//
// How each block type looks: the geometry of its shape (a unit cube, the
// crossed sprite planes of a plant, a pile of small stones) and the material
// of each of its variants. Geometries are shared module singletons — every
// instanced mesh, held-item model and placement ghost draws the same
// buffers — while materials are created per caller (they are cheap, and
// callers dispose what they create).

import {
  BoxGeometry,
  BufferGeometry,
  Color,
  DodecahedronGeometry,
  DoubleSide,
  MeshStandardMaterial,
  PlaneGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  BLOCK_SIZE,
  getBlockTypeDefinition,
  type BlockShape,
  type BlockType,
} from "@lorahworld/common/Blocks";
import {
  BLOCK_TYPE_COLORS,
  LEAVES_OPACITY,
  PORTAL_EMISSIVE_COLOR,
  PORTAL_EMISSIVE_INTENSITY,
  PORTAL_OPACITY,
} from "./block-colors";
import { FLOWER_VARIANTS } from "../textures/pixel-textures";
import {
  getBlockFaceTexture,
  getFlowerTexture,
  getTallGrassTexture,
} from "../textures/texture-factory";

/**
 * Two unit quads crossed at right angles, standing on the origin (y from 0
 * to 1) — the Minecraft plant shape. A unit-wide plane turned to any yaw
 * stays inside the unit cell, so the random per-instance yaw never pokes a
 * tuft into the neighbouring cell.
 */
function createCrossPlanesGeometry(): BufferGeometry {
  const planes: BufferGeometry[] = [Math.PI / 4, -Math.PI / 4].map((yaw) => {
    const plane = new PlaneGeometry(BLOCK_SIZE, BLOCK_SIZE);
    plane.translate(0, BLOCK_SIZE / 2, 0);
    plane.rotateY(yaw);
    return plane;
  });
  const merged = mergeGeometries(planes, false);
  if (!merged) {
    throw new Error("Failed to merge cross plane geometries");
  }
  planes.forEach((plane) => plane.dispose());
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Three rounded stones of different sizes, flattened a little and resting on
 * the origin plane, all inside the unit cell footprint (the largest stone is
 * 0.18 units in radius, offset well short of the cell edge).
 */
function createRockPileGeometry(): BufferGeometry {
  const stones: BufferGeometry[] = (
    [
      { radius: 0.18, at: [0.06, 0, -0.06] },
      { radius: 0.12, at: [-0.24, 0, 0.14] },
      { radius: 0.1, at: [0.2, 0, 0.2] },
    ] as const
  ).map(({ radius, at }) => {
    const stone = new DodecahedronGeometry(radius, 0);
    // Squash and sink slightly so each stone sits on the ground, not on a point
    stone.scale(1, 0.6, 1);
    stone.translate(at[0], radius * 0.6 * 0.8, at[2]);
    return stone;
  });
  const merged = mergeGeometries(stones, false);
  if (!merged) {
    throw new Error("Failed to merge rock pile geometries");
  }
  stones.forEach((stone) => stone.dispose());
  merged.computeBoundingSphere();
  return merged;
}

const geometries: Partial<Record<BlockShape, BufferGeometry>> = {};

/**
 * The shared geometry of a block shape. Cubes are centred on the origin;
 * the other shapes stand on it (their base at y = 0) — see
 * `block-instance-placement.ts` for the matching anchors.
 */
export function getBlockShapeGeometry(shape: BlockShape): BufferGeometry {
  let geometry = geometries[shape];
  if (!geometry) {
    switch (shape) {
      case "cube":
        geometry = new BoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
        break;
      case "cross":
        geometry = createCrossPlanesGeometry();
        break;
      case "rock_pile":
        geometry = createRockPileGeometry();
        break;
    }
    geometries[shape] = geometry;
  }
  return geometry;
}

/** Whether instances of a shape throw shadows (cut-out sprites would throw square ones). */
export function doesBlockShapeCastShadow(shape: BlockShape): boolean {
  return shape !== "cross";
}

/**
 * A fresh material for one variant of a block type. Textured cubes carry
 * their pixel-art face texture (white tint, so the texture shows as
 * authored); untextured ones (the portal) their flat colour; plants their
 * cut-out sprite; stones a flat-shaded rock grey.
 */
export function createBlockMaterial(
  block_type: BlockType,
  variant: number = 0,
): MeshStandardMaterial {
  const { shape } = getBlockTypeDefinition(block_type);
  if (shape === "cross") {
    const map =
      block_type === "FLOWER"
        ? getFlowerTexture(
            FLOWER_VARIANTS[variant] ?? FLOWER_VARIANTS[0]!,
          )
        : getTallGrassTexture();
    return new MeshStandardMaterial({
      map,
      // Cut the sky out of the sprite instead of blending it: alpha-tested
      // geometry needs no sorting and never shows a see-through halo.
      alphaTest: 0.5,
      transparent: false,
      side: DoubleSide,
      roughness: 1,
    });
  }
  if (shape === "rock_pile") {
    return new MeshStandardMaterial({
      color: new Color(BLOCK_TYPE_COLORS[block_type]),
      roughness: 0.9,
      flatShading: true,
    });
  }
  const isLeaves: boolean = block_type === "LEAVES";
  const isPortal: boolean = block_type === "PORTAL";
  const map = getBlockFaceTexture(block_type);
  const material = new MeshStandardMaterial({
    color: map ? new Color("#FFFFFF") : new Color(BLOCK_TYPE_COLORS[block_type]),
    map,
    roughness: isPortal ? 0.4 : 0.95,
    transparent: isLeaves || isPortal,
    opacity: isLeaves ? LEAVES_OPACITY : isPortal ? PORTAL_OPACITY : 1,
  });
  if (isPortal) {
    // Self-lit so gateways glow through the night (see block-colors.ts)
    material.emissive = new Color(PORTAL_EMISSIVE_COLOR);
    material.emissiveIntensity = PORTAL_EMISSIVE_INTENSITY;
  }
  return material;
}
