import type { IQuestDefinition } from "../QuestDefinition";

/** The elder's second charge: three more of the Demon King's strongholds. */
export const STRONGHOLDS_QUEST: IQuestDefinition = {
  quest_id: "strongholds",
  display_name: "The Demon King's Strongholds",
  summary: "Clear 3 more dungeons beyond the rifts, for the Village Elder.",
  giver: "village_elder",
  objective: { kind: "clear_dungeon", count: 3 },
  rewards: {
    items: [
      { item_type_id: "iron_boots", quantity: 1 },
      { item_type_id: "grimoire_wayfarers_blessing", quantity: 1 },
      { item_type_id: "greater_healing_potion", quantity: 2 },
    ],
  },
  repeatable: false,
  requires: ["rift_breaker"],
  dialog: {
    ask: "Is there more I can do against the Demon King?",
    offer: [
      "Every stronghold you break weakens his hold on this land. The old songs say that once his strongholds are conquered, the way to his own castle opens.",
      "Clear three more of them. When you return I will give you the last treasure this village has kept since the old heroes' day.",
    ],
    accepted: ["Go carefully, {name}. The deeper strongholds are crueller than the first."],
    progress: ["Three strongholds, {name}. Each one you break is a light against the dark."],
    turn_in: "Three more of the Demon King's strongholds are broken.",
    complete: [
      "Three more! The whole land will hear of this.",
      "This is the grimoire the old heroes left with us, a blessing for wayfarers, and boots of iron for the long road to his castle. Go and finish what they began.",
    ],
  },
};
