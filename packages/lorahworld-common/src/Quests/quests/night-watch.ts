import type { IQuestDefinition } from "../QuestDefinition";

/** The watch captain's first job: the skeletons walking at night. */
export const NIGHT_WATCH_QUEST: IQuestDefinition = {
  quest_id: "night_watch",
  display_name: "The Night Watch",
  summary: "Put 8 skeletons back to rest for the Watch Captain.",
  giver: "watch_captain",
  objective: { kind: "slay", mob_type_ids: ["skeleton"], count: 8 },
  rewards: {
    items: [
      { item_type_id: "iron_helmet", quantity: 1 },
      { item_type_id: "healing_potion", quantity: 2 },
    ],
    experience: [{ tree_id: "swordsmanship", amount: 80 }],
  },
  repeatable: false,
  dialog: {
    ask: "How goes the watch, Captain?",
    offer: [
      "Badly. Since the Demon King woke, the dead don't stay buried — skeletons walk the dark every night, and my watchmen are farmers with pitchforks.",
      "Put eight of them back to rest. Do that and you'll have a proper helmet from the armoury, and draughts to patch you up.",
    ],
    accepted: ["They come with the dark. Keep your back to a wall and your blade up."],
    progress: ["Eight skeletons, {name}. They rise wherever it's dark at night. My men are counting on you."],
    turn_in: "The skeletons are back in the ground, Captain.",
    complete: [
      "Eight of them! You've done more for this village in a few nights than my whole watch has all season.",
      "Here — the best helmet in the armoury, and two healing draughts. You've earned them.",
    ],
  },
};
