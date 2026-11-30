// village-farmer.ts — the Farmer: wheat, wool and honey for the village.

import { buildQuestGiverDialog } from "@/Quests/quest-dialog";

export const VILLAGE_FARMER_DIALOG = buildQuestGiverDialog({
  greeting: ["Oh, hello, dear! Mind the furrows. Was there something you needed, or have you come to help?"],
  quests: ["harvest_help", "wool_for_winter", "honey_harvest"],
  topics: [
    {
      node_id: "farming_tips",
      ask: "How do I grow wheat?",
      lines: [
        "Till the ground with a hoe, sow your seeds, and wait. A little water close by and the rain on it make it grow faster.",
        "When it's gold and heavy, harvest it, and sow again. Breaking tall grass turns up seeds now and then, if you've none to start with.",
      ],
    },
  ],
});
