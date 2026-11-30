// quest-objectives.ts
//
// Reading a quest's objective: how many it asks for, how far a player has
// got (kills and clears as counted, a gathering quest by what they carry),
// whether it is met, and the words for it ("Slay 6 slimes", "4 / 6").
// Pure.

import { getMobTypeDefinition } from "@/Combat/MobType";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import { getCraftingMaterialGroup } from "@/Crafting/CraftingMaterialGroup";
import { isGroupIngredient, type TCraftingIngredient } from "@/Crafting/CraftingRecipeDefinition";
import type { IQuestDefinition, TQuestObjective } from "./QuestDefinition";

/** How many of the ingredient's items a player carries. */
export type TCountQuestIngredient = (ingredient: TCraftingIngredient) => number;

/** How many the objective asks for. */
export function questObjectiveTarget(objective: TQuestObjective): number {
  switch (objective.kind) {
    case "slay":
    case "clear_dungeon":
      return objective.count;
    case "gather":
      return objective.ingredient.quantity;
  }
}

/**
 * How far a player has got with a quest they have taken on: its counted
 * progress, or (gathering) what they carry — never past the target.
 */
export function questObjectiveProgress(
  quest: IQuestDefinition,
  counted: number,
  countIngredient: TCountQuestIngredient,
): number {
  const target = questObjectiveTarget(quest.objective);
  const done =
    quest.objective.kind === "gather" ? countIngredient(quest.objective.ingredient) : counted;
  return Math.max(0, Math.min(target, Math.floor(done)));
}

export function isQuestObjectiveMet(
  quest: IQuestDefinition,
  counted: number,
  countIngredient: TCountQuestIngredient,
): boolean {
  return questObjectiveProgress(quest, counted, countIngredient) >= questObjectiveTarget(quest.objective);
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

/** "slime" → "slimes": a mob type's name, lower-cased, for a count. */
function mobNoun(objective: Extract<TQuestObjective, { kind: "slay" }>): string {
  const names = objective.mob_type_ids.map((id) => getMobTypeDefinition(id).display_name.toLowerCase());
  const noun = names.length === 1 ? names[0]! : names.join(" or ");
  if (objective.count === 1) {
    return noun;
  }
  return noun.endsWith("s") ? noun : `${noun}s`;
}

/** What the ingredient asks for, by name: "Wheat", "any common fish". */
function ingredientNoun(ingredient: TCraftingIngredient): string {
  return isGroupIngredient(ingredient)
    ? getCraftingMaterialGroup(ingredient.group_id).display_name.replace(/ \(.*\)$/, "").replace(/^Any /, "any ")
    : getItemTypeDefinition(ingredient.item_type_id).display_name;
}

/** The objective in a few words: "Slay 6 slimes", "Bring 12 Wheat", "Clear a dungeon". */
export function describeQuestObjective(objective: TQuestObjective): string {
  switch (objective.kind) {
    case "slay":
      return `Slay ${objective.count === 1 ? "a" : objective.count} ${mobNoun(objective)}`;
    case "gather":
      return `Bring ${objective.ingredient.quantity} ${ingredientNoun(objective.ingredient)}`;
    case "clear_dungeon":
      return objective.count === 1
        ? "Clear a dungeon beyond a rift"
        : `Clear ${objective.count} ${plural(objective.count, "dungeon", "dungeons")} beyond the rifts`;
  }
}
