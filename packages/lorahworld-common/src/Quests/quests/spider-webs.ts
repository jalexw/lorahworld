import type { IQuestDefinition } from "../QuestDefinition";

/** The watch captain's second job: the cave spiders creeping closer. */
export const SPIDER_WEBS_QUEST: IQuestDefinition = {
  quest_id: "spider_webs",
  display_name: "Webs in the Dark",
  summary: "Slay 6 cave spiders for the Watch Captain.",
  giver: "watch_captain",
  objective: { kind: "slay", mob_type_ids: ["cave_spider"], count: 6 },
  rewards: {
    items: [
      { item_type_id: "iron_greaves", quantity: 1 },
      { item_type_id: "greater_healing_potion", quantity: 1 },
    ],
    experience: [{ tree_id: "swordsmanship", amount: 100 }],
  },
  repeatable: false,
  requires: ["night_watch"],
  dialog: {
    ask: "Is there more trouble, Captain?",
    offer: [
      "Spiders. Cave spiders, as big as dogs, creeping up out of the deep places at night. One of my watchmen woke with webs round his ankles.",
      "Slay six of them and the armoury's greaves are yours, and a strong healing draught. I'd go myself, but somebody has to keep the gate.",
    ],
    accepted: ["They lurk where it's dark — caves, hollows, the deep places. Watch for the glint of their eyes."],
    progress: ["Six cave spiders, {name}. Down in the dark places, where the light doesn't reach."],
    turn_in: "The spiders won't be creeping up to your gate again.",
    complete: ["Six of the brutes! The village owes you its sleep, {name}. The greaves and the draught — take them, with my thanks."],
  },
};
