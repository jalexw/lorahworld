// watch-captain.ts — the Watch Captain at the village's watchtower or gate:
// the undead and the spiders that come with the dark.

import { buildQuestGiverDialog } from "@/Quests/quest-dialog";

export const WATCH_CAPTAIN_DIALOG = buildQuestGiverDialog({
  greeting: ["Halt — ah, a traveller. Forgive me. These are anxious nights, and I've too few watchmen and too many monsters. Speak your business."],
  quests: ["night_watch", "spider_webs"],
  topics: [
    {
      node_id: "about_watch",
      ask: "What does the watch do?",
      lines: [
        "We keep the lamps lit and an eye on the dark. The monsters come with the night — slimes, imps, goblins, the walking dead — and they fade with the dawn, mostly.",
        "If you're caught out at night, find a light, or make one. A torch on a stick has saved more lives than any sword.",
      ],
    },
  ],
});
