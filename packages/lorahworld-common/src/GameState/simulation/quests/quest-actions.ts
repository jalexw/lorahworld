// quest-actions.ts
//
// What a quest giver's replies do (see @/Npcs' `start_quest`,
// `complete_quest`, `abandon_quest`): take a quest on while it is on offer,
// hand it in once its objective is met — a gathering quest's items are
// taken (backpack first), its items paid into the pockets (whatever does
// not fit dropped at the player's feet) and its experience into its trees
// —, or give it up. Each changes the player's quest log and says so in
// their chat; anything asked out of turn does nothing.

import type { QuestId } from "@/Quests/QuestId";
import type { IQuestDefinition } from "@/Quests/QuestDefinition";
import { getQuestDefinition } from "@/Quests/registry";
import { getQuestStatus } from "@/Quests/quest-status";
import { describeQuestObjective } from "@/Quests/quest-objectives";
import { withQuestAbandoned, withQuestCompleted, withQuestStarted } from "@/Quests/quest-log-changes";
import { takeIngredientFromSlots } from "@/Crafting/crafting-ingredients";
import { addItemToInventory } from "@/Inventory/inventory-slots";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import { getSkillTreeDefinition } from "@/SkillTrees/skill-registry";
import { grantSkillExperience } from "../apply-skill-actions";
import { spawnDroppedItem } from "../dropped-items";
import isPlayerAlive from "../../isPlayerAlive";
import { playerQuestIngredientCounter, playerQuestLog, setPlayerQuestLog } from "./player-quests";
import type { IQuestSimulationOpts } from "./quest-simulation-opts";

function statusFor(opts: IQuestSimulationOpts, uid: string, quest_id: QuestId) {
  return getQuestStatus(
    playerQuestLog(opts.state, uid),
    quest_id,
    playerQuestIngredientCounter(opts.state, uid),
  );
}

function tell(opts: IQuestSimulationOpts, uid: string, message: string): void {
  opts.logQuest({ kind: "questMessage", uid, message });
}

/** "Arrow ×16, Roast Meat ×3 and 40 Archery experience". */
export function describeQuestRewards(quest: IQuestDefinition): string {
  const parts: string[] = [
    ...quest.rewards.items.map(
      ({ item_type_id, quantity }) =>
        `${getItemTypeDefinition(item_type_id).display_name}${quantity > 1 ? ` ×${quantity}` : ""}`,
    ),
    ...(quest.rewards.experience ?? []).map(
      ({ tree_id, amount }) => `${amount} ${getSkillTreeDefinition(tree_id).display_name} experience`,
    ),
  ];
  return parts.length <= 1 ? (parts[0] ?? "") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

/** Take a quest on. Returns whether it was taken. */
export function startPlayerQuest(opts: IQuestSimulationOpts, uid: string, quest_id: QuestId): boolean {
  if (!opts.state.users.includes(uid) || statusFor(opts, uid, quest_id) !== "available") {
    return false;
  }
  const quest = getQuestDefinition(quest_id);
  setPlayerQuestLog(opts.state, uid, withQuestStarted(playerQuestLog(opts.state, uid), quest_id));
  opts.logQuest({ kind: "questLogUpdated", uid });
  tell(opts, uid, `Quest accepted: ${quest.display_name} — ${describeQuestObjective(quest.objective)}.`);
  return true;
}

/** Give a quest up. Returns whether it was given up. */
export function abandonPlayerQuest(opts: IQuestSimulationOpts, uid: string, quest_id: QuestId): boolean {
  const log = playerQuestLog(opts.state, uid);
  const after = withQuestAbandoned(log, quest_id);
  if (after === log) {
    return false;
  }
  setPlayerQuestLog(opts.state, uid, after);
  opts.logQuest({ kind: "questLogUpdated", uid });
  tell(opts, uid, `Quest abandoned: ${getQuestDefinition(quest_id).display_name}.`);
  return true;
}

/** Pay a quest's rewards: items into the pockets (the rest at their feet), experience into the trees. */
function payRewards(opts: IQuestSimulationOpts, uid: string, quest: IQuestDefinition): void {
  const { state } = opts;
  const inventory = state.player_inventories[uid];
  const position = state.player_positions[uid]?.position;
  for (const { item_type_id, quantity } of quest.rewards.items) {
    let remaining: number = quantity;
    if (inventory) {
      const added = addItemToInventory(inventory.slots, item_type_id, quantity);
      inventory.slots = added.slots;
      remaining = added.remaining;
    }
    if (remaining > 0 && position && isPlayerAlive(state, uid)) {
      spawnDroppedItem(
        {
          state,
          config: opts.config,
          logger: opts.logger,
          livingPlayers: [],
          log: opts.logInventory,
        },
        {
          item_type_id,
          quantity: remaining,
          position: [position[0], position[1] + 1, position[2]],
          velocity: [0, 2, 0],
          origin: "loot",
        },
      );
    }
  }
  opts.logInventory({ kind: "inventoryUpdated", uid });
  for (const { tree_id, amount } of quest.rewards.experience ?? []) {
    grantSkillExperience({ state, config: opts.config, log: opts.logCombat }, uid, tree_id, amount);
  }
}

/** Hand a quest in. Returns whether it was handed in. */
export function completePlayerQuest(opts: IQuestSimulationOpts, uid: string, quest_id: QuestId): boolean {
  const { state } = opts;
  if (!state.users.includes(uid) || statusFor(opts, uid, quest_id) !== "ready") {
    return false;
  }
  const quest = getQuestDefinition(quest_id);
  if (quest.objective.kind === "gather") {
    const inventory = state.player_inventories[uid];
    const taken = inventory
      ? takeIngredientFromSlots(inventory.slots, quest.objective.ingredient, quest.objective.ingredient.quantity)
      : null;
    if (!inventory || !taken) {
      return false;
    }
    inventory.slots = taken;
  }
  setPlayerQuestLog(state, uid, withQuestCompleted(playerQuestLog(state, uid), quest_id));
  payRewards(opts, uid, quest);
  opts.logQuest({ kind: "questLogUpdated", uid });
  tell(opts, uid, `Quest complete: ${quest.display_name}! You receive ${describeQuestRewards(quest)}.`);
  opts.logger.verbose(`Player '${uid}' completed the quest '${quest_id}'.`);
  return true;
}
