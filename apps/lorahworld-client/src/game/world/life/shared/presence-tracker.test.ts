import { describe, expect, it } from "bun:test";
import { createPresenceTracker } from "./presence-tracker";

interface IThing {
  id: string;
  value: number;
}

describe("presence tracker", () => {
  const keyOf = (thing: IThing): string => thing.id;

  it("fades newly selected items in", () => {
    const tracker = createPresenceTracker(keyOf, 1);
    tracker.sync([{ id: "a", value: 1 }]);
    expect(tracker.entries.map((e) => e.presence)).toEqual([0]);
    tracker.step(0.5);
    expect(tracker.entries[0]!.presence).toBeCloseTo(0.5);
    tracker.step(2);
    expect(tracker.entries[0]!.presence).toBe(1);
  });

  it("keeps deselected items while they fade out, then drops them", () => {
    const tracker = createPresenceTracker(keyOf, 1);
    tracker.sync([{ id: "a", value: 1 }, { id: "b", value: 2 }]);
    tracker.step(1);
    tracker.sync([{ id: "b", value: 3 }]);
    tracker.step(0.25);
    expect(tracker.entries.map((e) => [e.key, e.selected])).toEqual([
      ["a", false],
      ["b", true],
    ]);
    expect(tracker.entries[0]!.presence).toBeCloseTo(0.75);
    // The kept item takes the latest selection's copy
    expect(tracker.entries[1]!.item.value).toBe(3);
    tracker.step(1);
    expect(tracker.entries.map((e) => e.key)).toEqual(["b"]);
  });

  it("brings back an item reselected while fading out, from where it was", () => {
    const tracker = createPresenceTracker(keyOf, 1);
    tracker.sync([{ id: "a", value: 1 }]);
    tracker.step(1);
    tracker.sync([]);
    tracker.step(0.4);
    tracker.sync([{ id: "a", value: 1 }]);
    expect(tracker.entries[0]!.presence).toBeCloseTo(0.6);
    tracker.step(0.1);
    expect(tracker.entries[0]!.presence).toBeCloseTo(0.7);
  });

  it("clears everything", () => {
    const tracker = createPresenceTracker(keyOf, 1);
    tracker.sync([{ id: "a", value: 1 }]);
    tracker.clear();
    expect(tracker.entries.length).toBe(0);
    tracker.sync([{ id: "a", value: 1 }]);
    expect(tracker.entries[0]!.presence).toBe(0);
  });
});
