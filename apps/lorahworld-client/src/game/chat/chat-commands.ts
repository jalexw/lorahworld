// chat-commands.ts
//
// Client-side chat command registry. A chat input starting with "/" is parsed
// and dispatched here instead of being sent to the server as a chat message.
// Register new commands by adding an entry to CHAT_COMMANDS; the usage and
// description on each entry are what /help prints, so a registered command
// documents itself.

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

export interface IChatCommandDefinition {
  /** Invocation signature ("/time <noon|…> [world]"), shown by /help. */
  usage: string;
  /** One-line summary of what the command does, shown by /help. */
  description: string;
  run: ChatCommandRunner;
}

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

const TIME_USAGE: string = `/time <${Object.keys(NAMED_TIMES_OF_DAY).join("|")}|0..1> [world]`;

const CHAT_COMMANDS: Readonly<Record<string, IChatCommandDefinition>> = {
  help: {
    usage: "/help",
    description: "List the available chat commands.",
    run: (_args, { addSystemMessage }): void => {
      addSystemMessage("Available commands:");
      for (const [, command] of Object.entries(CHAT_COMMANDS).sort(([a], [b]) =>
        a.localeCompare(b),
      )) {
        addSystemMessage(`${command.usage} — ${command.description}`);
      }
    },
  },
  ping: {
    usage: "/ping",
    description: "Measure your round-trip latency to the server.",
    run: (_args, { connection, addSystemMessage }): void => {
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
  },
  // Admin only; the server refuses the command for everyone else and the
  // refusal is printed like any other result.
  time: {
    usage: TIME_USAGE,
    description:
      "Set the time of day (admins only; every world unless one is named).",
    run: (args, { connection, addSystemMessage }): void => {
      const [rawDaylightCycle, world] = args;
      if (!rawDaylightCycle) {
        addSystemMessage(`Usage: ${TIME_USAGE}`);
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
        .setTime(
          daylight_cycle,
          world as WorldId | undefined,
          SET_TIME_TIMEOUT_MS,
        )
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
  const command: IChatCommandDefinition | undefined =
    CHAT_COMMANDS[parsed.command];
  if (!command) {
    context.addSystemMessage(`Unknown command: /${parsed.command} (try /help)`);
    return;
  }
  command.run(parsed.args, context);
}
