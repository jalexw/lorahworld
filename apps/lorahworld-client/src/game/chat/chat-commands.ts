// chat-commands.ts
//
// Client-side chat command registry. A chat input starting with "/" is parsed
// and dispatched here instead of being sent to the server as a chat message.
// Register new commands by adding an entry to CHAT_COMMANDS; the usage and
// description on each entry are what /help prints, so a registered command
// documents itself.

import { z } from "zod";
import type GameServerConnection from "@/lib/GameServerConnection";
import type {
  SetTimeResponse,
  SwapWorldResponse,
} from "@lorahworld/common/SocketEvents";
import {
  createWorldIdSchema,
  type WorldId,
} from "@lorahworld/common/WorldDefinition";
import {
  MIDNIGHT_PHASE,
  NOON_PHASE,
  SUNRISE_PHASE,
  SUNSET_PHASE,
} from "@lorahworld/common/WorldTime";
import usePortalDestinationStore from "@/stores/usePortalDestinationStore";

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

/** How long /world waits for the server's acknowledgement before giving up. */
export const SWAP_WORLD_TIMEOUT_MS = 5_000 as const satisfies number;

const worldIdSchema = createWorldIdSchema(z);

/**
 * Validate a world id argument locally (length/shape only — whether the
 * world exists is the server's call). Returns null with a message printed
 * when it cannot possibly be a world id.
 */
function parseWorldIdArgument(
  arg: string,
  addSystemMessage: (text: string) => void,
): WorldId | null {
  const parsed = worldIdSchema.safeParse(arg);
  if (!parsed.success) {
    addSystemMessage(`'${arg}' is not a valid world id.`);
    return null;
  }
  return parsed.data;
}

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
const WORLD_USAGE: string = "/world <world_id> [create]";
const PORTAL_USAGE: string = "/portal <world_id|clear>";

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
  // Admin only; the server refuses the command for everyone else and the
  // refusal is printed like any other result. The acknowledgement only means
  // the swap started — the server's worldSwapped event then drives the
  // actual leave-and-rejoin into the destination world.
  world: {
    usage: WORLD_USAGE,
    description:
      "Travel to another world (admins only; add 'create' to make a new one).",
    run: (args, { connection, addSystemMessage }): void => {
      const [rawWorldId, option] = args;
      if (!rawWorldId) {
        addSystemMessage(`Usage: ${WORLD_USAGE}`);
        return;
      }
      const world: WorldId | null = parseWorldIdArgument(
        rawWorldId,
        addSystemMessage,
      );
      if (world === null) {
        return;
      }
      const create: boolean = option?.toLowerCase() === "create";
      if (option && !create) {
        addSystemMessage(
          `Unknown option '${option}'. Usage: ${WORLD_USAGE}`,
        );
        return;
      }
      connection
        .swapWorld(world, create, SWAP_WORLD_TIMEOUT_MS)
        .then((response: SwapWorldResponse): void => {
          if (!response.ok) {
            addSystemMessage(`Could not swap worlds: ${response.reason}`);
            return;
          }
          addSystemMessage(
            response.created
              ? `Creating world '${response.world}' and traveling there...`
              : `Traveling to world '${response.world}'...`,
          );
        })
        .catch((e: unknown): void => {
          addSystemMessage(
            `Swapping worlds failed: ${e instanceof Error ? e.message : String(e)}`,
          );
        });
    },
  },
  // Local only: chooses what the portal blocks this player places will point
  // at. The server still verifies the destination exists when the portal is
  // actually placed.
  portal: {
    usage: PORTAL_USAGE,
    description:
      "Choose the destination world for portal blocks you place (or 'clear' it).",
    run: (args, { addSystemMessage }): void => {
      const [arg] = args;
      const store = usePortalDestinationStore.getState();
      if (!arg) {
        addSystemMessage(
          store.destination
            ? `Portal blocks you place lead to world '${store.destination}'.`
            : `No portal destination set. Usage: ${PORTAL_USAGE}`,
        );
        return;
      }
      if (arg.toLowerCase() === "clear") {
        store.clearDestination();
        addSystemMessage("Cleared the portal destination.");
        return;
      }
      const world: WorldId | null = parseWorldIdArgument(arg, addSystemMessage);
      if (world === null) {
        return;
      }
      store.setDestination(world);
      addSystemMessage(
        `Portal blocks you place will now lead to world '${world}'.`,
      );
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
