import { describe, expect, it } from "bun:test";
import { Box3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { blockFacingYaw, getBlockDisplayScale } from "@lorahworld/common/Blocks";
import { createPortcullisGeometry, PORTCULLIS_SPIKE_HEIGHT } from "./portcullis-geometry";
import {
  WALL_BANNER_CLOTH_GROUP,
  WALL_BANNER_IRON_GROUP,
  WALL_BANNER_CLOTH_Z,
  createWallBannerGeometry,
} from "./wall-banner-geometry";
import { createArmorStandGeometry } from "./armor-stand-geometry";
import { createWeaponRackGeometry } from "./weapon-rack-geometry";
import { IVY_INNER_Z, IVY_OUTER_Z, createIvyGeometry } from "./ivy-geometry";
import { createBlockMaterial, disposeBlockMaterial, doesBlockShapeCastShadow } from "../block-appearance";
import { computeBlockInstancePlacement } from "../block-instance-placement";
import {
  COBWEB_BLOCK_WEATHER,
  IVY_BLOCK_WEATHER,
  SOLID_BLOCK_WEATHER,
  blockWeatherProfile,
} from "../weather/block-weather-profile";

function boundsOf(geometry: BufferGeometry, group?: number): Box3 {
  const positions = geometry.getAttribute("position");
  const range = group === undefined ? { start: 0, count: positions.count } : geometry.groups[group]!;
  const box = new Box3();
  for (let i = range.start; i < range.start + range.count; i++) {
    box.expandByPoint({ x: positions.getX(i), y: positions.getY(i), z: positions.getZ(i) } as never);
  }
  return box;
}

function expectInsideCell(box: Box3): void {
  expect(box.min.y).toBeGreaterThanOrEqual(-1e-6);
  expect(box.max.y).toBeLessThanOrEqual(1 + 1e-6);
  expect(Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z)).toBeLessThanOrEqual(0.5 + 1e-6);
}

describe("the portcullis", () => {
  it("is a grating across the middle of its cell, as wide as the cell, standing on the points of its spikes", () => {
    const box = boundsOf(createPortcullisGeometry());
    expectInsideCell(box);
    expect(box.min.x).toBeCloseTo(-0.5, 5);
    expect(box.max.x).toBeCloseTo(0.5, 5);
    expect(box.max.z - box.min.z).toBeLessThan(0.15);
    expect(box.min.y).toBeCloseTo(0, 5);
    expect(box.max.y).toBeCloseTo(1, 5);
    expect(PORTCULLIS_SPIKE_HEIGHT).toBeLessThan(0.2);
  });

  it("stands square on its floor, turned across its facing, and wets like iron", () => {
    const placement = computeBlockInstancePlacement("IRON_PORTCULLIS", [3, 4, 5], undefined, "east");
    expect(placement.position).toEqual([3.5, 4, 5.5]);
    expect(placement.yaw).toBeCloseTo(blockFacingYaw("east"), 6);
    expect(placement.scale).toBe(1);
    expect(blockWeatherProfile("IRON_PORTCULLIS")).toBe(SOLID_BLOCK_WEATHER);
  });
});

