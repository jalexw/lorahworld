import type { IQuestDefinition } from "../QuestDefinition";

/** The elder's first charge: clear a dungeon behind one of the rifts. */
export const RIFT_BREAKER_QUEST: IQuestDefinition = {
  quest_id: "rift_breaker",
  display_name: "Into the Rift",
  summary: "Step through a rift and clear the dungeon beyond, for the Village Elder.",
  giver: "village_elder",
  objective: { kind: "clear_dungeon", count: 1 },
  rewards: {
    items: [
      { item_type_id: "iron_cuirass", quantity: 1 },
      { item_type_id: "greater_healing_potion", quantity: 2 },
    ],
  },
  repeatable: false,
  dialog: {
    ask: "What can I do for the village?",
    offer: [
      "The rifts. They tear open out of nowhere — crimson arches of rift stone humming in the fields — and behind each one is a stronghold of the Demon King's, full of his monsters.",
      "We are only villagers, but you... you walked out of a rift unharmed, they say. Step through one and clear what you find beyond. Show us it can be done.",
    ],
    accepted: [
      "Rifts open out in the wilds, never within the village — the old stones keep them out. Watch for one, step through, and slay what guards it until the way back opens.",
    ],
    progress: ["Have you found a rift yet? They open out in the wilds, and don't stay open long. Be ready when one does."],
    turn_in: "I went through a rift and cleared the dungeon beyond.",
    complete: [
      "You came back! And the stronghold beyond is broken? Then there is hope for us yet.",
      "Take this cuirass — it hung in the hall for forty years waiting for someone worthy — and these draughts. There are more rifts, {name}. There will always be more, until the Demon King falls.",
    ],
  },
};
