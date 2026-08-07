import { describe, expect, test } from "bun:test";
import {
  shouldSnapCharacterToTarget,
  TELEPORT_SNAP_DISTANCE_METERS,
} from "./characterPlacement";

describe("shouldSnapCharacterToTarget", () => {
  test("always snaps a model that has never been placed", () => {
    // Freshly mounted models sit at the group default origin; even a nearby
    // target must be snapped to, never glided to from (0, 0, 0).
    expect(shouldSnapCharacterToTarget(false, [0, 0, 0], [1, 0, 1])).toBe(true);
    expect(shouldSnapCharacterToTarget(false, [0, 0, 0], [0, 0, 0])).toBe(true);
  });

  test("does not snap for ordinary movement-sized corrections", () => {
    expect(shouldSnapCharacterToTarget(true, [10, 2, 10], [10.5, 2, 10.2])).toBe(
      false,
    );
    expect(shouldSnapCharacterToTarget(true, [0, 0, 0], [0, 0, 0])).toBe(false);
  });

  test("snaps for teleport-sized corrections", () => {
    const beyond = TELEPORT_SNAP_DISTANCE_METERS + 1;
    expect(shouldSnapCharacterToTarget(true, [0, 0, 0], [beyond, 0, 0])).toBe(
      true,
    );
    // Vertical teleports (e.g. respawning atop a cliff) count too
    expect(shouldSnapCharacterToTarget(true, [0, 0, 0], [0, beyond, 0])).toBe(
      true,
    );
  });

  test("stays smooth just inside the teleport threshold", () => {
    const inside = TELEPORT_SNAP_DISTANCE_METERS - 0.5;
    expect(shouldSnapCharacterToTarget(true, [0, 0, 0], [inside, 0, 0])).toBe(
      false,
    );
  });
});