describe("the heraldic banner and the ivy", () => {
  it("hang flat against the back of their cell", () => {
    const banner = createWallBannerGeometry();
    expectInsideCell(boundsOf(banner));
    expect(banner.groups.map((group) => group.materialIndex)).toEqual([WALL_BANNER_IRON_GROUP, WALL_BANNER_CLOTH_GROUP]);
    const cloth = boundsOf(banner, WALL_BANNER_CLOTH_GROUP);
    expect(cloth.min.z).toBeCloseTo(WALL_BANNER_CLOTH_Z, 5);
    expect(cloth.max.z).toBeCloseTo(WALL_BANNER_CLOTH_Z, 5);
    // The iron brackets reach back to the wall
    expect(boundsOf(banner, WALL_BANNER_IRON_GROUP).min.z).toBeCloseTo(-0.5, 5);
    const ivy = boundsOf(createIvyGeometry());
    expectInsideCell(ivy);
    expect(ivy.min.z).toBeCloseTo(IVY_INNER_Z, 5);
    expect(ivy.max.z).toBeCloseTo(IVY_OUTER_Z, 5);
    // A whole face of the cell, so a column of ivy runs on unbroken
    expect(ivy.max.y - ivy.min.y).toBeCloseTo(1, 5);
  });

  it("draw their sprites cut out and seen from both sides; the ivy throws no shadow", () => {
    const banner = createBlockMaterial("HERALDIC_BANNER") as MeshStandardMaterial[];
    expect(banner).toHaveLength(2);
    expect(banner[WALL_BANNER_CLOTH_GROUP]!.map).not.toBeNull();
    expect(banner[WALL_BANNER_CLOTH_GROUP]!.alphaTest).toBeGreaterThan(0);
    const ivy = createBlockMaterial("IVY") as MeshStandardMaterial;
    expect(ivy.map).not.toBeNull();
    expect(ivy.alphaTest).toBeGreaterThan(0);
    disposeBlockMaterial(banner);
    disposeBlockMaterial(ivy);
    expect(doesBlockShapeCastShadow("ivy")).toBeFalse();
    expect(doesBlockShapeCastShadow("wall_banner")).toBeTrue();
  });

  it("turn their backs to the wall they were set against, unscaled", () => {
    for (const block_type of ["HERALDIC_BANNER", "IVY"] as const) {
      const placement = computeBlockInstancePlacement(block_type, [0, 2, 0], undefined, "west");
      expect(placement.position).toEqual([0.5, 2, 0.5]);
      expect(placement.yaw).toBeCloseTo(blockFacingYaw("west"), 6);
      expect(placement.scale).toBe(1);
    }
  });

  it("take the weather: the banner's cloth soaks like cloth, the ivy shivers, a cobweb trembles", () => {
    expect(blockWeatherProfile("HERALDIC_BANNER", WALL_BANNER_CLOTH_GROUP).wet).toBeLessThan(1);
    expect(blockWeatherProfile("HERALDIC_BANNER", WALL_BANNER_IRON_GROUP)).toBe(SOLID_BLOCK_WEATHER);
    expect(blockWeatherProfile("IVY")).toBe(IVY_BLOCK_WEATHER);
    expect(IVY_BLOCK_WEATHER.lean).toBe(0);
    expect(blockWeatherProfile("COBWEB")).toBe(COBWEB_BLOCK_WEATHER);
  });
});

describe("the suit of armour and the weapon rack", () => {
  it("stand inside their cells on the floor, the armour drawn a knight's height", () => {
    for (const geometry of [createArmorStandGeometry(), createWeaponRackGeometry()]) {
      const box = boundsOf(geometry);
      expectInsideCell(box);
      expect(box.min.y).toBeCloseTo(0, 5);
    }
    const armour = boundsOf(createArmorStandGeometry());
    expect(armour.max.y * getBlockDisplayScale("SUIT_OF_ARMOR")).toBeGreaterThan(1.6);
    // The rack stands against the back of its cell, out of the way
    expect(boundsOf(createWeaponRackGeometry()).max.z).toBeLessThan(0);
  });

  it("stand square, turned by their facing, the armour at its display scale", () => {
    const armour = computeBlockInstancePlacement("SUIT_OF_ARMOR", [1, 0, 1], undefined, "north");
    expect(armour.yaw).toBeCloseTo(blockFacingYaw("north"), 6);
    expect(armour.scale).toBe(getBlockDisplayScale("SUIT_OF_ARMOR"));
    expect(armour.position).toEqual([1.5, 0, 1.5]);
    const rack = computeBlockInstancePlacement("WEAPON_RACK", [1, 0, 1], undefined, "south");
    expect(rack.yaw).toBeCloseTo(blockFacingYaw("south"), 6);
    expect(rack.scale).toBe(1);
  });
});
