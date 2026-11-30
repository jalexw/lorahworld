import type { IQuestDefinition } from "../QuestDefinition";

/** The hunter's first job: the slimes oozing out of the dark at night. */
export const SLIME_CULL_QUEST: IQuestDefinition = {
  quest_id: "slime_cull",
  display_name: "Slime Trouble",
  summary: "Squash 6 slimes for the Hunter.",
  giver: "village_hunter",
  objective: { kind: "slay", mob_type_ids: ["slime"], count: 6 },
  rewards: {
    items: [
      { item_type_id: "arrow", quantity: 16 },
      { item_type_id: "roast_meat", quantity: 3 },
    ],
    experience: [{ tree_id: "archery", amount: 40 }],
  },
  repeatable: false,
  dialog: {
    ask: "Anything that needs hunting?",
    offer: [
      "Slimes. Every night since the rifts opened they ooze out of the dark and over the vegetable patches, and the morning finds the cabbages dissolved.",
      "Squash six of them for me and I'll make it worth your while — arrows, and a good roast besides.",
    ],
    accepted: ["Good. They come out after dusk, where it's darkest. Mind they don't swallow your boots."],
    progress: ["Still slimes about, {name}. Six squashed, that was the deal — dusk is when they creep out."],
    turn_in: "The slimes won't trouble your cabbages again.",
    complete: [
      "Six of them? Ha! The cabbages thank you, and so do I.",
      "Here — a quiver's worth of arrows and some roast meat. If you've the stomach for more, I've bigger game in mind.",
    ],
  },
};
