// chat-commands.ts
//
// Client-side chat command registry. A chat input starting with "/" is parsed
// and dispatched here instead of being sent to the server as a chat message.
// Register new commands by adding an entry to CHAT_COMMANDS.

import type GameServerConnection from "@/lib/GameServerConnection";
import type { SetTimeResponse } from "@lorahworld/common/SocketEvents";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import {
  MIDNIGHT_PHASE,
  NOON_PHASE,
  SUNRISE_PHASE,
  SUNSET_PHASE,
} from "@lorahworld/common/WorldTime";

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

/** How long /time waits for the server's acknowledgement before giving up. */
export const SET_TIME_TIMEOUT_MS = 5_000 as const satisfies number;

/**
 * Times of day /time accepts by name instead of a raw daylight cycle value, so
 * an admin does not have to remember that midnight is 0.75.
 */
export const NAMED_TIMES_OF_DAY: Readonly<Record<string, number>> = {
  sunrise: SUNRISE_PHASE,
  dawn: SUNRISE_PHASE,
  noon: NOON_PHASE,
  midday: NOON_PHASE,
  day: NOON_PHASE,
  sunset: SUNSET_PHASE,
  dusk: SUNSET_PHASE,
  midnight: MIDNIGHT_PHASE,
  night: MIDNIGHT_PHASE,
};

/**
 * Resolve /time's first argument: either a named time of day or a daylight
 * cycle value in [0, 1]. Returns null when it is neither.
 */
export function parseDaylightCycleArgument(arg: string): number | null {
  const trimmed: string = arg.trim();
  if (!trimmed) {
    return null;
  }
  const named: number | undefined = NAMED_TIMES_OF_DAY[trimmed.toLowerCase()];
  if (typeof named === "number") {
    return named;
  }
  // Number("") is 0, hence the blank guard above.
  const parsed: number = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
    return null;
  }
  return parsed;
}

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
  // Admin only; the server refuses the command for everyone else and the
  // refusal is printed like any other result.
  time: (args, { connection, addSystemMessage }): void => {
    const [rawDaylightCycle, world] = args;
    if (!rawDaylightCycle) {
      addSystemMessage(
        `Usage: /time <${Object.keys(NAMED_TIMES_OF_DAY).join("|")}|0..1> [world]`,
      );
      return;
    }
    const daylight_cycle: number | null =
      parseDaylightCycleArgument(rawDaylightCycle);
    if (daylight_cycle === null) {
      addSystemMessage(
        `'${rawDaylightCycle}' is not a time of day: pass a name (e.g. noon) or a daylight cycle value between 0 and 1.`,
      );
      return;
    }
    connection
      .setTime(daylight_cycle, world as WorldId | undefined, SET_TIME_TIMEOUT_MS)
      .then((response: SetTimeResponse): void => {
        if (!response.ok) {
          addSystemMessage(`Could not set the time: ${response.reason}`);
          return;
        }
        addSystemMessage(
          `Set the time to ${response.daylight_cycle} in ${response.worlds.join(", ")}.`,
        );
      })
      .catch((e: unknown): void => {
        addSystemMessage(
          `Setting the time failed: ${e instanceof Error ? e.message : String(e)}`,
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
