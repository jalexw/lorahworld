// /clear — empty this client's chat history. Local only: nothing is sent,
// and everyone else's chat is untouched.

import type { IChatCommandDefinition } from "../ChatCommandDefinition";

const clear: IChatCommandDefinition = {
  usage: "/clear",
  description: "Clear your chat history (only on this device).",
  run: (_args, { clearHistory }): void => {
    clearHistory();
  },
};

export default clear;
