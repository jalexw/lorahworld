// elder-maren.ts — Elder Maren, by the fountain in the village square:
// she tells the new character of the Demon King, the broken seal, his
// rifts and the seer's prophecy of the one who walks out of a rift — and
// sends them up to the armoury once they swear to face him (finishing
// `elder`, and `wake` with it for anyone who walked past Wren).

import type { IDialogDefinition, TDialogAction } from "../dialog/DialogDefinition";

const SWEAR: readonly TDialogAction[] = [{ kind: "finish_tutorial_step", step_id: "elder" }];

export const ELDER_MAREN_DIALOG: IDialogDefinition = {
  entries: [
    { node: "greet", when: { kind: "tutorial_step", step_ids: ["wake", "elder"] } },
    { node: "go_to_brannoc", when: { kind: "tutorial_step", step_ids: ["jump", "arm"] } },
    { node: "training", when: { kind: "tutorial_step", step_ids: ["fight"] } },
    { node: "remembered", when: { kind: "tutorial_step", step_ids: ["seer", "rift"] } },
    { node: "idle" },
  ],
  nodes: {
    greet: {
      lines: [
        "So — you are the one who walked out of the rift. Welcome to Hollowmere, {name}.",
        "Sit with me a moment. There is much to tell, and little time to tell it.",
      ],
      choices: [
        { text: "Who is the Demon King?", next: "demon_king" },
        { text: "Why does the rift matter?", next: "prophecy" },
        { text: "What must I do?", next: "task" },
      ],
    },
    demon_king: {
      lines: [
        "Malzareth, the Demon King. A hundred years ago the heroes of old sealed him in his castle beneath the world, and the land knew peace.",
        "This spring the seal broke. Now his rifts tear open across the land, and his armies pour through them — goblins in the woods, skeletons in the dark, imps that spit fire. Villages burn. Roads lie empty.",
      ],
      choices: [
        { text: "Why does the rift matter?", next: "prophecy" },
        { text: "What must I do?", next: "task" },
      ],
    },
    prophecy: {
      lines: [
        "Our seer, Ilsa, has dreamt it for seven years: \"One shall step out of the rift unharmed, and through the rift return, and carry the light into the Demon King's hall.\"",
        "Only one who has crossed a rift can find the way back to his castle. And you, {name}, have crossed one.",
      ],
      choices: [
        { text: "Who is the Demon King?", next: "demon_king" },
        { text: "What must I do?", next: "task" },
      ],
    },
    task: {
      lines: [
        "You cannot face him as you are — empty-handed and rift-dazed. First you must be armed, and learn to fight.",
        "Climb to the smithy's terrace, east past the windmill: Captain Brannoc keeps the armoury there. And when you are ready, Ilsa will show you the way.",
      ],
      choices: [
        { text: "I will face the Demon King.", next: "sworn", actions: SWEAR },
        { text: "Me? I'm no hero…", next: "doubt" },
      ],
    },
    doubt: {
      lines: [
        "None of us were, once. Heroes are made, child — by steel, by practice, and by choosing to go when others stay behind.",
        "The Demon King will not wait until you feel ready. Go to Brannoc. Courage comes easier with a sword in hand.",
      ],
      choices: [{ text: "Very well. I'll go.", next: "sworn", actions: SWEAR }],
    },
    sworn: {
      lines: [
        "Then go with the vale's blessing. The terrace's wall is too tall to climb — jump up the steps at its west end.",
      ],
      choices: [{ text: "Farewell, Elder.", next: null }],
    },
    go_to_brannoc: {
      lines: [
        "Captain Brannoc is waiting at the armoury, on the terrace past the windmill. Jump up its steps — the wall is too tall to climb.",
      ],
      choices: [
        { text: "Tell me again of the Demon King.", next: "demon_king" },
        { text: "I'm going.", next: null },
      ],
    },
    training: {
      lines: [
        "Brannoc tells me you're in his training yard. Knock down three of his dummies — and imagine each one wears the Demon King's crown.",
      ],
      choices: [{ text: "I will.", next: null }],
    },
    remembered: {
      lines: [
        "Brannoc says you fight like a hero born. Ilsa waits for you by the chapel at the valley's end, where the rift stands.",
        "Whatever happens beyond it, {name} — Hollowmere will remember you.",
      ],
      choices: [{ text: "Thank you, Elder.", next: null }],
    },
    idle: {
      lines: ["The fountain has run in this square for three hundred years. May it run three hundred more."],
      choices: [{ text: "Farewell.", next: null }],
    },
  },
};
