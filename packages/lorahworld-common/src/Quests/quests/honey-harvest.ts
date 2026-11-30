import type { IQuestDefinition } from "../QuestDefinition";

/** The farmer's standing order: honey, whenever there is any. */
export const HONEY_HARVEST_QUEST: IQuestDefinition = {
  quest_id: "honey_harvest",
  display_name: "A Taste of Honey",
  summary: "Bring the Farmer 4 honey (she always wants more).",
  giver: "village_farmer",
  objective: { kind: "gather", ingredient: { item_type_id: "honey", quantity: 4 } },
  rewards: {
    items: [
      { item_type_id: "honey_cake", quantity: 2 },
      { item_type_id: "healing_potion", quantity: 1 },
    ],
  },
  repeatable: true,
  dialog: {
    ask: "Do you need any honey?",
    offer: [
      "Always! Honey sweetens the cakes, soothes a sore throat and keeps all winter. The village never has enough of it.",
      "Bring me four pots of honey — from hives in the gardens, or wild ones hanging in the trees — and I'll trade you honey cakes and a healing draught. Any time you like.",
    ],
    accepted: ["A hive's ready when it's full and glowing. Mind the bees!"],
    progress: ["Four pots of honey, whenever you have them. Wild hives hang in the trees if you look up."],
    turn_in: "I've brought you honey.",
    complete: ["Sweet as anything! Here, honey cakes, and a healing draught for when the road's rough. Come back whenever you've more."],
  },
};
