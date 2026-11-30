// QuestDefinition.ts
//
// One quest, as data: who gives it (an NPC type — the same quest is given
// by that villager in every village), what it asks (one objective), what
// it pays, whether it can be taken again, which quests must be done first,
// and the words the giver's dialog says about it at each turn (offering
// it, accepting, asking after it, taking it back). The giver's dialog
// nodes are built from these (`quest-dialog.ts`); the server credits the
// objective (`GameState/simulation/quests/`); the HUD and the wiki read the
// rest.

import type { MobTypeId } from "@/Combat/MobTypeDefinition";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { SkillTreeId } from "@/SkillTrees/SkillTreeId";
import type { TCraftingIngredient } from "@/Crafting/CraftingRecipeDefinition";
import type { NpcTypeId } from "@/Npcs/NpcTypeId";
import type { QuestId } from "./QuestId";

/** What a quest asks of the player. */
export type TQuestObjective =
  /** Land the killing blow on `count` mobs of these types. */
  | { readonly kind: "slay"; readonly mob_type_ids: readonly MobTypeId[]; readonly count: number }
  /**
   * Bring as many items as the ingredient's quantity that it accepts (one
   * item, or any of a material group's) back to the giver, who takes them.
   */
  | { readonly kind: "gather"; readonly ingredient: TCraftingIngredient }
  /** Be in a dungeon (any) when its objective is met, `count` times. */
  | { readonly kind: "clear_dungeon"; readonly count: number };

export type TQuestObjectiveKind = TQuestObjective["kind"];

/** Items a quest pays (in full, not topped up). */
export interface IQuestItemReward {
  readonly item_type_id: ItemTypeId;
  readonly quantity: number;
}

/** Experience a quest pays into one of the player's skill trees. */
export interface IQuestExperienceReward {
  readonly tree_id: SkillTreeId;
  readonly amount: number;
}

export interface IQuestRewards {
  readonly items: readonly IQuestItemReward[];
  readonly experience?: readonly IQuestExperienceReward[];
}

/** What the giver says about the quest at each turn of it. */
export interface IQuestDialogText {
  /** The player's reply that asks about it while it is on offer. */
  readonly ask: string;
  /** The giver describing the job (a paragraph each). */
  readonly offer: readonly string[];
  /** The giver once it is taken on. */
  readonly accepted: readonly string[];
  /** The giver asked after it before it is done. */
  readonly progress: readonly string[];
  /** The player's reply that hands it in once it is done. */
  readonly turn_in: string;
  /** The giver taking it back and paying up. */
  readonly complete: readonly string[];
}

export interface IQuestDefinition {
  readonly quest_id: QuestId;
  /** "Slime Trouble". */
  readonly display_name: string;
  /** One line for the quest tracker and the wiki: what to do and for whom. */
  readonly summary: string;
  readonly giver: NpcTypeId;
  readonly objective: TQuestObjective;
  readonly rewards: IQuestRewards;
  /** Whether it can be taken again once handed in. */
  readonly repeatable: boolean;
  /** Quests that must have been handed in before this one is offered. */
  readonly requires?: readonly QuestId[];
  readonly dialog: IQuestDialogText;
}
