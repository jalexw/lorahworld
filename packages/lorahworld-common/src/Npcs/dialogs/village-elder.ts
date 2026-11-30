// village-elder.ts — the Village Elder, by the well or the fountain in
// every village's square: the Demon King's strongholds behind the rifts,
// and why the rifts never open in the village.

import { buildQuestGiverDialog } from "@/Quests/quest-dialog";

export const VILLAGE_ELDER_DIALOG = buildQuestGiverDialog({
  greeting: [
    "Welcome, {name}. You have the look of someone who has walked a long road — and the look of someone who is not finished walking it.",
  ],
  quests: ["rift_breaker", "strongholds"],
  topics: [
    {
      node_id: "about_village",
      ask: "Tell me about this village.",
      lines: [
        "We are farmers and herders, mostly, and a few old soldiers. The village has stood here since before my grandmother's grandmother, and its old stones keep the rifts away: no rift has ever torn open inside it.",
        "Rest here when the road is hard. The hunter, the farmer, the innkeeper and the watch captain will all find work for willing hands.",
      ],
    },
    {
      node_id: "about_demon_king",
      ask: "What do you know of the Demon King?",
      lines: [
        "Malzareth. He slept for a hundred years under the seal the old heroes laid on him, and this spring the seal broke. Now his rifts tear open across the land, and his monsters walk the night.",
        "Each rift leads to one of his strongholds. Break enough of them and, the songs say, the way to his own castle opens.",
      ],
    },
  ],
});
