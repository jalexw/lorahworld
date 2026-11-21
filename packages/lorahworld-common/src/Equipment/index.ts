export {
  equipmentSlotIds,
  isEquipmentSlotId,
  EQUIPMENT_SLOTS,
  getEquipmentSlotDefinition,
  listEquipmentSlotDefinitions,
} from "./EquipmentSlotId";
export type { EquipmentSlotId, EquipmentSlotDefinition } from "./EquipmentSlotId";

export type { WearableDefinition } from "./WearableDefinition";

export {
  fabricPatternIds,
  isFabricPatternId,
  FABRIC_PATTERNS,
  getFabricPatternDefinition,
} from "./FabricPattern";
export type { FabricPatternId, FabricPatternDefinition, IWearablePattern } from "./FabricPattern";

export { createEmptyEquipmentLoadout } from "./EquipmentLoadout";
export type { EquipmentLoadout, IWornItem } from "./EquipmentLoadout";

export { createEquipmentStateSchema, createEmptyEquipment } from "./EquipmentState";
export type { EquipmentState } from "./EquipmentState";

export {
  getWearableDefinition,
  isWearableItemType,
  listWearableItemTypes,
  getWornItemColor,
  getWornItemPattern,
} from "./wearables";

export { getEquipmentStatBonuses, applyEquipmentStatBonuses } from "./equipment-stat-bonuses";
export type { TWornEquipment } from "./equipment-stat-bonuses";

export { resolveOutfitColors } from "./outfit-colors";
export type { IOutfitColors } from "./outfit-colors";

export {
  STARTER_OUTFIT_ITEM_TYPES,
  createStarterLoadout,
  createStarterEquipment,
} from "./starter-outfit";
export type { TOutfitColoredAppearance } from "./starter-outfit";

export { equipFromInventorySlot, unequipToInventory } from "./equipment-ops";
export type { IEquipmentChange } from "./equipment-ops";
