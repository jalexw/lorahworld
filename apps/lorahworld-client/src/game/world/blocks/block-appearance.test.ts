import { describe, expect, it } from "bun:test";
import { Box3, Color } from "three";
import { BLOCK_SHAPES, BLOCK_SIZE } from "@lorahworld/common/Blocks";
import {
  createBlockMaterial,
  doesBlockShapeCastShadow,
  getBlockShapeGeometry,
} from "./block-appearance";
import { BERRY_COLOR } from "./block-colors";

describe("block shape geometry", () => {
  it("keeps every standing shape inside its cell footprint and on the floor", () => {
    for (const shape of BLOCK_SHAPES) {
      if (shape === "cube") continue;
      const box = new Box3().setFromBufferAttribute(
        getBlockShapeGeometry(shape).getAttribute("position") as never,
      );
      expect(box.min.x).toBeGreaterThanOrEqual(-BLOCK_SIZE / 2);
      expect(box.max.x).toBeLessThanOrEqual(BLOCK_SIZE / 2);
      expect(box.min.z).toBeGreaterThanOrEqual(-BLOCK_SIZE / 2);
      expect(box.max.z).toBeLessThanOrEqual(BLOCK_SIZE / 2);
      // Standing on the floor: the stones are sunk a touch into the ground
      // by design, nothing else dips below it
      expect(box.min.y).toBeGreaterThanOrEqual(shape === "rock_pile" ? -0.05 : -1e-6);
      expect(box.max.y).toBeLessThanOrEqual(BLOCK_SIZE);
    }
  });

  it("paints the berry bush with berries and the plain bush without", () => {
    const berryRed = new Color(BERRY_COLOR);
    const countBerryVertices = (shape: "bush" | "berry_bush"): number => {
      const colors = getBlockShapeGeometry(shape).getAttribute("color");
      expect(colors).toBeDefined();
      let berries = 0;
      for (let i = 0; i < colors.count; i++) {
        if (
          Math.abs(colors.getX(i) - berryRed.r) < 1e-6 &&
          Math.abs(colors.getY(i) - berryRed.g) < 1e-6 &&
          Math.abs(colors.getZ(i) - berryRed.b) < 1e-6
        ) {
          berries++;
        }
      }
      return berries;
    };
    expect(countBerryVertices("bush")).toBe(0);
    expect(countBerryVertices("berry_bush")).toBeGreaterThan(0);
    // The berries sit on the foliage, above the ground
    const berryBush = getBlockShapeGeometry("berry_bush");
    const positions = berryBush.getAttribute("position");
    const colors = berryBush.getAttribute("color");
    for (let i = 0; i < colors.count; i++) {
      if (Math.abs(colors.getX(i) - berryRed.r) < 1e-6) {
        expect(positions.getY(i)).toBeGreaterThan(0.1);
      }
    }
  });

  it("draws bushes with their vertex colours and shadows", () => {
    for (const block_type of ["BUSH", "BERRY_BUSH"] as const) {
      const material = createBlockMaterial(block_type);
      expect(material.vertexColors).toBe(true);
      material.dispose();
    }
    expect(doesBlockShapeCastShadow("bush")).toBe(true);
    expect(doesBlockShapeCastShadow("berry_bush")).toBe(true);
    expect(doesBlockShapeCastShadow("cross")).toBe(false);
  });
});
