// seer.ts — the sixth step: down off the terrace to Ilsa the seer by the
// rift, who tells of the world beyond it and the Demon King's castle, and
// blesses the new character on their way.

import type { ITutorialStepDefinition } from "./TutorialStep";

export const SEER_TUTORIAL_STEP: ITutorialStepDefinition = {
  step_id: "seer",
  title: "The seer's vision",
  instructions: [
    {
      keyboard: "Drop down off the terrace's east end and follow the road to the end of the valley.",
      touch: "Drop down off the terrace's east end and follow the road to the end of the valley.",
    },
    {
      keyboard: "Ilsa the seer waits beside the road, before the rift. Talk to her.",
      touch: "Ilsa the seer waits beside the road, before the rift. Talk to her.",
    },
  ],
  goal: { kind: "talk", npc_type_id: "seer_ilsa" },
  completion_message: "The rift flares violet at Ilsa's word: it will take you now.",
};
