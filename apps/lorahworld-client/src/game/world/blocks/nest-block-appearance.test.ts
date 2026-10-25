import { describe, expect, it } from "bun:test";
import { Box3, Color, type MeshStandardMaterial } from "three";
import { BLOCK_SIZE, blockCellMinCorner } from "@lorahworld/common/Blocks";
import { createBlockMaterial, getBlockShapeGeometry } from "./block-appearance";
import { computeBlockInstancePlacement } from "./block-instance-placement";
import { isGroundHuggingBlockShape } from "./block-ground-lift";
import {
  NEST_MOSS_COLOR,
  NEST_RIM_HEIGHT,
  NEST_TWIG_DARK_COLOR,
  NEST_TWIG_LIGHT_COLOR,
  nestBowlColorAt,
} from "./nest-block-appearance";

describe("the bird's nest", () => {
  it("is a low bowl well inside its cell, standing on the floor", () => {
    const box = new Box3().setFromBufferAttribute(
      getBlockShapeGeometry("nest").getAttribute("position") as never,
    );
    expect(box.min.y).toBeGreaterThanOrEqual(-1e-6);
    expect(box.max.y).toBeLessThan(BLOCK_SIZE / 2);
    expect(box.max.y).toBeGreaterThanOrEqual(NEST_RIM_HEIGHT);
    expect(Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z)).toBeLessThan(BLOCK_SIZE / 2);
  });

  it("is woven of light and dark twigs outside and lined with moss in its hollow", () => {
    expect(nestBowlColorAt(0.05, 0.11, 0.05)).toBe(NEST_MOSS_COLOR);
    const outside = new Set<string>();
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      outside.add(nestBowlColorAt(Math.cos(angle) * 0.33, 0.12, Math.sin(angle) * 0.33));
    }
    expect([...outside].sort()).toEqual([NEST_TWIG_DARK_COLOR, NEST_TWIG_LIGHT_COLOR].sort());
    // The geometry carries the moss
    const colors = getBlockShapeGeometry("nest").getAttribute("color");
    const moss = new Color(NEST_MOSS_COLOR);
    let mossy = 0;
    for (let i = 0; i < colors.count; i++) {
      if (Math.abs(colors.getX(i) - moss.r) < 1e-6 && Math.abs(colors.getY(i) - moss.g) < 1e-6) {
        mossy++;
      }
    }
    expect(mossy).toBeGreaterThan(0);
  });

  it("draws with the bushes' flat vertex colours, one material", () => {
    const material = createBlockMaterial("BIRD_NEST") as MeshStandardMaterial;
    expect(Array.isArray(material)).toBe(false);
    expect(material.vertexColors).toBe(true);
    expect(material.flatShading).toBe(true);
    expect(material.map).toBeNull();
    material.dispose();
  });

  it("sits on its cell floor, turned to a hashed yaw, and on smooth ground when set down there", () => {
    const placement = computeBlockInstancePlacement("BIRD_NEST", [3, 7, -2]);
    expect(placement.position[1]).toBe(blockCellMinCorner(7));
    expect(placement.variant).toBe(0);
    expect(computeBlockInstancePlacement("BIRD_NEST", [3, 7, -2])).toEqual(placement);
    expect(isGroundHuggingBlockShape("nest")).toBe(true);
  });
});
