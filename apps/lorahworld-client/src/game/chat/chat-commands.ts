// chat-commands.ts
//
// Client-side chat commands. A chat input starting with "/" is parsed and
// dispatched here instead of being sent to the server as a chat message.
// Each command is its own module under chat-commands/commands/, registered
// in chat-commands/registry.ts; the usage and description on each entry are
// what /help prints, so a registered command documents itself. A command
// may list `aliases` (other names that run it) and be marked `adminOnly`.

export type {
  ChatCommandRunner,
  IChatCommandContext,
  IChatCommandDefinition,
} from "./chat-commands/ChatCommandDefinition";
export {
  parseChatCommandInput,
  type IParsedChatCommand,
} from "./chat-commands/parse-chat-command-input";
export {
  NAMED_TIMES_OF_DAY,
  parseDaylightCycleArgument,
  parseGiveItemArguments,
  parsePlayerTargetArgument,
  parseWorldIdArgument,
  type TGiveItemArguments,
} from "./chat-commands/arguments";
export {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  reportAcknowledgement,
} from "./chat-commands/acknowledged-command";
export {
  filterChatCommandHelpForViewer,
  listChatCommandHelp,
  usageArguments,
  type IChatCommandHelpEntry,
} from "./chat-commands/help-entries";
export {
  CHAT_COMMANDS,
  CHAT_COMMANDS_BY_NAME,
  indexChatCommandsByName,
} from "./chat-commands/registry";
export { runChatCommand } from "./chat-commands/run-chat-command";
