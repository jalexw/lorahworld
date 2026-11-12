import { describe, expect, it } from "bun:test";
import { Box3, Color, type BufferAttribute, type BufferGeometry } from "three";
import { BLOCK_SHAPES, type BlockShape } from "@lorahworld/common/Blocks";
import { getBlockShapeGeometry } from "../block-appearance";
/** The banner's metalwork (castle-block-appearance.ts). */
const BANNER_IRON_COLOR = "#3A3A40";
const BANNER_GOLD_COLOR = "#C8A040";
import { TILLED_SOIL_HEIGHT } from "../farm-block-appearance";
import {
  BANNER_CLOTH_BOTTOM_Y,
  BANNER_CLOTH_MIN_Z,
  BANNER_CLOTH_TOP_Y,
  BLOCK_SWAY_ATTRIBUTE,
  swayBend,
} from "./block-sway-weights";
import { IVY_INNER_Z, IVY_OUTER_Z } from "../fortress/ivy-geometry";

function swayOf(geometry: BufferGeometry): BufferAttribute {
  return geometry.getAttribute(BLOCK_SWAY_ATTRIBUTE) as BufferAttribute;
}

function bottomOf(geometry: BufferGeometry): number {
  return new Box3().setFromBufferAttribute(geometry.getAttribute("position") as BufferAttribute).min.y;
}

const ROOTED_SHAPES: readonly BlockShape[] = ["cross", "crop", "bush", "berry_bush"];
const SWAYING_SHAPES: readonly BlockShape[] = [...ROOTED_SHAPES, "banner", "cube", "ivy"];

describe("block sway weights", () => {
  it("bakes a weight for every vertex of every shape, in [0, 1]", () => {
    for (const shape of BLOCK_SHAPES) {
      const geometry = getBlockShapeGeometry(shape);
      const sway = swayOf(geometry);
      expect(sway).toBeDefined();
      expect(sway.count).toBe(geometry.getAttribute("position").count);
      for (let i = 0; i < sway.count; i++) {
        expect(sway.getX(i)).toBeGreaterThanOrEqual(0);
        expect(sway.getX(i)).toBeLessThanOrEqual(1);
      }
    }
  });

  it("never moves a rooted plant's base, and swings its top the most", () => {
    for (const shape of ROOTED_SHAPES) {
      const geometry = getBlockShapeGeometry(shape);
      const position = geometry.getAttribute("position");
      const sway = swayOf(geometry);
      const bottom: number = bottomOf(geometry);
      let highestWeight = 0;
      for (let i = 0; i < position.count; i++) {
        if (position.getY(i) <= bottom + 1e-6) {
          expect(sway.getX(i)).toBe(0);
        }
        highestWeight = Math.max(highestWeight, sway.getX(i));
      }
      expect(highestWeight).toBeCloseTo(1, 5);
    }
  });

  it("rises with height up a plant", () => {
    const geometry = getBlockShapeGeometry("cross");
    const position = geometry.getAttribute("position");
    const sway = swayOf(geometry);
    for (let i = 0; i < position.count; i++) {
      for (let j = 0; j < position.count; j++) {
        if (position.getY(i) < position.getY(j)) {
          expect(sway.getX(i)).toBeLessThanOrEqual(sway.getX(j));
        }
      }
    }
    expect(swayBend(0)).toBe(0);
    expect(swayBend(0.5)).toBeLessThan(0.5);
    expect(swayBend(1)).toBe(1);
    expect(swayBend(2)).toBe(1);
  });

  it("keeps a crop's soil still under its stalks", () => {
    const geometry = getBlockShapeGeometry("crop");
    const position = geometry.getAttribute("position");
    const sway = swayOf(geometry);
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) <= TILLED_SOIL_HEIGHT + 1e-6) {
        expect(sway.getX(i)).toBe(0);
      }
    }
  });

  it("swings a banner's cloth from its crossbar and keeps the iron standard still", () => {
    const geometry = getBlockShapeGeometry("banner");
    const position = geometry.getAttribute("position");
    const colors = geometry.getAttribute("color");
    const sway = swayOf(geometry);
    // The cloth, and the sigil sewn on it, are the only colours that are not iron or gold
    const iron = new Color(BANNER_IRON_COLOR);
    const gold = new Color(BANNER_GOLD_COLOR);
    const painted = (i: number, color: Color): boolean =>
      Math.abs(colors.getX(i) - color.r) < 1e-6 &&
      Math.abs(colors.getY(i) - color.g) < 1e-6 &&
      Math.abs(colors.getZ(i) - color.b) < 1e-6;
    let clothSwings = false;
    for (let i = 0; i < position.count; i++) {
      const isCloth: boolean = !painted(i, iron) && !painted(i, gold);
      const y: number = position.getY(i);
      if (isCloth) {
        // The cloth lies where the weights expect it
        expect(position.getZ(i)).toBeGreaterThanOrEqual(BANNER_CLOTH_MIN_Z);
        expect(y).toBeGreaterThanOrEqual(BANNER_CLOTH_BOTTOM_Y - 1e-6);
        expect(y).toBeLessThanOrEqual(BANNER_CLOTH_TOP_Y + 1e-6);
        clothSwings ||= sway.getX(i) > 0.5;
      } else if (position.getZ(i) < BANNER_CLOTH_MIN_Z || y < BANNER_CLOTH_BOTTOM_Y) {
        // The pole, the foot and the back of the crossbar
        expect(sway.getX(i)).toBe(0);
      } else {
        // The front of the crossbar and its finials, at the cloth's top edge
        expect(sway.getX(i)).toBeLessThan(0.05);
      }
    }
    expect(clothSwings).toBe(true);
  });

  it("leaves every other shape still", () => {
    for (const shape of BLOCK_SHAPES) {
      if (SWAYING_SHAPES.includes(shape)) {
        continue;
      }
      const sway = swayOf(getBlockShapeGeometry(shape));
      for (let i = 0; i < sway.count; i++) {
        expect(sway.getX(i)).toBe(0);
      }
    }
  });

  it("stirs ivy's outer layer of leaves and keeps the one against the wall still", () => {
    const geometry = getBlockShapeGeometry("ivy");
    const position = geometry.getAttribute("position");
    const sway = swayOf(geometry);
    let outer = 0;
    let inner = 0;
    for (let i = 0; i < position.count; i++) {
      if (Math.abs(position.getZ(i) - IVY_OUTER_Z) < 1e-6) {
        outer++;
        expect(sway.getX(i)).toBe(1);
      } else {
        expect(position.getZ(i)).toBeCloseTo(IVY_INNER_Z, 6);
        inner++;
        expect(sway.getX(i)).toBe(0);
      }
    }
    expect(outer).toBeGreaterThan(0);
    expect(inner).toBe(outer);
  });

  it("lets a cube's material decide: weight 1 all over", () => {
    const sway = swayOf(getBlockShapeGeometry("cube"));
    for (let i = 0; i < sway.count; i++) {
      expect(sway.getX(i)).toBe(1);
    }
  });
});
