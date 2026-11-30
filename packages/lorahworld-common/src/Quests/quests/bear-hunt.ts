import type { IQuestDefinition } from "../QuestDefinition";

/** The hunter's third job: the old bear that took the sheep. */
export const BEAR_HUNT_QUEST: IQuestDefinition = {
  quest_id: "bear_hunt",
  display_name: "The Old Bear",
  summary: "Bring down a bear for the Hunter.",
  giver: "village_hunter",
  objective: { kind: "slay", mob_type_ids: ["bear"], count: 1 },
  rewards: {
    items: [
      { item_type_id: "leather_tunic", quantity: 1 },
      { item_type_id: "roast_meat", quantity: 4 },
    ],
    experience: [{ tree_id: "swordsmanship", amount: 60 }],
  },
  repeatable: false,
  requires: ["slime_cull"],
  dialog: {
    ask: "How are the woods these days?",
    offer: [
      "Restless. There's a bear out there that's taken three sheep this month and nearly took the shepherd with them. They roam by day, bears, bold as you like.",
      "I'm too old to face one alone. Bring one down and I'll give you the tunic I had made for my own hunting days — and meat for the road.",
    ],
    accepted: ["Don't let it close with you. A bear hits like a falling tree. Keep your distance, and keep moving."],
    progress: ["No bear yet? They wander the woods and grasslands by day. Strike hard and keep out of reach of its claws."],
    turn_in: "The bear won't take any more of your sheep.",
    complete: [
      "You did it! The shepherd will want to shake your hand — he's still shaking himself.",
      "The tunic's tough leather, and the meat's from my own smokehouse. You're a better hunter than I ever was, {name}.",
    ],
  },
};
