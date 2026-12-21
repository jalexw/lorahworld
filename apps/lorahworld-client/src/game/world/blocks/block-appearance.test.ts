import { describe, expect, it } from "bun:test";
import { Box3, Color, Matrix4, Quaternion, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import {
  BLOCK_FACINGS,
  BLOCK_SHAPES,
  BLOCK_SIZE,
  LEAF_BLOCK_TYPES,
  blockFacingStep,
} from "@lorahworld/common/Blocks";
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
import { getBlockFaceTexture } from "../textures/texture-factory";
import { BATTLEMENT_BASE_HEIGHT, STAIR_TREAD_HEIGHT } from "./masonry-block-appearance";
import { CHEST_HEIGHT, CHEST_LATCH_COLOR, CHEST_SIZE } from "./chest-block-appearance";
import { computeBlockInstancePlacement } from "./block-instance-placement";

/** The highest point of a geometry over the column of the cell around (x, z). */
function topOver(geometry: BufferGeometry, x: number, z: number, radius = 0.05): number {
  const position = geometry.getAttribute("position");
  let top = -Infinity;
  for (let i = 0; i < position.count; i += 3) {
    // Any triangle whose footprint covers the point: test its bounding box
    const xs = [0, 1, 2].map((k) => position.getX(i + k));
    const zs = [0, 1, 2].map((k) => position.getZ(i + k));
    if (
      Math.min(...xs) <= x + radius &&
      Math.max(...xs) >= x - radius &&
      Math.min(...zs) <= z + radius &&
      Math.max(...zs) >= z - radius
    ) {
      for (let k = 0; k < 3; k++) {
        top = Math.max(top, position.getY(i + k));
      }
    }
  }
  return top;
}

/** The vertices of a vertex-coloured geometry painted in one colour. */
function verticesColoured(geometry: BufferGeometry, color: string): Vector3[] {
  const { r, g, b } = new Color(color);
  const position = geometry.getAttribute("position");
  const colors = geometry.getAttribute("color");
  const found: Vector3[] = [];
  for (let i = 0; i < position.count; i++) {
    if (
      Math.abs(colors.getX(i) - r) < 1e-6 &&
      Math.abs(colors.getY(i) - g) < 1e-6 &&
      Math.abs(colors.getZ(i) - b) < 1e-6
    ) {
      found.push(new Vector3(position.getX(i), position.getY(i), position.getZ(i)));
    }
  }
  return found;
}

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

  it("draws a woodpile's cut ends on its front and back, and turns them by its facing", () => {
    const faces = createBlockMaterial("WOODPILE") as MeshStandardMaterial[];
    expect(faces).toHaveLength(6);
    // +x and -x show bark, +z (the front) and -z the ends
    expect(faces[0]!.map).toBe(getBlockFaceTexture("WOODPILE", "side"));
    expect(faces[1]).toBe(faces[0]!);
    expect(faces[4]!.map).toBe(getBlockFaceTexture("WOODPILE", "end"));
    expect(faces[5]).toBe(faces[4]!);
    expect(faces[4]!.map).not.toBe(faces[0]!.map);
    for (const facing of BLOCK_FACINGS) {
      const { position, yaw } = computeBlockInstancePlacement("WOODPILE", [2, 0, 3], undefined, facing);
      expect(position).toEqual(computeBlockInstancePlacement("STONE", [2, 0, 3]).position);
      const front = new Vector3(0, 0, 1).applyQuaternion(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw));
      const [x, z] = blockFacingStep(facing);
      expect(front.x).toBeCloseTo(x);
      expect(front.z).toBeCloseTo(z);
    }
    disposeBlockMaterial(faces);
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

  it("builds the stair as a low tread at the front (+z) and a full-height step behind it", () => {
    const stairs = getBlockShapeGeometry("stairs");
    expect(topOver(stairs, 0, 0.3)).toBeCloseTo(STAIR_TREAD_HEIGHT, 6);
    expect(topOver(stairs, 0.3, 0.3)).toBeCloseTo(STAIR_TREAD_HEIGHT, 6);
    expect(topOver(stairs, 0, -0.3)).toBeCloseTo(BLOCK_SIZE, 6);
    expect(topOver(stairs, -0.3, -0.3)).toBeCloseTo(BLOCK_SIZE, 6);
    // It spans the whole cell, floor to top
    const box = new Box3().setFromBufferAttribute(stairs.getAttribute("position") as never);
    expect(box.min.toArray()).toEqual([-0.5, 0, -0.5]);
    expect(box.max.toArray()).toEqual([0.5, 1, 0.5]);
  });

  it("crowns the battlement's base course with a merlon at each corner", () => {
    const battlement = getBlockShapeGeometry("battlement");
    for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]] as const) {
      expect(topOver(battlement, x, z)).toBeCloseTo(BLOCK_SIZE, 6);
    }
    // The crenels: the middle of every edge, and the centre, stop at the base course
    for (const [x, z] of [[0, 0], [0, 0.45], [0, -0.45], [0.45, 0], [-0.45, 0]] as const) {
      expect(topOver(battlement, x, z)).toBeCloseTo(BATTLEMENT_BASE_HEIGHT, 6);
    }
  });

  it("cuts the stairs and the battlement from the stone bricks' texture, in cell space", () => {
    for (const block_type of ["STONE_STAIRS", "STONE_BATTLEMENT"] as const) {
      const material = createBlockMaterial(block_type) as MeshStandardMaterial;
      expect(Array.isArray(material)).toBe(false);
      expect(material.map).toBe(getBlockFaceTexture("STONE_BRICKS"));
      material.dispose();
    }
    // Half-height faces take half the texture, so the courses are not squashed
    const uv = getBlockShapeGeometry("stairs").getAttribute("uv");
    const position = getBlockShapeGeometry("stairs").getAttribute("position");
    const normal = getBlockShapeGeometry("stairs").getAttribute("normal");
    for (let i = 0; i < uv.count; i++) {
      if (normal.getY(i) === 0) {
        expect(uv.getY(i)).toBeCloseTo(position.getY(i), 6);
      }
    }
    expect(doesBlockShapeCastShadow("stairs")).toBe(true);
    expect(doesBlockShapeCastShadow("battlement")).toBe(true);
  });

  it("builds the chest a little smaller than its cell, its latch on the front (+z)", () => {
    const chest = getBlockShapeGeometry("chest");
    const box = new Box3().setFromBufferAttribute(chest.getAttribute("position") as never);
    expect(box.max.y).toBeGreaterThanOrEqual(CHEST_HEIGHT);
    expect(box.max.y).toBeLessThan(0.95);
    expect(box.max.x - box.min.x).toBeGreaterThanOrEqual(CHEST_SIZE);
    expect(box.max.x - box.min.x).toBeLessThan(0.95);
    const latch = verticesColoured(chest, CHEST_LATCH_COLOR);
    expect(latch.length).toBeGreaterThan(0);
    for (const vertex of latch) {
      expect(vertex.z).toBeGreaterThanOrEqual(CHEST_SIZE / 2 - 1e-6);
      expect(Math.abs(vertex.x)).toBeLessThan(0.1);
    }
    const material = createBlockMaterial("CHEST") as MeshStandardMaterial;
    expect(material.vertexColors).toBe(true);
    material.dispose();
    expect(doesBlockShapeCastShadow("chest")).toBe(true);
  });

  it("turns the chest's latch to whichever side it faces once placed", () => {
    const latch = verticesColoured(getBlockShapeGeometry("chest"), CHEST_LATCH_COLOR);
    for (const facing of BLOCK_FACINGS) {
      const placement = computeBlockInstancePlacement("CHEST", [10, 0, 20], undefined, facing);
      const matrix = new Matrix4().compose(
        new Vector3(...placement.position),
        new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), placement.yaw),
        new Vector3(placement.scale, placement.scale, placement.scale),
      );
      const [dx, dz] = blockFacingStep(facing);
      for (const vertex of latch) {
        const world = vertex.clone().applyMatrix4(matrix);
        // Out past the chest's side on the facing's side of the cell centre
        expect((world.x - 10.5) * dx + (world.z - 20.5) * dz).toBeGreaterThan(0.4);
        // ...and still inside the cell
        expect(world.x).toBeGreaterThan(10);
        expect(world.x).toBeLessThan(11);
        expect(world.z).toBeGreaterThan(20);
        expect(world.z).toBeLessThan(21);
      }
    }
  });
});
