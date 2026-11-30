import type { IQuestDefinition } from "../QuestDefinition";

/** The farmer's second job: wool for the winter quilts. */
export const WOOL_FOR_WINTER_QUEST: IQuestDefinition = {
  quest_id: "wool_for_winter",
  display_name: "Wool for Winter",
  summary: "Bring the Farmer 6 wool for winter quilts.",
  giver: "village_farmer",
  objective: { kind: "gather", ingredient: { item_type_id: "wool", quantity: 6 } },
  rewards: {
    items: [
      { item_type_id: "patchwork_quilt", quantity: 1 },
      { item_type_id: "honey_cake", quantity: 2 },
    ],
  },
  repeatable: false,
  requires: ["harvest_help"],
  dialog: {
    ask: "Is there anything else the farm needs?",
    offer: [
      "Winter's coming, and the old quilts are more holes than quilt. I need wool, and our flock was scattered when the bear came.",
      "Sheep graze the grasslands — clip their fleece with shears and it grows back in time. Bring me six wool and you'll have a quilt of your own.",
    ],
    accepted: ["Shears are easy to make at a workbench: two stones and a stick. Be gentle with the sheep, now."],
    progress: ["Six wool, dear. Shear the sheep out on the grassland — they don't mind, truly."],
    turn_in: "I've brought the wool for your quilts.",
    complete: [
      "Soft as a cloud! There'll be warm beds in the village this winter.",
      "This quilt's the first I finished — take it, and a couple of honey cakes. Make yourself a cosy corner somewhere.",
    ],
  },
};
