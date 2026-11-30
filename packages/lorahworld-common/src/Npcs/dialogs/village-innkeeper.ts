// village-innkeeper.ts — the Innkeeper of the village's tavern: fish and
// berries for the kitchen, and the news of the road.

import { buildQuestGiverDialog } from "@/Quests/quest-dialog";

export const VILLAGE_INNKEEPER_DIALOG = buildQuestGiverDialog({
  greeting: ["Come in, come in, out of the weather! Sit anywhere you like. Hungry? Thirsty? Looking for work? All three, by the look of you."],
  quests: ["fish_supper", "berry_picking"],
  topics: [
    {
      node_id: "news",
      ask: "What news from the road?",
      lines: [
        "Travellers say there are abandoned castles out in the wilds, crumbling on their hills — and chests still full inside them, if you're bold enough to look.",
        "And goblins have pitched camps in the green lowlands, and evil wizards keep totems in the bleak places. Give those a wide berth unless you're well armed.",
      ],
    },
    {
      node_id: "cooking",
      ask: "Can I cook my own meals?",
      lines: [
        "At any campfire! Raw meat roasts, fish grills, and with a bit of wheat and honey you can bake honey cakes fit for a king. Well — not the Demon King. He doesn't deserve cake.",
      ],
    },
  ],
});
