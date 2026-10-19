import { describe, expect, test } from "bun:test";
import { STRIKE_ANIMATIONS } from "@/game/combat/strike-animations";
import {
  FIRST_PERSON_STRIKE_ARCS,
  getFirstPersonStrikeArcOffset,
  type FirstPersonStrikeArcKind,
} from "./firstPersonStrikeArcs";
import { getFirstPersonActionKind, getFirstPersonHeldItemPose } from "./firstPersonHeldItemPose";

const KINDS = Object.keys(FIRST_PERSON_STRIKE_ARCS) as FirstPersonStrikeArcKind[];

describe("the first-person strike arcs", () => {
  test("every strike of a weapon has a view model arc, the plain swing its old chop", () => {
    for (const [strike_id, animation] of Object.entries(STRIKE_ANIMATIONS)) {
      const kind = getFirstPersonActionKind(animation.clip_id);
      if (strike_id === "swing") {
        expect(kind).toBe("swing");
      } else {
        expect([strike_id, kind !== null && kind in FIRST_PERSON_STRIKE_ARCS]).toEqual([strike_id, true]);
      }
    }
  });

  test("each starts and ends at rest, with its keys in order", () => {
    for (const kind of KINDS) {
      const keys = FIRST_PERSON_STRIKE_ARCS[kind];
      expect(keys[0]!.at).toBe(0);
      expect(keys.at(-1)!.at).toBe(1);
      for (let i = 1; i < keys.length; i++) {
        expect(keys[i]!.at).toBeGreaterThan(keys[i - 1]!.at);
      }
      for (const progress of [0, 1]) {
        const offset = getFirstPersonStrikeArcOffset(kind, progress, 1);
        expect([...offset.position, ...offset.rotation].every((value) => value === 0)).toBeTrue();
      }
    }
  });

  test("passes through each key and eases between them", () => {
    const keys = FIRST_PERSON_STRIKE_ARCS.chop;
    const raised = keys[2]!;
    expect(getFirstPersonStrikeArcOffset("chop", raised.at, 1).position).toEqual([...raised.position]);
    const halfway = getFirstPersonStrikeArcOffset("chop", (keys[2]!.at + keys[3]!.at) / 2, 1);
    // A smoothstep is half way at its middle
    expect(halfway.rotation[0]).toBeCloseTo((keys[2]!.rotation[0] + keys[3]!.rotation[0]) / 2, 10);
  });

  test("the left hand mirrors the right", () => {
    for (const kind of KINDS) {
      const right = getFirstPersonStrikeArcOffset(kind, 0.37, 1);
      const left = getFirstPersonStrikeArcOffset(kind, 0.37, -1);
      expect(left.position[0]).toBeCloseTo(-right.position[0], 10);
      expect(left.position[1]).toBeCloseTo(right.position[1], 10);
      expect(left.rotation[0]).toBeCloseTo(right.rotation[0], 10);
      expect(left.rotation[1]).toBeCloseTo(-right.rotation[1], 10);
      expect(left.rotation[2]).toBeCloseTo(-right.rotation[2], 10);
    }
  });

  test("a thrust drives the hand toward the crosshair, a chop raises it first", () => {
    const rest = getFirstPersonHeldItemPose({ handedness: "right" });
    const lunge = getFirstPersonHeldItemPose({
      handedness: "right",
      action: { kind: "thrust", progress: 0.32 },
    });
    expect(lunge.position[2]).toBeLessThan(rest.position[2] - 0.3);
    const raised = getFirstPersonHeldItemPose({
      handedness: "right",
      action: { kind: "chop", progress: 0.3 },
    });
    expect(raised.position[1]).toBeGreaterThan(rest.position[1] + 0.2);
  });
});
