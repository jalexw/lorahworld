// seer-ilsa.ts — Ilsa the seer, by the chapel at the valley's end where
// the rift stands: she tells of the wide world beyond, the rifts to the
// Demon King's strongholds and the one that will open onto his castle,
// warns that nothing of the vale goes through, and blesses the new
// character on their way (finishing `seer`: the rift will take them).

import type { IDialogDefinition } from "../dialog/DialogDefinition";

export const SEER_ILSA_DIALOG: IDialogDefinition = {
  entries: [
    {
      node: "not_yet",
      when: { kind: "tutorial_step", step_ids: ["wake", "elder", "jump", "arm", "fight"] },
    },
    { node: "vision", when: { kind: "tutorial_step", step_ids: ["seer"] } },
    { node: "go", when: { kind: "tutorial_step", step_ids: ["rift"] } },
    { node: "idle" },
  ],
  nodes: {
    not_yet: {
      lines: [
        "Ah… the one from my dreams. But not yet — not yet. The rift is not ready for you, nor you for it.",
        "Finish what the vale asks of you, and come back to me.",
      ],
      choices: [{ text: "I will.", next: null }],
    },
    vision: {
      lines: [
        "I have dreamt of you every night for seven years, {name}. A figure stepping out of the dark unharmed… and back into it, carrying a light the Demon King fears.",
        "Brannoc says you can fight. Good. You will need to.",
      ],
      choices: [
        { text: "What lies beyond the rift?", next: "beyond" },
        { text: "How do I find the Demon King?", next: "castle" },
        { text: "Will my gear come with me?", next: "fresh" },
      ],
    },
    beyond: {
      lines: [
        "The wide world: forests and plains, deserts, snowfields, seas. Villages still stand there, and fields still grow — for now.",
        "His rifts open everywhere. You will know them: arches of black stone, swirling with violet light.",
      ],
      choices: [
        { text: "How do I find the Demon King?", next: "castle" },
        { text: "Will my gear come with me?", next: "fresh" },
      ],
    },
    castle: {
      lines: [
        "Out there, rifts open at random, and each leads to one of his strongholds — a crypt, the catacombs, a barrow, a spider warren, a forge of golems. Clear them, and you will grow strong.",
        "Conquer every one of them, and the rifts will open for you onto the Demon King's Castle itself: a moat, a drawbridge, ramparts — and his throne room. That is where this ends.",
      ],
      choices: [
        { text: "Will my gear come with me?", next: "fresh" },
        { text: "I'm ready.", next: "blessing" },
      ],
    },
    fresh: {
      lines: [
        "No. The rift takes only you. All you carry here stays behind, and the training too — the crossing wipes it from the body. You will arrive with empty hands, and only your wits and your will.",
        "Gather wood, build, hunt, grow strong. That is how every hero begins.",
      ],
      choices: [
        { text: "How do I find the Demon King?", next: "castle" },
        { text: "I'm ready.", next: "blessing" },
      ],
    },
    blessing: {
      lines: [
        "Then kneel, and take my blessing.",
        "Go through the rift, {name}. Grow strong. Find his castle. And when you stand before the Demon King's throne — end him.",
      ],
      choices: [
        {
          text: "I will conquer the Demon King.",
          next: "go",
          actions: [{ kind: "finish_tutorial_step", step_id: "seer" }],
        },
      ],
    },
    go: {
      lines: ["The rift is open to you now. Step through it — and may the light go with you."],
      choices: [{ text: "Farewell, Ilsa.", next: null }],
    },
    idle: {
      lines: ["The stars are quiet tonight. That is never a good sign."],
      choices: [{ text: "Farewell.", next: null }],
    },
  },
};
