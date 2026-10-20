import { describe, expect, test } from "bun:test";
import { GRIMOIRE_ITEM_TYPE_IDS, WAND_ITEM_TYPE_IDS } from "@lorahworld/common/Inventory";
import { getHeldItemGrip } from "./HeldItemGrip";
import { GRIMOIRE_GRIP, WAND_GRIP } from "./magic-item-grips";

describe("the wands' and grimoires' grips", () => {
  test("every wand is held with the wand grip and every grimoire with the book's", () => {
    for (const id of WAND_ITEM_TYPE_IDS) expect(getHeldItemGrip(id)).toBe(WAND_GRIP);
    for (const id of GRIMOIRE_ITEM_TYPE_IDS) expect(getHeldItemGrip(id)).toBe(GRIMOIRE_GRIP);
  });

  test("both are carried with the arm out, held steady through the stride", () => {
    for (const grip of [WAND_GRIP, GRIMOIRE_GRIP]) {
      expect(grip.shoulder_raise_radians).toBeGreaterThan(0);
      expect(grip.arm_swing_damping).toBeGreaterThan(0.5);
    }
  });

  test("a wand leans forward like a pointer, a book stands nearly upright before the chest", () => {
    expect(WAND_GRIP.forward_tilt_radians).toBeGreaterThan(getHeldItemGrip("fire_staff").forward_tilt_radians);
    expect(GRIMOIRE_GRIP.forward_tilt_radians).toBeLessThan(0.3);
    // The forearm is raised further for a book than a staff: it is held higher
    expect(GRIMOIRE_GRIP.elbow_bend_radians).toBeGreaterThan(getHeldItemGrip("fire_staff").elbow_bend_radians);
  });
});
