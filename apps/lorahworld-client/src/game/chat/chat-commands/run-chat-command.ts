import type {
  IChatCommandContext,
  IChatCommandDefinition,
} from "./ChatCommandDefinition";
import {
  parseChatCommandInput,
  type IParsedChatCommand,
} from "./parse-chat-command-input";
import { CHAT_COMMANDS_BY_NAME } from "./registry";

/** Run one slash-command input line, or say the command is unknown. */
export function runChatCommand(
  input: string,
  context: IChatCommandContext,
): void {
  const parsed: IParsedChatCommand | null = parseChatCommandInput(input);
  if (!parsed) {
    return;
  }
  const command: IChatCommandDefinition | undefined =
    CHAT_COMMANDS_BY_NAME.get(parsed.command);
  if (!command) {
    context.addSystemMessage(`Unknown command: /${parsed.command} (try /help)`);
    return;
  }
  command.run(parsed.args, context);
}

export default runChatCommand;
