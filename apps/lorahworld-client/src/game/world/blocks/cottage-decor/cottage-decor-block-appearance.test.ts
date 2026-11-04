import { describe, expect, it } from "bun:test";
import { Box3, Color, type BufferGeometry } from "three";
import { getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import {
  CANDLES_BODY_GROUP,
  CANDLES_FLAME_GROUP,
  CANDLES_LIGHT_HEIGHT,
  createCandlesGeometry,
  createCandlesMaterial,
} from "./candles-geometry";
import { BASKET_HANDLE_TOP, createBasketGeometry } from "./basket-geometry";
import { TEA_TABLE_CLOTH_RADIUS, TEA_TABLE_HEIGHT, createTeaTableGeometry } from "./tea-table-geometry";
import { TRELLIS_BLOOM_COLORS, createTrellisGeometry } from "./trellis-geometry";
import { createBlockMaterial } from "../block-appearance";
import { computeBlockInstancePlacement } from "../block-instance-placement";
import { getBlockLightProfile } from "../block-lights";
import { blockWeatherProfile, WEATHERPROOF_BLOCK } from "../weather/block-weather-profile";

function boundsOf(geometry: BufferGeometry, group?: number): Box3 {
  const positions = geometry.getAttribute("position");
  const range = group === undefined ? { start: 0, count: positions.count } : geometry.groups[group]!;
  const box = new Box3();
  for (let i = range.start; i < range.start + range.count; i++) {
    box.expandByPoint({ x: positions.getX(i), y: positions.getY(i), z: positions.getZ(i) } as never);
  }
  return box;
}

describe("the candles", () => {
  it("stand on the floor in their dish, their flames a self-lit group of their own over the wax", () => {
    const geometry = createCandlesGeometry();
    expect(geometry.groups.map((group) => group.materialIndex)).toEqual([CANDLES_BODY_GROUP, CANDLES_FLAME_GROUP]);
    expect(boundsOf(geometry, CANDLES_BODY_GROUP).min.y).toBeCloseTo(0, 5);
    const flames = boundsOf(geometry, CANDLES_FLAME_GROUP);
    expect(flames.min.y).toBeGreaterThan(0.15);
    // The light hangs in the tallest flame
    expect(Math.abs(flames.max.y - CANDLES_LIGHT_HEIGHT)).toBeLessThan(0.05);
    const [wax, flame] = createCandlesMaterial();
    expect(wax!.emissiveIntensity).toBe(1);
    expect(flame!.emissiveIntensity).toBeGreaterThan(1);
  });

  it("glow through the night, and stay lit in the rain", () => {
    expect(getBlockLightProfile("CANDLES")?.height).toBe(CANDLES_LIGHT_HEIGHT);
    expect(blockWeatherProfile("CANDLES", CANDLES_FLAME_GROUP)).toBe(WEATHERPROOF_BLOCK);
  });
});

describe("the picnic basket, the tea table and the rose trellis", () => {
  it("keep inside their cells, on the floor", () => {
    for (const geometry of [createBasketGeometry(), createTeaTableGeometry(), createTrellisGeometry()]) {
      const box = boundsOf(geometry);
      expect(box.min.y).toBeGreaterThanOrEqual(-1e-6);
      expect(box.max.y).toBeLessThanOrEqual(1);
      expect(Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z)).toBeLessThanOrEqual(0.5);
    }
    expect(boundsOf(createBasketGeometry()).max.y).toBeCloseTo(BASKET_HANDLE_TOP, 3);
  });

  it("sets the tea table's tea things on its cloth", () => {
    const box = boundsOf(createTeaTableGeometry());
    expect(box.max.y).toBeGreaterThan(TEA_TABLE_HEIGHT + 0.1);
    expect(box.max.x).toBeLessThanOrEqual(TEA_TABLE_CLOTH_RADIUS + 0.03);
  });

  it("grows the trellis's roses on its front, the side it faces", () => {
    const geometry = createTrellisGeometry();
    const positions = geometry.getAttribute("position");
    const colors = geometry.getAttribute("color");
    const bloom = new Color(TRELLIS_BLOOM_COLORS[0]);
    let blooms = 0;
    for (let i = 0; i < positions.count; i++) {
      if (Math.abs(colors.getX(i) - bloom.r) < 1e-6 && Math.abs(colors.getY(i) - bloom.g) < 1e-6) {
        blooms++;
        expect(positions.getZ(i)).toBeGreaterThan(0);
      }
    }
    expect(blooms).toBeGreaterThan(0);
  });

  it("turns the trellis by its facing; the basket and the candles a quarter turn by cell; the tea table not at all", () => {
    expect(computeBlockInstancePlacement("ROSE_TRELLIS", [0, 0, 0], undefined, "east").yaw).not.toBe(
      computeBlockInstancePlacement("ROSE_TRELLIS", [0, 0, 0], undefined, "south").yaw,
    );
    expect(computeBlockInstancePlacement("TEA_TABLE", [4, 0, 9]).yaw).toBe(0);
    for (const block_type of ["PICNIC_BASKET", "CANDLES"] as const) {
      const yaw = computeBlockInstancePlacement(block_type, [3, 0, 7]).yaw;
      expect(Math.abs(yaw / (Math.PI / 2) - Math.round(yaw / (Math.PI / 2)))).toBeLessThan(1e-9);
    }
  });

  it("draws every decoration's shape with its own material", () => {
    for (const block_type of ["CANDLES", "PICNIC_BASKET", "TEA_TABLE", "ROSE_TRELLIS", "WHITE_PICKET_FENCE"] as const) {
      expect(createBlockMaterial(block_type)).toBeDefined();
      expect(getBlockTypeDefinition(block_type).shape).not.toBe("cube");
    }
  });
});
