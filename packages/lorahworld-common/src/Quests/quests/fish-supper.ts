import type { IQuestDefinition } from "../QuestDefinition";

/** The innkeeper's standing order: fish for the supper table. */
export const FISH_SUPPER_QUEST: IQuestDefinition = {
  quest_id: "fish_supper",
  display_name: "Fish Supper",
  summary: "Bring the Innkeeper 5 fish (any common fish).",
  giver: "village_innkeeper",
  objective: { kind: "gather", ingredient: { group_id: "raw_fish", quantity: 5 } },
  rewards: {
    items: [
      { item_type_id: "mushroom_stew", quantity: 2 },
      { item_type_id: "mana_potion", quantity: 1 },
    ],
    experience: [{ tree_id: "fishing", amount: 40 }],
  },
  repeatable: true,
  dialog: {
    ask: "Is the kitchen short of anything?",
    offer: [
      "Fish! Friday's fish supper and not a fin in the larder. Half the regulars came here for my fish pie, and I won't have them going without.",
      "Bring me five fish — perch, trout, bass or salmon, I'm not fussy — and you'll eat well tonight. I'll take more whenever you've a good catch.",
    ],
    accepted: ["Cast where the water's open and wait for the float to bob. Patience is the whole secret of it."],
    progress: ["Five fish, any of the common sort. The fish bite quicker in the rain, they say."],
    turn_in: "Here's fish for your supper.",
    complete: ["Fresh as the morning! Here — a bowl of stew to warm you, and a draught to steady the mind. Same again any time."],
  },
};
