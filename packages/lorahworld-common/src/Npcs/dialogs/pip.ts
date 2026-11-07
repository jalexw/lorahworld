// pip.ts — Pip, a village child by the pond in the meadow, all questions
// about rifts and the Demon King. No step hangs on them.

import type { IDialogDefinition } from "../dialog/DialogDefinition";

export const PIP_DIALOG: IDialogDefinition = {
  entries: [
    { node: "send_off", when: { kind: "tutorial_step", step_ids: ["seer", "rift"] } },
    { node: "greet" },
  ],
  nodes: {
    greet: {
      lines: ["Are you the hero? Wren says you fell out of a rift! Did it hurt? Was it scary?"],
      choices: [
        { text: "A little scary.", next: "demon_king" },
        { text: "I don't remember.", next: "demon_king" },
      ],
    },
    demon_king: {
      lines: ["My da says the Demon King is ten feet tall, with horns like a ram and eyes like coals. Is that true?"],
      choices: [
        { text: "Taller, I bet.", next: "brave" },
        { text: "I'll find out.", next: "brave" },
      ],
    },
    brave: {
      lines: ["When I grow up I'm going to fight monsters too! Mam says I have to learn to swim first, though."],
      choices: [{ text: "Good plan.", next: null }],
    },
    send_off: {
      lines: [
        "You're going through the rift? Really really?",
        "If you see the Demon King, poke him in the eye for me!",
      ],
      choices: [{ text: "I'll do better than that.", next: null }],
    },
  },
};
