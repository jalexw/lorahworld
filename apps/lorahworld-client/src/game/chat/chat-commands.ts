// chat-commands.ts
//
// Client-side chat command registry. A chat input starting with "/" is parsed
// and dispatched here instead of being sent to the server as a chat message.
// Register new commands by adding an entry to CHAT_COMMANDS.

import type GameServerConnection from "@/lib/GameServerConnection";

export interface IChatCommandContext {
  connection: GameServerConnection;
  /** Print a line only the local player sees (e.g. a command's result). */
  addSystemMessage: (text: string) => void;
}

export type ChatCommandRunner = (
  args: readonly string[],
  context: IChatCommandContext,
) => void;

export interface IParsedChatCommand {
  /** Command name, lowercased, without the leading slash. */
  command: string;
  args: readonly string[];
}

/** How long /ping waits for the server's acknowledgement before giving up. */
export const CHAT_PING_TIMEOUT_MS = 5_000 as const satisfies number;

/**
 * Split a slash-command input ("/ping foo bar") into its name and arguments.
 * Returns null for input that is not a slash command (or is just "/").
 */
export function parseChatCommandInput(
  input: string,
): IParsedChatCommand | null {
  const trimmed: string = input.trim();
  if (!trimmed.startsWith("/")) {
    return null;
  }
  const [command = "", ...args] = trimmed.slice(1).split(/\s+/);
  if (!command) {
    return null;
  }
  return { command: command.toLowerCase(), args };
}

const CHAT_COMMANDS: Readonly<Record<string, ChatCommandRunner>> = {
  ping: (_args, { connection, addSystemMessage }): void => {
    connection
      .ping(CHAT_PING_TIMEOUT_MS)
      .then((roundTripMs: number): void => {
        addSystemMessage(
          `Pong! Round-trip latency: ${Math.max(1, Math.round(roundTripMs))}ms`,
        );
      })
      .catch((e: unknown): void => {
        addSystemMessage(
          `Ping failed: ${e instanceof Error ? e.message : String(e)}`,
        );
      });
  },
};

export function runChatCommand(
  input: string,
  context: IChatCommandContext,
): void {
  const parsed: IParsedChatCommand | null = parseChatCommandInput(input);
  if (!parsed) {
    return;
  }
  const runner: ChatCommandRunner | undefined = CHAT_COMMANDS[parsed.command];
  if (!runner) {
    context.addSystemMessage(`Unknown command: /${parsed.command}`);
    return;
  }
  runner(parsed.args, context);
}
