// potion-wiki-stats.ts
//
// What the wiki says about potions (`@lorahworld/common/Potions`): what a
// draught does — the status effects it lays with their strength and
// length, the health it mends over a moment, the mana it restores at once
// — the recipe it is brewed by and the experience brewing earns (the
// potions laying an effect are `status-effect-wiki-stats.ts`'). Read from the registries; nothing hard-coded.

import {
  getPotionDefinition,
  type IPotionDefinition,
  type PotionId,
} from "@lorahworld/common/Potions";
import {
  listCraftingRecipes,
  listRecipesMaking,
  type ICraftingRecipeDefinition,
} from "@lorahworld/common/Crafting";
import type { WikiStat } from "./wiki-stat-list";
import { formatNumber, formatSeconds } from "./stat-formatting";
import { describeStatusEffectGrants } from "./status-effect-wiki-stats";
import { CRAFTING_WIKI_HREF, describeCraftingIngredient } from "./crafting-wiki-stats";

/** Anchor id for a potion's entry on the crafting page: `potion-healing`. */
export function potionWikiAnchorId(potion_id: PotionId): string {
  return `potion-${potion_id}`;
}

export function potionWikiHref(potion_id: PotionId): string {
  return `${CRAFTING_WIKI_HREF}#${potionWikiAnchorId(potion_id)}`;
}

/** The recipe a potion is brewed by, or null. */
export function findPotionRecipe(potion: IPotionDefinition): ICraftingRecipeDefinition | null {
  return listRecipesMaking(potion.item_type_id)[0] ?? null;
}

/** What drinking a potion does: its effects, its healing, its mana. */
export function buildPotionWikiStats(potion_id: PotionId): WikiStat[] {
  const potion = getPotionDefinition(potion_id);
  const stats: WikiStat[] = [];
  if (potion.effects.length > 0) {
    stats.push({
      label: "Lays",
      value: describeStatusEffectGrants(potion.effects),
      hint: "On you as you drink it; drinking another while it lasts refreshes it. Your alchemy skills stretch the time",
    });
  }
  if (potion.heal) {
    stats.push(
      {
        label: "Restores",
        value: `${formatNumber(potion.heal.amount)} health`,
        hint: "Right click drinks one; it adds to any healing a meal already has going. Your alchemy skills make it more",
      },
      { label: "Over", value: formatSeconds(potion.heal.duration_seconds) },
    );
  }
  if (potion.restore_mana) {
    stats.push({
      label: "Restores mana",
      value: `${formatNumber(potion.restore_mana)} mana`,
      hint: "At once, up to your maximum. Your alchemy skills make it more",
    });
  }
  if (potion.effects.length === 0) {
    stats.push({
      label: "Never wasted",
      value: "Kept when it would do nothing",
      hint: "A healing draught is not drunk at full health, nor a mana draught at full mana",
    });
  }
  const recipe = findPotionRecipe(potion);
  if (recipe) {
    stats.push({
      label: "Brewed from",
      value: recipe.ingredients.map(describeCraftingIngredient).join(", "),
      hint: "At an alchemy table",
    });
  }
  return stats;
}

/** "10–25 per potion brewed": the experience the brewing recipes earn per craft. */
export function describeBrewingExperience(): string {
  const amounts: number[] = listCraftingRecipes().flatMap((recipe) =>
    recipe.category === "potions" && recipe.training ? [recipe.training.experience] : [],
  );
  if (amounts.length === 0) {
    return "Nothing yet";
  }
  const low: number = Math.min(...amounts);
  const high: number = Math.max(...amounts);
  return low === high
    ? `${formatNumber(low)} per potion brewed`
    : `${formatNumber(low)}–${formatNumber(high)} per potion brewed`;
}
