// elder.ts — the second step: follow the road into the village and hear
// Elder Maren out by the fountain — the Demon King, his rifts, and the
// prophecy of the one who walks out of a rift.

import type { ITutorialStepDefinition } from "./TutorialStep";

export const ELDER_TUTORIAL_STEP: ITutorialStepDefinition = {
  step_id: "elder",
  title: "The Elder of Hollowmere",
  instructions: [
    {
      keyboard: "Follow the dirt road east into the village and talk to Elder Maren, by the fountain in its square.",
      touch: "Follow the dirt road east into the village and talk to Elder Maren, by the fountain in its square.",
    },
    {
      keyboard: "A gold ! floats over whoever has something for you — but the villagers are glad of a chat, too.",
      touch: "A gold ! floats over whoever has something for you — but the villagers are glad of a chat, too.",
    },
  ],
  goal: { kind: "talk", npc_type_id: "elder_maren" },
  completion_message:
    "Your quest has begun: arm yourself, learn to fight — then go out into the world and conquer the Demon King.",
};
