import { DefaultCharacterAppearance } from "@/player/DefaultCharacterAppearance";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { EquipmentLoadout } from "./EquipmentLoadout";
import type { EquipmentState } from "./EquipmentState";
import { createEmptyEquipment } from "./EquipmentState";

/**
 * The slice of an appearance the starter outfit is dyed from: the
 * character's default shirt, pants and shoe colours.
 */
export type TOutfitColoredAppearance =
  | {
      shirtColor?: string | undefined;
      pantsColor?: string | undefined;
      shoeColor?: string | undefined;
    }
  | null
  | undefined;

/** The plain clothes every character starts in. */
export const STARTER_OUTFIT_ITEM_TYPES = {
  torso: "cloth_shirt",
  legs: "cloth_pants",
  feet: "cloth_shoes",
} as const satisfies Partial<Record<keyof EquipmentLoadout, ItemTypeId>>;

/**
 * The basic outfit as a loadout: a cloth shirt, cloth pants and cloth shoes
 * dyed the appearance's default colours (the defaults of the default
 * appearance when it names none), nothing on the head. What the client
 * dresses a character in when it knows their appearance but not their
 * equipment — the lobby's headshots, the wiki, a mob type without an outfit
 * of its own.
 */
export function createStarterLoadout(
  appearance: TOutfitColoredAppearance,
): EquipmentLoadout {
  return {
    head: null,
    torso: {
      item_type_id: STARTER_OUTFIT_ITEM_TYPES.torso,
      color: appearance?.shirtColor ?? DefaultCharacterAppearance.shirtColor,
    },
    legs: {
      item_type_id: STARTER_OUTFIT_ITEM_TYPES.legs,
      color: appearance?.pantsColor ?? DefaultCharacterAppearance.pantsColor,
    },
    feet: {
      item_type_id: STARTER_OUTFIT_ITEM_TYPES.feet,
      color: appearance?.shoeColor ?? DefaultCharacterAppearance.shoeColor,
    },
  };
}

/**
 * The basic outfit as real, worn item stacks: what a character is granted
 * on their first join. Ids and timestamps are injectable for tests.
 */
export function createStarterEquipment(
  appearance: TOutfitColoredAppearance,
  created_at: number = Date.now(),
  createId: () => string = (): string => crypto.randomUUID(),
): EquipmentState {
  const loadout = createStarterLoadout(appearance);
  const equipment: EquipmentState = createEmptyEquipment();
  for (const slot of ["torso", "legs", "feet"] as const) {
    const worn = loadout[slot];
    if (!worn) continue;
    equipment[slot] = {
      ...createInventoryItem(worn.item_type_id, created_at, 1),
      item_id: createId(),
      ...(worn.color !== undefined ? { color: worn.color } : {}),
    };
  }
  return equipment;
}
