import { describe, expect, test } from "bun:test";
import { NPC_TAG_FULL_SIZE_DISTANCE, npcTagScale } from "./npc-tag-scale";

describe("npcTagScale", () => {
  test("draws the tags at full size from afar, and at the same size on screen up close", () => {
    expect(npcTagScale(NPC_TAG_FULL_SIZE_DISTANCE * 3)).toBe(1);
    expect(npcTagScale(NPC_TAG_FULL_SIZE_DISTANCE)).toBe(1);
    // Size on screen goes as scale / distance: constant within the full-size distance
    const near = npcTagScale(3) / 3;
    const nearer = npcTagScale(1.5) / 1.5;
    expect(near).toBeCloseTo(nearer);
    expect(npcTagScale(0)).toBeGreaterThan(0);
    expect(npcTagScale(Number.NaN)).toBe(1);
  });
});
