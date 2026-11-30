import type { IQuestDefinition } from "../QuestDefinition";

/** The innkeeper's other standing order: berries for the tarts. */
export const BERRY_PICKING_QUEST: IQuestDefinition = {
  quest_id: "berry_picking",
  display_name: "Berries for the Tarts",
  summary: "Bring the Innkeeper 10 berries.",
  giver: "village_innkeeper",
  objective: { kind: "gather", ingredient: { item_type_id: "berries", quantity: 10 } },
  rewards: {
    items: [{ item_type_id: "berry_tart", quantity: 3 }],
  },
  repeatable: true,
  dialog: {
    ask: "Could I fetch you anything for the kitchen?",
    offer: [
      "Berries, if you're passing the bushes. My berry tarts are famous three villages over, and they go faster than I can bake them.",
      "Ten berries makes a batch. Bring them and the first three tarts are yours.",
    ],
    accepted: ["Berry bushes grow wild almost everywhere — look for the red dots among the leaves."],
    progress: ["Ten berries for a batch of tarts. The bushes grow all over."],
    turn_in: "Here are berries for your tarts.",
    complete: ["Plump and ripe! Three tarts, fresh from the oven, just as promised. Come back when you've found more."],
  },
};
