// Dyes — ground from flowers and plants (see `@/Crafting`) and laid on the
// garments that take a dye, carried or worn (`dyeItem`).

export { dyeIds, isDyeId } from "./DyeId";
export type { DyeId } from "./DyeId";
export type { IDyeDefinition } from "./DyeDefinition";
export { DYES, getDyeDefinition, listDyeDefinitions, findDyeForItemType } from "./dye-registry";
export {
  isDyeableItem,
  currentDyeColor,
  canDyeItem,
  dyedItem,
  applyDye,
} from "./dyeing";
export type { TDyeTarget, IDyeItemResult } from "./dyeing";
