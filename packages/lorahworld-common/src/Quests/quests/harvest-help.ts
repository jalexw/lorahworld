import type { IQuestDefinition } from "../QuestDefinition";

/** The farmer's first job: wheat for the mill. */
export const HARVEST_HELP_QUEST: IQuestDefinition = {
  quest_id: "harvest_help",
  display_name: "Harvest Help",
  summary: "Bring the Farmer 12 wheat.",
  giver: "village_farmer",
  objective: { kind: "gather", ingredient: { item_type_id: "wheat", quantity: 12 } },
  rewards: {
    items: [
      { item_type_id: "bread", quantity: 4 },
      { item_type_id: "pumpkin_pie", quantity: 1 },
    ],
    experience: [{ tree_id: "botany", amount: 50 }],
  },
  repeatable: false,
  dialog: {
    ask: "Can I lend a hand in the fields?",
    offer: [
      "Bless you, I could use every hand there is. My boy's gone off to fight the Demon King's monsters, and the wheat won't wait for him.",
      "Bring me twelve sheaves of wheat for the mill. Harvest it ripe from any field — mine, yours, wherever it grows golden — and I'll bake you something for your trouble.",
    ],
    accepted: [
      "Wheat's ripe when it's gold and heavy. Break it, or right click it to harvest — and sow the seeds again after, there's a dear.",
    ],
    progress: ["Twelve sheaves of wheat, love. Ripe and golden. The fields round the village are full of it."],
    turn_in: "Here's your wheat — twelve sheaves.",
    complete: [
      "Oh, lovely and golden! The mill will be turning by supper.",
      "Here's bread from yesterday's baking, and a pumpkin pie I was saving for a special occasion. I reckon this is one.",
    ],
  },
};
