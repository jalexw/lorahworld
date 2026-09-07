import { describe, expect, it } from "bun:test";
import { BLOCK_CRACK_STAGE_COUNT } from "@/stores/useBlockBreakingStore";
import {
  CRACK_COLOR,
  CRACK_FRINGE_COLOR,
  renderCrackStageTexture,
} from "./crack-textures";
import { BLOCK_FACE_TEXTURE_SIZE, type IPixelImage } from "./pixel-textures";

function opaqueOffsets(image: IPixelImage): Set<number> {
  const offsets = new Set<number>();
  for (let i = 0; i < image.data.length; i += 4) {
    if (image.data[i + 3]! > 0) {
      offsets.add(i);
    }
  }
  return offsets;
}

describe("renderCrackStageTexture", () => {
  const stages: IPixelImage[] = Array.from(
    { length: BLOCK_CRACK_STAGE_COUNT },
    (_, stage) => renderCrackStageTexture(stage),
  );

  it("renders every stage at the block face size, transparent except for the cracks", () => {
    for (const stage of stages) {
      expect(stage.width).toBe(BLOCK_FACE_TEXTURE_SIZE);
      expect(stage.height).toBe(BLOCK_FACE_TEXTURE_SIZE);
      for (let i = 0; i < stage.data.length; i += 4) {
        const alpha = stage.data[i + 3]!;
        if (alpha === 0) {
          continue;
        }
        // Every drawn pixel is crack or fringe, nothing else
        expect([CRACK_COLOR[3], CRACK_FRINGE_COLOR[3]]).toContain(alpha);
        expect(stage.data[i]).toBe(CRACK_COLOR[0]);
        expect(stage.data[i + 1]).toBe(CRACK_COLOR[1]);
        expect(stage.data[i + 2]).toBe(CRACK_COLOR[2]);
      }
    }
  });

  it("starts as a small hairline and ends heavily cracked", () => {
    const first = opaqueOffsets(stages[0]!).size;
    const last = opaqueOffsets(stages[BLOCK_CRACK_STAGE_COUNT - 1]!).size;
    const area = BLOCK_FACE_TEXTURE_SIZE * BLOCK_FACE_TEXTURE_SIZE;
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(area * 0.1);
    expect(last).toBeGreaterThan(first * 3);
    // ...but the block face must still show through the cracks
    expect(last).toBeLessThan(area * 0.6);
  });

  it("only ever grows: every stage contains the previous stage's crack pixels", () => {
    for (let stage = 1; stage < BLOCK_CRACK_STAGE_COUNT; stage++) {
      const previous = opaqueOffsets(stages[stage - 1]!);
      const current = opaqueOffsets(stages[stage]!);
      expect(current.size).toBeGreaterThanOrEqual(previous.size);
      for (const offset of previous) {
        expect(current.has(offset)).toBe(true);
      }
    }
  });

  it("starts at the centre of the face", () => {
    const first = stages[0]!;
    const centre = BLOCK_FACE_TEXTURE_SIZE / 2;
    let nearCentre = 0;
    for (const offset of opaqueOffsets(first)) {
      const pixel = offset / 4;
      const x = pixel % BLOCK_FACE_TEXTURE_SIZE;
      const y = Math.floor(pixel / BLOCK_FACE_TEXTURE_SIZE);
      if (Math.abs(x - centre) <= 3 && Math.abs(y - centre) <= 3) {
        nearCentre++;
      }
    }
    expect(nearCentre).toBe(opaqueOffsets(first).size);
  });

  it("is deterministic", () => {
    expect(renderCrackStageTexture(6).data).toEqual(stages[6]!.data);
  });

  it("rejects stages outside the range", () => {
    expect(() => renderCrackStageTexture(-1)).toThrow(RangeError);
    expect(() => renderCrackStageTexture(BLOCK_CRACK_STAGE_COUNT)).toThrow(RangeError);
    expect(() => renderCrackStageTexture(1.5)).toThrow(RangeError);
  });
});
