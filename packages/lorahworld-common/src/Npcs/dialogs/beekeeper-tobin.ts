// beekeeper-tobin.ts — Old Tobin, the beekeeper at the village's apiary:
// talk of bees and honey, and a couple of pots of it for the road (given
// once — he asks after it only of someone carrying none).

import type { IDialogDefinition } from "../dialog/DialogDefinition";

export const BEEKEEPER_TOBIN_DIALOG: IDialogDefinition = {
  entries: [{ node: "greet" }],
  nodes: {
    greet: {
      lines: [
        "Mind the bees, mind the bees! They don't care a whit for demon kings, my girls. Just flowers and sunshine.",
      ],
      choices: [
        { text: "How do you keep bees?", next: "bees" },
        {
          text: "Could I have some honey?",
          next: "honey",
          when: { kind: "lacks_item", item_type_id: "honey" },
          actions: [{ kind: "give_items", items: [{ item_type_id: "honey", quantity: 2 }] }],
        },
        { text: "Farewell.", next: null },
      ],
    },
    bees: {
      lines: [
        "Set a hive where flowers grow and they'll fill it with honey, slow but sure. When it's full and glowing, harvest it gently.",
        "Out in the wide world wild hives hang in the trees, if you know where to look.",
      ],
      choices: [
        {
          text: "Could I have some honey?",
          next: "honey",
          when: { kind: "lacks_item", item_type_id: "honey" },
          actions: [{ kind: "give_items", items: [{ item_type_id: "honey", quantity: 2 }] }],
        },
        { text: "Thanks, Tobin.", next: null },
      ],
    },
    honey: {
      lines: ["For a hero? Of course! Here — two pots of the good stuff. Eat it when you're hurt; it mends you nicely."],
      choices: [{ text: "Thank you!", next: null }],
    },
  },
};
