import { describe, expect, it } from "bun:test";
import { Box3, Color, type MeshStandardMaterial } from "three";
import { BLOCK_SHAPES, BLOCK_SIZE, LEAF_BLOCK_TYPES } from "@lorahworld/common/Blocks";
import {
  createBlockMaterial,
  disposeBlockMaterial,
  doesBlockShapeCastShadow,
  getBlockShapeGeometry,
} from "./block-appearance";
import { BERRY_COLOR, LEAVES_OPACITY } from "./block-colors";
import {
  CROP_SOIL_GROUP,
  CROP_STALK_GROUP,
  beeHiveHoneyGlow,
} from "./farm-block-appearance";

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

  it("draws logs with one material per face group, sides shared, ends distinct", () => {
    for (const block_type of ["WOOD_LOG", "PINE_LOG", "ACACIA_LOG", "JUNGLE_LOG", "CHERRY_LOG", "DEAD_LOG", "MAPLE_LOG", "ASPEN_LOG", "CACTUS"] as const) {
      const material = createBlockMaterial(block_type);
      expect(Array.isArray(material)).toBe(true);
      const faces = material as MeshStandardMaterial[];
      // BoxGeometry groups: +x, -x, +y, -y, +z, -z
      expect(faces).toHaveLength(6);
      expect(faces[1]).toBe(faces[0]!);
      expect(faces[4]).toBe(faces[0]!);
      expect(faces[5]).toBe(faces[0]!);
      expect(faces[2]).not.toBe(faces[0]!);
      expect(faces[3]).not.toBe(faces[0]!);
      expect(faces[2]!.map).not.toBe(faces[0]!.map);
      const disposed: MeshStandardMaterial[] = [];
      for (const face of new Set(faces)) {
        face.addEventListener("dispose", () => disposed.push(face));
      }
      disposeBlockMaterial(material);
      expect(disposed).toHaveLength(3);
    }
    const dirt = createBlockMaterial("DIRT");
    expect(Array.isArray(dirt)).toBe(false);
    disposeBlockMaterial(dirt);
  });

  it("draws every tree's canopy translucent", () => {
    for (const block_type of LEAF_BLOCK_TYPES) {
      const material = createBlockMaterial(block_type) as MeshStandardMaterial;
      expect(Array.isArray(material)).toBe(false);
      expect(material.transparent).toBe(true);
      expect(material.opacity).toBe(LEAVES_OPACITY);
      material.dispose();
    }
  });

  it("draws bushes with their vertex colours and shadows", () => {
    for (const block_type of ["BUSH", "BERRY_BUSH"] as const) {
      const material = createBlockMaterial(block_type) as MeshStandardMaterial;
      expect(material.vertexColors).toBe(true);
      material.dispose();
    }
    expect(doesBlockShapeCastShadow("bush")).toBe(true);
    expect(doesBlockShapeCastShadow("berry_bush")).toBe(true);
    expect(doesBlockShapeCastShadow("cross")).toBe(false);
  });

  it("draws the crop as its soil and its stalks, the stalks from the stage's sprite", () => {
    expect(getBlockShapeGeometry("crop").groups.map((group) => group.materialIndex)).toEqual([
      CROP_SOIL_GROUP,
      CROP_STALK_GROUP,
    ]);
    const sprouts = createBlockMaterial("WHEAT", 0) as MeshStandardMaterial[];
    const ripe = createBlockMaterial("WHEAT", 4) as MeshStandardMaterial[];
    expect(sprouts).toHaveLength(2);
    expect(sprouts[CROP_STALK_GROUP]!.alphaTest).toBeGreaterThan(0);
    expect(sprouts[CROP_STALK_GROUP]!.map).not.toBe(ripe[CROP_STALK_GROUP]!.map);
    expect(sprouts[CROP_SOIL_GROUP]!.map).toBe(ripe[CROP_SOIL_GROUP]!.map);
    disposeBlockMaterial(sprouts);
    disposeBlockMaterial(ripe);
    expect(doesBlockShapeCastShadow("crop")).toBe(false);
    expect(doesBlockShapeCastShadow("tilled_soil")).toBe(false);
  });

  it("draws a hive's entrance on one face, and makes a full hive's honey glow", () => {
    const empty = createBlockMaterial("BEE_HIVE", 0) as MeshStandardMaterial[];
    const full = createBlockMaterial("BEE_HIVE", 4) as MeshStandardMaterial[];
    expect(empty).toHaveLength(6);
    // The entrance (+z) differs from the other sides, which share one material
    expect(empty[4]).not.toBe(empty[0]);
    expect(empty[1]).toBe(empty[0]);
    expect(empty[5]).toBe(empty[0]);
    expect(empty[0]!.emissiveMap).toBeNull();
    expect(full[4]!.emissiveMap).not.toBeNull();
    expect(full[4]!.emissiveIntensity).toBe(beeHiveHoneyGlow(4, 4));
    expect(beeHiveHoneyGlow(4, 4)).toBeGreaterThan(beeHiveHoneyGlow(3, 4));
    expect(beeHiveHoneyGlow(0, 4)).toBe(0);
    disposeBlockMaterial(empty);
    disposeBlockMaterial(full);
  });

  it("draws the castle's carpet flat and textured, its banner and throne in their own colours, the throne's back to the north", () => {
    const carpet = createBlockMaterial("ROYAL_CARPET") as MeshStandardMaterial;
    expect(carpet.map).not.toBeNull();
    carpet.dispose();
    const carpetBox = new Box3().setFromBufferAttribute(getBlockShapeGeometry("carpet").getAttribute("position") as never);
    expect(carpetBox.max.y).toBeLessThan(0.1);
    for (const block_type of ["DEMON_BANNER", "DEMON_THRONE"] as const) {
      const material = createBlockMaterial(block_type) as MeshStandardMaterial;
      expect(material.vertexColors).toBe(true);
      material.dispose();
    }
    expect(doesBlockShapeCastShadow("carpet")).toBe(false);
    expect(doesBlockShapeCastShadow("banner")).toBe(true);
    expect(doesBlockShapeCastShadow("throne")).toBe(true);
    // The throne's high back stands behind its seat (to the north, -z), so it faces south
    const throne = getBlockShapeGeometry("throne").getAttribute("position");
    let backZ = 0;
    let backCount = 0;
    let seatZ = 0;
    let seatCount = 0;
    for (let i = 0; i < throne.count; i++) {
      if (throne.getY(i) > 0.7) {
        backZ += throne.getZ(i);
        backCount++;
      } else if (throne.getY(i) > 0.3 && throne.getY(i) < 0.45) {
        seatZ += throne.getZ(i);
        seatCount++;
      }
    }
    expect(backZ / backCount).toBeLessThan(seatZ / seatCount);
  });
});
