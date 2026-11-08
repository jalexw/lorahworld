// captain-brannoc.ts — Captain Brannoc, the quartermaster at the armoury's
// door on the terrace: he tells of the Demon King's army, hands over the
// tutorial's kit (finishing `arm`; asked again later he tops it up — more
// arrows) and sends the new character to his training yard.

import { TUTORIAL_KIT } from "@/Tutorial/tutorial-kit";
import type { IDialogDefinition, TDialogAction } from "../dialog/DialogDefinition";

const TAKE_THE_GEAR: readonly TDialogAction[] = [
  { kind: "finish_tutorial_step", step_id: "arm" },
  { kind: "give_items", items: TUTORIAL_KIT },
];

export const CAPTAIN_BRANNOC_DIALOG: IDialogDefinition = {
  entries: [
    { node: "not_yet", when: { kind: "tutorial_step", step_ids: ["wake", "elder"] } },
    { node: "greet", when: { kind: "tutorial_step", step_ids: ["jump", "arm"] } },
    { node: "training", when: { kind: "tutorial_step", step_ids: ["fight"] } },
    { node: "well_fought", when: { kind: "tutorial_step", step_ids: ["seer", "rift"] } },
    { node: "idle" },
  ],
  nodes: {
    not_yet: {
      lines: [
        "Hold there. These racks are for those the Elder sends to me — and she hasn't sent you.",
        "Elder Maren is down in the village square, by the fountain. Speak with her first.",
      ],
      choices: [{ text: "I'll find her.", next: null }],
    },
    greet: {
      lines: [
        "So you're the rift-walker the Elder sent. Captain Brannoc. I was the Demon King's enemy before you were born, and I'll be it after.",
        "You'll need more than luck where you're going. What do you know of his army?",
      ],
      choices: [
        { text: "Nothing. Tell me.", next: "army" },
        { text: "Enough. I need weapons.", next: "kit" },
      ],
    },
    army: {
      lines: [
        "Goblins in the forests, with bows and torches. Skeletons in the dark places. Imps that hurl fire, slimes that creep out at night, wizards sworn to his service.",
        "And in his castle: dread knights at every gate, and the Demon King himself before a throne of black iron — a horned giant who hurls meteors, and cleaves anyone who gets close. Every one of them falls to steel, arrow or spell, if you know how to use them.",
      ],
      choices: [{ text: "Then arm me.", next: "kit" }],
    },
    kit: {
      lines: [
        "Right. A sword, for close work. A hunting bow and a quiver of arrows, for anything you'd rather not get close to. A fire staff, for when you'd rather it burned.",
        "And berries — eat when you're hurt.",
      ],
      choices: [{ text: "Take the gear.", next: "armed", actions: TAKE_THE_GEAR }],
    },
    armed: {
      lines: [
        "Now let's see if you can use them. The training yard is just east of here, through the gate in its fence: knock down three of my dummies.",
        "Don't be gentle. The Demon King won't be.",
      ],
      choices: [{ text: "To the yard!", next: null }],
    },
    training: {
      lines: ["Three dummies, recruit. They won't knock themselves down. Sword, bow, staff — try them all."],
      choices: [
        { text: "Yes, Captain!", next: null },
        { text: "I need more gear.", next: "kit" },
      ],
    },
    well_fought: {
      lines: [
        "Ha! My dummies will be weeks re-stuffing. You'll do, rift-walker.",
        "Drop off the terrace's east end and follow the road to the chapel. Ilsa the seer waits by the rift.",
      ],
      choices: [
        { text: "Thank you, Captain.", next: null },
        { text: "Tell me of his army once more.", next: "army" },
      ],
    },
    idle: {
      lines: ["Keep your blade oiled and your boots dry."],
      choices: [{ text: "Farewell.", next: null }],
    },
  },
};
