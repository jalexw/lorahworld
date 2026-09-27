// /help — the command reference, printed as one table (with admin-only
// commands marked) rather than a line per command.

import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import type { IChatCommandHelpEntry } from "../help-entries";

/**
 * Built by the registry with a way to list the registry, since /help is
 * itself one of the commands it lists.
 */
export function createHelpChatCommand(
  listCommands: () => readonly IChatCommandHelpEntry[],
): IChatCommandDefinition {
  return {
    usage: "/help",
    description: "List the available chat commands.",
    run: (_args, { addCommandHelp }): void => {
      addCommandHelp(listCommands());
    },
  };
}

export default createHelpChatCommand;
