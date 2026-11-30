// village-hunter.ts — the Hunter: bounties on the monsters and beasts
// troubling the village.

import { buildQuestGiverDialog } from "@/Quests/quest-dialog";

export const VILLAGE_HUNTER_DIALOG = buildQuestGiverDialog({
  greeting: ["Keep your voice down — you'll scare off every deer from here to the hills. What is it?"],
  quests: ["slime_cull", "goblin_raiders", "bear_hunt"],
  topics: [
    {
      node_id: "hunting_tips",
      ask: "Any advice for a hunter?",
      lines: [
        "Deer and rabbits by day, monsters by night — that's the way of it since the rifts came. The dark breeds them, so carry a torch and build where there's light.",
        "Draw your bow all the way before you loose, and mind your arrows: a miss lands somewhere, and you can pick it up again.",
      ],
    },
  ],
});
