// wren.ts — Wren, the vale's scout: the first face a new character sees,
// in the arrival meadow. She found them there at dawn, where a rift had
// flickered shut, and sends them on to the Elder (finishing `wake`).

import type { IDialogDefinition } from "../dialog/DialogDefinition";

export const WREN_DIALOG: IDialogDefinition = {
  entries: [
    { node: "greet", when: { kind: "tutorial_step", step_ids: ["wake"] } },
    { node: "to_elder", when: { kind: "tutorial_step", step_ids: ["elder"] } },
    { node: "on_your_way", when: { kind: "tutorial_step", step_ids: ["jump", "arm", "fight"] } },
    { node: "farewell", when: { kind: "tutorial_step", step_ids: ["seer", "rift"] } },
    { node: "idle" },
  ],
  nodes: {
    greet: {
      lines: [
        "Oh! You're awake — thank the stars. I found you lying here in the meadow at first light, right where a rift flickered shut last night.",
        "Nothing walks out of a rift but the Demon King's monsters. Nothing… until you.",
      ],
      choices: [
        { text: "Where am I?", next: "where" },
        { text: "A rift? The Demon King?", next: "rift" },
        { text: "I'm fine. What should I do?", next: "next_steps" },
      ],
    },
    where: {
      lines: [
        "Hollowmere — a hidden vale, ringed by crags so high the Demon King's beasts have never found a way in. Not yet, anyway.",
        "I'm Wren. I keep watch from the ridges.",
      ],
      choices: [
        { text: "Tell me about the rift.", next: "rift" },
        { text: "What should I do?", next: "next_steps" },
      ],
    },
    rift: {
      lines: [
        "Tears in the world. They began opening the night the Demon King woke in his castle, and his monsters pour through them — goblins, skeletons, worse.",
        "But you came through one, and you're no monster. Elder Maren will want to hear of that.",
      ],
      choices: [{ text: "Where do I find the Elder?", next: "next_steps" }],
    },
    next_steps: {
      lines: [
        "Elder Maren is in the village square, by the fountain. Follow the dirt road east, past the pond — you can't miss it.",
        "Go on. I'll keep watch.",
      ],
      choices: [
        {
          text: "I'll go to the Elder.",
          next: null,
          actions: [{ kind: "finish_tutorial_step", step_id: "wake" }],
        },
      ],
    },
    to_elder: {
      lines: ["The Elder's by the fountain in the village square — east along the road. Go on, she's waiting!"],
      choices: [{ text: "On my way.", next: null }],
    },
    on_your_way: {
      lines: [
        "Off to Captain Brannoc's armoury? It's up on the terrace past the windmill. Mind the steps — you'll have to jump them.",
      ],
      choices: [{ text: "Thanks, Wren.", next: null }],
    },
    farewell: {
      lines: [
        "I hear you knocked the stuffing out of Brannoc's dummies! Ilsa waits by the rift at the end of the valley.",
        "When you're out there… give the Demon King one from me.",
      ],
      choices: [{ text: "I will.", next: null }],
    },
    idle: {
      lines: ["Quiet on the ridges today. Quiet's good."],
      choices: [{ text: "Farewell.", next: null }],
    },
  },
};
