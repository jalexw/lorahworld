// apply-craft-item.ts
//
// Crafting in the live game state: the discrete `craftItem` input crafts a
// recipe up to its count (`Crafting/craft-recipe.ts` — the station within
// reach of the crafter, every ingredient carried, room for the output),
// writes the new inventory and logs `inventoryUpdated` for the owner; a
// recipe with `training` (a brew) earns its tree experience per craft
// (`skillsUpdated`), and a potion may come out twice over (the alchemy
// tree's extra potion chance, rolled per craft). Malformed requests throw
// (the socket layer already validated the wire schema); one that cannot
// make a single craft — the dead, the station out of reach, an
// ingredient short, no room — is ignored and changes nothing.

import type { CraftItemRequest } from "@/SocketEvents/CraftItemRequest";
import { getCraftingRecipe } from "@/Crafting/recipe-registry";
import { findCraftingStationsInReach } from "@/Crafting/crafting-reach";
import { craftRecipe, type ICraftRecipeResult } from "@/Crafting/craft-recipe";
import { getWorldBlock } from "@/Blocks/WorldBlockData";
import { isPotionItemType } from "@/Inventory/potion-item-types";
import { resolveAlchemyModifiers } from "@/Potions/alchemy-modifiers";
import isValidUuid from "@/isValidUuid";
import isPlayerAlive from "../isPlayerAlive";
import type { ILorahworldServerGameState } from "../game-state-schema";
import type { IDroppedItemSimulationOpts } from "./dropped-items";
import type { TCombatLogEntry } from "@/Combat/CombatLogEntry";
import { getPlayerSkillsForCombat } from "./combat-simulation-opts";
import { grantSkillExperience } from "./apply-skill-actions";

/** What the craft step needs: the inventory log, plus the combat log for experience. */
export interface ICraftingSimulationOpts extends IDroppedItemSimulationOpts {
  /** Records a brew's `skillsUpdated`. */
  logCombat: (entry: TCombatLogEntry) => void;
  /** Uniform [0, 1) source for the extra potion; injectable so tests can pin it. */
  random?: () => number;
}

/** The stations within reach of a player standing in the world. */
export function findPlayerCraftingStations(
  state: ILorahworldServerGameState,
  uid: string,
): ReturnType<typeof findCraftingStationsInReach> {
  const movement = state.player_positions[uid];
  if (!movement) {
    return [];
  }
  return findCraftingStationsInReach(
    movement.position,
    (cell) => getWorldBlock(state.blocks, cell)?.block_type,
  );
}

export function resolveCraftItem(
  opts: ICraftingSimulationOpts,
  request: CraftItemRequest,
): ICraftRecipeResult | null {
  const { state } = opts;
  if (request.type !== "craftItem") {
    throw new TypeError("Invalid request instance for crafting! type !== 'craftItem'");
  }
  if (!isValidUuid(request.uid)) {
    throw new TypeError("Invalid user ID for crafting!");
  }
  const uid: string = request.uid;
  if (!isPlayerAlive(state, uid)) {
    return null;
  }
  const inventory = state.player_inventories[uid];
  if (!inventory) {
    return null;
  }
  const recipe = getCraftingRecipe(request.recipe_id);
  const skills = getPlayerSkillsForCombat(state, uid);
  const result: ICraftRecipeResult = craftRecipe(inventory.slots, recipe, request.count, {
    stations: findPlayerCraftingStations(state, uid),
    extra_output_chance: isPotionItemType(recipe.output.item_type_id)
      ? resolveAlchemyModifiers(skills).extra_potion_chance
      : 0,
    ...(opts.random ? { random: opts.random } : {}),
  });
  if (result.crafted === 0) {
    return result;
  }
  inventory.slots = result.slots;
  opts.log({ kind: "inventoryUpdated", uid });
  if (recipe.training) {
    grantSkillExperience(
      { state, config: opts.config, log: opts.logCombat },
      uid,
      recipe.training.tree_id,
      recipe.training.experience * result.crafted,
    );
  }
  return result;
}
