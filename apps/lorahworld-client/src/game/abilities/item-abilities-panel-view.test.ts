import { describe, expect, test } from "bun:test";
import {
  createEmptyInventorySlots,
  createInventoryItem,
} from "@lorahworld/common/Inventory";
import { getExperienceForSkillLevel } from "@lorahworld/common/SkillTrees";
import {
  buildItemAbilitiesPanelView,
  pickAbilitiesPanelSlot,
} from "./item-abilities-panel-view";

function slotsWith(entries: Record<number, ReturnType<typeof createInventoryItem>>) {
  const slots = createEmptyInventorySlots();
  for (const [index, item] of Object.entries(entries)) {
    slots[Number(index)] = item;
  }
  return slots;
}

describe("The abilities panel", () => {
  test("is about the picked-up weapon, else the held one, else nothing", () => {
    const slots = slotsWith({
      0: createInventoryItem("fire_staff", 1),
      1: createInventoryItem("dirt_block", 1),
      2: createInventoryItem("iron_sword", 1),
    });
    expect(pickAbilitiesPanelSlot(slots, 2, 0)).toBe(2);
    expect(pickAbilitiesPanelSlot(slots, 1, 0)).toBe(0);
    expect(pickAbilitiesPanelSlot(slots, null, 1)).toBeNull();
    expect(pickAbilitiesPanelSlot(slots, null, 2)).toBe(2);
  });

  test("shows the weapon's own ability, its slots, and the tree's abilities by learned-ness", () => {
    const slots = slotsWith({
      0: { ...createInventoryItem("fire_staff", 1), abilities: ["meteor"] },
    });
    const view = buildItemAbilitiesPanelView(slots, 0, {
      fire_magic: {
        experience: getExperienceForSkillLevel(5),
        ranks: { kindling: 1, ember_volley: 1 },
      },
    })!;
    expect(view.item_name).toBe("Fire Staff");
    expect(view.tree_name).toBe("Fire Magic");
    expect(view.innate?.display_name).toBe("Fireball");
    expect(view.slots).toHaveLength(2);
    // Bound by someone who had learned it; this player has not
    expect(view.slots[0]).toMatchObject({ skill_id: "meteor", learned: false });
    expect(view.slots[1]).toBeNull();
    expect(view.first_empty_slot).toBe(1);
    expect(view.learned.map((entry) => [entry.skill_id, entry.bound])).toEqual([
      ["ember_volley", false],
    ]);
    expect(view.unlearned.map((entry) => entry.skill_id)).toEqual([
      "inner_fire",
      "flame_ward",
      "meteor",
      "dragons_breath",
      "wildfire",
      "hellfire",
    ]);
  });

  test("nothing to show for an item that holds no abilities", () => {
    const slots = slotsWith({ 0: createInventoryItem("tree_stick", 1) });
    expect(buildItemAbilitiesPanelView(slots, 0, {})).toBeNull();
    expect(buildItemAbilitiesPanelView(slots, 5, {})).toBeNull();
  });
});
