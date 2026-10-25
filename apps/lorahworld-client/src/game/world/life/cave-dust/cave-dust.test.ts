import { describe, expect, it } from "bun:test";
import {
  createDustField,
  createDustMoteSample,
  DUST_BOX_SIZE,
  DUST_MOTE_COUNT,
  sampleDustMote,
  wrapCentered,
} from "./dust-motes";

describe("dust motes", () => {
  it("wrap into a box centred on zero", () => {
    expect(wrapCentered(0, 10)).toBe(0);
    expect(wrapCentered(6, 10)).toBe(-4);
    expect(wrapCentered(-6, 10)).toBe(4);
    expect(wrapCentered(24, 10)).toBe(4);
  });

  it("are the same field every time", () => {
    expect(createDustField()).toEqual(createDustField());
    expect(createDustField().count).toBe(DUST_MOTE_COUNT);
  });

  it("always surround the camera, wherever it goes", () => {
    const field = createDustField();
    const sample = createDustMoteSample();
    for (const [cx, cy, cz] of [[0, 0, 0], [1000, 20, -500], [-37.5, 3, 12]] as const) {
      let shown = 0;
      for (let i = 0; i < field.count; i++) {
        sampleDustMote(field, i, 42, cx, cy, cz, sample);
        expect(Math.abs(sample.x - cx)).toBeLessThanOrEqual(DUST_BOX_SIZE / 2);
        expect(Math.abs(sample.y - cy)).toBeLessThanOrEqual(DUST_BOX_SIZE / 2);
        expect(Math.abs(sample.z - cz)).toBeLessThanOrEqual(DUST_BOX_SIZE / 2);
        if (sample.alpha > 0.05) shown++;
      }
      expect(shown).toBeGreaterThan(field.count * 0.2);
    }
  });

  it("stay put in the world as the camera moves (they do not follow it)", () => {
    const field = createDustField();
    const a = sampleDustMote(field, 3, 10, 0, 0, 0, createDustMoteSample());
    const b = sampleDustMote(field, 3, 10, 0.5, 0, 0, createDustMoteSample());
    expect(b.x).toBeCloseTo(a.x);
    expect(b.z).toBeCloseTo(a.z);
  });

  it("fade out at the box's edge, where they wrap, and right before the eye", () => {
    const field = createDustField();
    const sample = createDustMoteSample();
    for (let i = 0; i < field.count; i++) {
      sampleDustMote(field, i, 5, 0, 0, 0, sample);
      const distance: number = Math.hypot(sample.x, sample.y, sample.z);
      if (distance > DUST_BOX_SIZE * 0.48 || distance < 0.3) {
        expect(sample.alpha).toBe(0);
      }
    }
  });

  it("drift slowly", () => {
    const field = createDustField();
    const a = sampleDustMote(field, 7, 10, 0, 0, 0, createDustMoteSample());
    const b = sampleDustMote(field, 7, 10 + 1 / 60, 0, 0, 0, createDustMoteSample());
    expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(0.01);
  });
});
