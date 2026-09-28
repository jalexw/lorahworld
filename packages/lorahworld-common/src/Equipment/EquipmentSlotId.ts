/**
 * The places on a character's body a piece of gear can be worn. Like every
 * other kind of content, a slot is data: the equipment state schema, the
 * inventory menu's equipment panel and the character editor's dress-up
 * controls all walk this list. Adding a slot (a back for a cape, hands for
 * gloves) is an entry here plus wearable items that name it.
 */
export const equipmentSlotIds = [
  "head",
  "torso",
  "legs",
  "feet",
] as const satisfies readonly string[];

export type EquipmentSlotId = (typeof equipmentSlotIds)[number];

export function isEquipmentSlotId(value: unknown): value is EquipmentSlotId {
  return (
    typeof value === "string" &&
    (equipmentSlotIds as readonly string[]).includes(value)
  );
}

export interface EquipmentSlotDefinition {
  readonly slot_id: EquipmentSlotId;
  /** The slot's label in the inventory menu and the character editor. */
  readonly display_name: string;
  /** One line saying what goes there. */
  readonly description: string;
}

export const EQUIPMENT_SLOTS: Record<EquipmentSlotId, EquipmentSlotDefinition> = {
  head: {
    slot_id: "head",
    display_name: "Head",
    description: "Hats, hoods and helmets, worn on the head.",
  },
  torso: {
    slot_id: "torso",
    display_name: "Torso",
    description: "Shirts, tunics and chest armour, covering the torso and upper arms.",
  },
  legs: {
    slot_id: "legs",
    display_name: "Legs",
    description: "Trousers and leg armour, covering the hips and legs.",
  },
  feet: {
    slot_id: "feet",
    display_name: "Feet",
    description: "Shoes and boots.",
  },
};

export function getEquipmentSlotDefinition(
  slot_id: EquipmentSlotId,
): EquipmentSlotDefinition {
  return EQUIPMENT_SLOTS[slot_id];
}

export function listEquipmentSlotDefinitions(): readonly EquipmentSlotDefinition[] {
  return equipmentSlotIds.map((id) => EQUIPMENT_SLOTS[id]);
}
