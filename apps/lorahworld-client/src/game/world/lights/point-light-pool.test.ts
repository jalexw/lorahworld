import { describe, expect, it } from "bun:test";
import {
  choosePointLightSources,
  createPointLightSlots,
  litPointLightExtent,
  litPointLightSources,
  POINT_LIGHT_HANDOVER_MARGIN,
  POINT_LIGHT_RELEVANCE_MARGIN,
  stepPointLightSlots,
  type IPointLightCandidate,
} from "./point-light-pool";

function candidate(
  id: number,
  viewer_distance: number,
  reach: number = 5,
  intensity: number = 1,
): IPointLightCandidate {
  return { id, viewer_distance, reach, intensity };
}

describe("choosing which sources are lit", () => {
  it("lights the sources whose glow reaches nearest the viewer, up to the limit", () => {
    const chosen = choosePointLightSources(
      [candidate(1, 20), candidate(2, 3), candidate(3, 12, 14), candidate(4, 8)],
      new Set(),
      3,
    );
    // Scores (distance - reach): 1 → 15, 2 → -2, 3 → -2, 4 → 3; ties by id
    expect(chosen).toEqual([2, 3, 4]);
  });

  it("skips dark sources and ones whose glow ends far from the viewer", () => {
    const chosen = choosePointLightSources(
      [
        candidate(1, 2, 5, 0),
        candidate(2, POINT_LIGHT_RELEVANCE_MARGIN + 5.5, 5),
        candidate(3, POINT_LIGHT_RELEVANCE_MARGIN + 4.5, 5),
      ],
      new Set(),
      4,
    );
    expect(chosen).toEqual([3]);
  });

  it("keeps a lit source unless a rival beats it by the handover margin", () => {
    const lit = new Set([1]);
    const close = POINT_LIGHT_HANDOVER_MARGIN / 2;
    expect(
      choosePointLightSources([candidate(1, 10), candidate(2, 10 - close)], lit, 1),
    ).toEqual([1]);
    expect(
      choosePointLightSources(
        [candidate(1, 10), candidate(2, 10 - POINT_LIGHT_HANDOVER_MARGIN - 1)],
        lit,
        1,
      ),
    ).toEqual([2]);
  });

  it("chooses nothing for an empty pool", () => {
    expect(choosePointLightSources([candidate(1, 1)], new Set(), 0)).toEqual([]);
  });
});

describe("easing the pool's lights between sources", () => {
  it("fades a newly chosen source in over the fade-in time", () => {
    const slots = createPointLightSlots(2);
    stepPointLightSlots(slots, [7], 0.05, 0.2, 0.2);
    expect(slots[0]).toEqual({ source_id: 7, weight: 0.25 });
    expect(slots[1]).toEqual({ source_id: null, weight: 0 });
    stepPointLightSlots(slots, [7], 0.1, 0.2, 0.2);
    expect(slots[0]?.weight).toBeCloseTo(0.75);
    stepPointLightSlots(slots, [7], 1, 0.2, 0.2);
    expect(slots[0]?.weight).toBe(1);
  });

  it("fades a dropped source out over the fade-out time, then frees its light", () => {
    const slots = createPointLightSlots(1);
    stepPointLightSlots(slots, [1], 1, 0.1, 0.2);
    stepPointLightSlots(slots, [2], 0.1, 0.1, 0.2);
    // Source 2 waits: the only light is still fading source 1 out
    expect(slots[0]).toEqual({ source_id: 1, weight: 0.5 });
    stepPointLightSlots(slots, [2], 0.1, 0.4, 0.2);
    // Dark now, so the light is handed straight over and starts fading in
    expect(slots[0]).toEqual({ source_id: 2, weight: 0.25 });
  });

  it("fades a source back in if it is chosen again mid fade-out", () => {
    const slots = createPointLightSlots(1);
    stepPointLightSlots(slots, [1], 1, 0.2, 0.2);
    stepPointLightSlots(slots, [], 0.1, 0.2, 0.2);
    stepPointLightSlots(slots, [1], 0.05, 0.2, 0.2);
    expect(slots[0]).toEqual({ source_id: 1, weight: 0.75 });
  });

  it("never lends two lights to one source, nor more lights than it has", () => {
    const slots = createPointLightSlots(2);
    stepPointLightSlots(slots, [1, 1, 2, 3], 0.1);
    expect(slots.map((slot) => slot.source_id)).toEqual([1, 2]);
    expect([...litPointLightSources(slots)].sort()).toEqual([1, 2]);
  });

  it("hands over instantly when there is no fade time", () => {
    const slots = createPointLightSlots(1);
    stepPointLightSlots(slots, [1], 0, 0, 0);
    expect(slots[0]).toEqual({ source_id: 1, weight: 1 });
    stepPointLightSlots(slots, [2], 0, 0, 0);
    expect(slots[0]).toEqual({ source_id: 2, weight: 1 });
  });

  it("lends only the usable slots, moving a source down out of the rest", () => {
    const slots = createPointLightSlots(3);
    stepPointLightSlots(slots, [1, 2, 3], 1, 0.1, 0.1);
    expect(litPointLightExtent(slots)).toBe(3);
    // Shrinking to one usable light: source 3 is dropped, and source 2
    // (the one still chosen) must leave slot 1 for slot 0
    stepPointLightSlots(slots, [2], 0.05, 0.1, 0.1, 1);
    expect(slots.map((slot) => slot.source_id)).toEqual([1, 2, 3]);
    stepPointLightSlots(slots, [2], 0.05, 0.1, 0.1, 1);
    // Slot 0 went dark and was handed to source 2 in the same step
    expect(slots.map((slot) => slot.source_id)).toEqual([2, null, null]);
    expect(litPointLightExtent(slots)).toBe(1);
  });
});
