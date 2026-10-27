import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { SkillTreeId } from "@/SkillTrees/SkillTreeId";
import type { CraftingCategoryId } from "./CraftingCategory";
import type { CraftingMaterialGroupId } from "./CraftingMaterialGroup";
import type { CraftingRecipeId } from "./CraftingRecipeId";
import type { CraftingStationId } from "./CraftingStationId";

/** So many of one item... */
export interface ICraftingItemIngredient {
  readonly item_type_id: ItemTypeId;
  readonly quantity: number;
}

/** ...or so many of any items of a group, in any mix. */
export interface ICraftingGroupIngredient {
  readonly group_id: CraftingMaterialGroupId;
  readonly quantity: number;
}

/** One thing a recipe uses up. */
export type TCraftingIngredient = ICraftingItemIngredient | ICraftingGroupIngredient;

export interface ICraftingRecipeOutput {
  readonly item_type_id: ItemTypeId;
  readonly quantity: number;
}

export interface ICraftingRecipeDefinition {
  readonly recipe_id: CraftingRecipeId;
  readonly category: CraftingCategoryId;
  /**
   * The station the crafter must be within reach of (see
   * `crafting-reach.ts`), or null for a recipe made by hand anywhere.
   */
  readonly station: CraftingStationId | null;
  /** Used up by each craft. No two may ever match the same item. */
  readonly ingredients: readonly TCraftingIngredient[];
  /** What each craft makes. */
  readonly output: ICraftingRecipeOutput;
  /** The skill tree each craft trains, and by how much (a brew's alchemy). */
  readonly training?: {
    readonly tree_id: SkillTreeId;
    readonly experience: number;
  };
}

export function isGroupIngredient(
  ingredient: TCraftingIngredient,
): ingredient is ICraftingGroupIngredient {
  return "group_id" in ingredient;
}
