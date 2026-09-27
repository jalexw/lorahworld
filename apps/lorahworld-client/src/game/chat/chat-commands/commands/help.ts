// /help — the command reference, printed as one table rather than a line
// per command. Admins see every command, the admin-only ones badged; other
// players only see the commands they can run.

import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  filterChatCommandHelpForViewer,
  type IChatCommandHelpEntry,
} from "../help-entries";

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
    run: (_args, { addCommandHelp, isAdmin }): void => {
      addCommandHelp(filterChatCommandHelpForViewer(listCommands(), isAdmin));
    },
  };
}

export default createHelpChatCommand;
