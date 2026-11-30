import type { IQuestDefinition } from "../QuestDefinition";

/** The hunter's second job: the goblins raiding the outlying farms. */
export const GOBLIN_RAIDERS_QUEST: IQuestDefinition = {
  quest_id: "goblin_raiders",
  display_name: "Goblin Raiders",
  summary: "Drive off the goblins: defeat 5 for the Hunter.",
  giver: "village_hunter",
  objective: { kind: "slay", mob_type_ids: ["goblin"], count: 5 },
  rewards: {
    items: [
      { item_type_id: "longbow", quantity: 1 },
      { item_type_id: "arrow", quantity: 24 },
    ],
    experience: [{ tree_id: "archery", amount: 80 }],
  },
  repeatable: false,
  requires: ["slime_cull"],
  dialog: {
    ask: "You said there was bigger game?",
    offer: [
      "Goblins. They've been raiding the outlying farms by night — chickens gone, fences kicked in, a haystack set alight just to watch it burn.",
      "They come out of the dark with the other monsters, and they keep camps out in the wilds. Defeat five of them and you can have my old longbow. It's earned its rest; maybe you'll put it back to work.",
    ],
    accepted: ["Watch their arrows — goblins shoot better than they've any right to. Bring a shield of trees between you."],
    progress: ["Five goblins, {name}. They prowl in the dark, and they've camps further out if you can't wait for nightfall."],
    turn_in: "The goblins have had their last raid on these farms.",
    complete: [
      "Five goblins! The farmers will sleep easier tonight.",
      "The longbow's yours, as promised, and arrows to feed it. Draw it all the way back — it'll carry further than you think.",
    ],
  },
};
