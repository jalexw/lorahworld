import { describe, expect, it } from "bun:test";
import { PlaneGeometry, type BufferAttribute } from "three";
import { linearPalette, linearRgb, pickColor } from "./life-colors";
import { commitLifePoints, createLifePointsBuffer, writeLifePoint } from "./life-points-buffer";
import { commitLifeInstances, createLifeInstancedMesh, createLifeSpriteMaterial } from "./life-sprite-material";
import { renderButterflyWingSprite } from "@/game/world/textures/life-sprites";

describe("life colours", () => {
  it("turns sRGB hex into linear rgb", () => {
    expect(linearRgb("#ffffff")).toEqual([1, 1, 1]);
    const [grey] = linearRgb("#808080");
    expect(grey).toBeCloseTo(0.2158, 3);
  });

  it("picks a palette colour by a fraction", () => {
    const palette = linearPalette(["#000000", "#ffffff"]);
    expect(pickColor(palette, 0)).toEqual([0, 0, 0]);
    expect(pickColor(palette, 0.99)).toEqual([1, 1, 1]);
    expect(pickColor(palette, 1)).toEqual([1, 1, 1]);
  });
});

describe("life points buffer", () => {
  it("writes points in place and draws only as many as were written", () => {
    const buffer = createLifePointsBuffer(4);
    writeLifePoint(buffer, 1, 1, 2, 3, 0.5, 0.25, 1, 0.75, 0.2);
    // Past the capacity: ignored
    writeLifePoint(buffer, 9, 1, 2, 3, 1, 1, 1, 1, 1);
    expect([...buffer.position.slice(3, 6)]).toEqual([1, 2, 3]);
    expect([...buffer.color.slice(4, 8)]).toEqual([0.5, 0.25, 1, 0.75]);
    expect(buffer.size[1]).toBeCloseTo(0.2);
    commitLifePoints(buffer, 2);
    expect(buffer.geometry.drawRange.count).toBe(2);
    const position = buffer.geometry.getAttribute("position") as BufferAttribute;
    expect(position.updateRanges).toEqual([{ start: 0, count: 6 }]);
    commitLifePoints(buffer, 99);
    expect(buffer.geometry.drawRange.count).toBe(4);
  });
});

describe("life sprite instances", () => {
  it("have instance colours from the start and draw only what was written", () => {
    const material = createLifeSpriteMaterial(renderButterflyWingSprite());
    expect(material.alphaTest).toBe(0.5);
    const mesh = createLifeInstancedMesh(new PlaneGeometry(1, 1), material, 8);
    expect(mesh.instanceColor?.count).toBe(8);
    expect(mesh.visible).toBe(false);
    expect(mesh.frustumCulled).toBe(false);
    commitLifeInstances(mesh, 0);
    expect(mesh.visible).toBe(false);
    commitLifeInstances(mesh, 3);
    expect(mesh.visible).toBe(true);
    expect(mesh.count).toBe(3);
    expect(mesh.instanceMatrix.updateRanges).toEqual([{ start: 0, count: 48 }]);
  });
});
