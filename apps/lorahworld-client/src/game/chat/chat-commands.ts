// chat-commands.ts
//
// Client-side chat command registry. A chat input starting with "/" is parsed
// and dispatched here instead of being sent to the server as a chat message.
// Register new commands by adding an entry to CHAT_COMMANDS; the usage and
// description on each entry are what /help prints, so a registered command
// documents itself. A command may list `aliases` (other names that run it);
// /help prints them on the command's own line rather than as entries.

import { z } from "zod";
import type GameServerConnection from "@/lib/GameServerConnection";
import {
  GIVE_ITEM_MAX_QUANTITY,
  type GiveItemResponse,
  type HealPlayerResponse,
  type SetTimeResponse,
  type SetWeatherResponse,
  type SetMobSpawningResponse,
  type SetInventoryOnDeathResponse,
  type SwapWorldResponse,
} from "@lorahworld/common/SocketEvents";
import {
  isValidWeatherCondition,
  WEATHER_CONDITIONS,
} from "@lorahworld/common/Atmosphere";
import {
  getItemTypeDefinition,
  isItemTypeId,
  itemTypeIds,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import {
  createWorldIdSchema,
  isValidMobSpawningSetting,
  MOB_SPAWNING_SETTINGS,
  isValidInventoryOnDeathSetting,
  INVENTORY_ON_DEATH_SETTINGS,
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
  /** The local player's uid, for requests the wire schema stamps it on. */
  uid: string;
  /** Print a line only the local player sees (e.g. a command's result). */
  addSystemMessage: (text: string) => void;
  /**
   * Close the connection to the game server and leave the game (the
   * `/exit` command). The server treats the dropped socket like a
   * `playerLeave`, so nothing is sent first.
   */
  disconnect: () => void;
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
  /** Other names (without the slash) that run this same command. */
  aliases?: readonly string[];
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

/** How long /weather waits for the server's acknowledgement before giving up. */
export const SET_WEATHER_TIMEOUT_MS = 5_000 as const satisfies number;

/** How long /mobs waits for the server's acknowledgement before giving up. */
export const SET_MOB_SPAWNING_TIMEOUT_MS = 5_000 as const satisfies number;

/** How long /ondeath waits for the server's acknowledgement before giving up. */
export const SET_INVENTORY_ON_DEATH_TIMEOUT_MS = 5_000 as const satisfies number;

/** How long /world waits for the server's acknowledgement before giving up. */
export const SWAP_WORLD_TIMEOUT_MS = 5_000 as const satisfies number;

/** How long /heal waits for the server's acknowledgement before giving up. */
export const HEAL_PLAYER_TIMEOUT_MS = 5_000 as const satisfies number;

/** How long /item waits for the server's acknowledgement before giving up. */
export const GIVE_ITEM_TIMEOUT_MS = 5_000 as const satisfies number;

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
 * The player a command acts on, from its trailing arguments: character names
 * may contain spaces, so everything left is one name. Empty means "me".
 */
function parsePlayerTargetArgument(args: readonly string[]): string | undefined {
  const target: string = args.join(" ").trim();
  return target ? target : undefined;
}

export type TGiveItemArguments =
  | { ok: true; quantity?: number; target?: string }
  | { ok: false; error: string };

/**
 * Parse what follows /item's item id: an optional leading count, then the
 * rest as the player to give to. A player whose character name is all
 * digits can still be named by uid.
 */
export function parseGiveItemArguments(
  args: readonly string[],
): TGiveItemArguments {
  const [first, ...rest] = args;
  if (first === undefined) {
    return { ok: true };
  }
  if (!/^\d+$/.test(first)) {
    return { ok: true, target: parsePlayerTargetArgument(args) };
  }
  const quantity: number = Number(first);
  if (quantity < 1 || quantity > GIVE_ITEM_MAX_QUANTITY) {
    return {
      ok: false,
      error: `The quantity must be between 1 and ${GIVE_ITEM_MAX_QUANTITY}.`,
    };
  }
  const target: string | undefined = parsePlayerTargetArgument(rest);
  return { ok: true, quantity, ...(target === undefined ? {} : { target }) };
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
const WEATHER_USAGE: string = `/weather <${WEATHER_CONDITIONS.join("|")}> [world]`;
const MOBS_USAGE: string = `/mobs <${MOB_SPAWNING_SETTINGS.join("|")}> [world]`;
const ONDEATH_USAGE: string = `/ondeath <${INVENTORY_ON_DEATH_SETTINGS.join("|")}> [world]`;
const WORLD_USAGE: string = "/world <world_id> [create]";
const PORTAL_USAGE: string = "/portal <world_id|clear>";
const HEAL_USAGE: string = "/heal [player]";
const ITEM_USAGE: string = "/item <item> [quantity] [player]";
const EXIT_USAGE: string = "/exit";
const SUICIDE_USAGE: string = "/suicide";

const CHAT_COMMANDS: Readonly<Record<string, IChatCommandDefinition>> = {
  help: {
    usage: "/help",
    description: "List the available chat commands.",
    run: (_args, { addSystemMessage }): void => {
      addSystemMessage("Available commands:");
      for (const [, command] of Object.entries(CHAT_COMMANDS).sort(([a], [b]) =>
        a.localeCompare(b),
      )) {
        const aliases: string =
          command.aliases && command.aliases.length > 0
            ? ` (alias: ${command.aliases.map((alias) => `/${alias}`).join(", ")})`
            : "";
        addSystemMessage(`${command.usage}${aliases} — ${command.description}`);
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
  // refusal is printed like any other result. Weather is live state: only
  // loaded worlds are affected, and a world whose atmosphere cannot have the
  // condition (a cavern) is skipped and named in the result.
  weather: {
    usage: WEATHER_USAGE,
    description:
      "Set the weather (admins only; every loaded world unless one is named).",
    run: (args, { connection, addSystemMessage }): void => {
      const [rawWeather, world] = args;
      if (!rawWeather) {
        addSystemMessage(`Usage: ${WEATHER_USAGE}`);
        return;
      }
      const weather: string = rawWeather.toLowerCase();
      if (!isValidWeatherCondition(weather)) {
        addSystemMessage(
          `'${rawWeather}' is not a weather condition: expected one of ${WEATHER_CONDITIONS.join(", ")}.`,
        );
        return;
      }
      connection
        .setWeather(
          weather,
          world as WorldId | undefined,
          SET_WEATHER_TIMEOUT_MS,
        )
        .then((response: SetWeatherResponse): void => {
          if (!response.ok) {
            addSystemMessage(`Could not set the weather: ${response.reason}`);
            return;
          }
          addSystemMessage(
            `Set the weather to ${response.weather} in ${response.worlds.join(", ")}.` +
              (response.unsupported_worlds.length > 0
                ? ` Skipped ${response.unsupported_worlds.join(", ")}: atmosphere cannot have ${response.weather}.`
                : ""),
          );
        })
        .catch((e: unknown): void => {
          addSystemMessage(
            `Setting the weather failed: ${e instanceof Error ? e.message : String(e)}`,
          );
        });
    },
  },
  // Admin only; the server refuses the command for everyone else and the
  // refusal is printed like any other result. The setting is persisted, so
  // it also reaches worlds that are not loaded when they next boot; a
  // loaded world turned peaceful drops its mobs at once.
  mobs: {
    usage: MOBS_USAGE,
    description:
      "Set mob spawning (admins only; every world unless one is named). 'peaceful' also clears existing mobs.",
    run: (args, { connection, addSystemMessage }): void => {
      const [rawSetting, world] = args;
      if (!rawSetting) {
        addSystemMessage(`Usage: ${MOBS_USAGE}`);
        return;
      }
      const mob_spawning: string = rawSetting.toLowerCase();
      if (!isValidMobSpawningSetting(mob_spawning)) {
        addSystemMessage(
          `'${rawSetting}' is not a mob spawning setting: expected one of ${MOB_SPAWNING_SETTINGS.join(", ")}.`,
        );
        return;
      }
      connection
        .setMobSpawning(
          mob_spawning,
          world as WorldId | undefined,
          SET_MOB_SPAWNING_TIMEOUT_MS,
        )
        .then((response: SetMobSpawningResponse): void => {
          if (!response.ok) {
            addSystemMessage(`Could not set mob spawning: ${response.reason}`);
            return;
          }
          const notLoaded: string[] = response.worlds.filter(
            (id) => !response.live_worlds.includes(id),
          );
          addSystemMessage(
            `Set mob spawning to ${response.mob_spawning} in ${response.worlds.join(", ")}.` +
              (notLoaded.length > 0
                ? ` ${notLoaded.join(", ")} ${notLoaded.length === 1 ? "is" : "are"} not loaded and will start that way.`
                : ""),
          );
        })
        .catch((e: unknown): void => {
          addSystemMessage(
            `Setting mob spawning failed: ${e instanceof Error ? e.message : String(e)}`,
          );
        });
    },
  },
  // Admin only; the server refuses the command for everyone else and the
  // refusal is printed like any other result. The rule is persisted, so it
  // also reaches worlds that are not loaded when they next boot; a loaded
  // world applies it to its very next death.
  ondeath: {
    usage: ONDEATH_USAGE,
    description:
      "Set what a player's inventory does when they die (admins only; every world unless one is named): keep_all, drop_all, or keep_equipment (resources drop, gear stays).",
    run: (args, { connection, addSystemMessage }): void => {
      const [rawSetting, world] = args;
      if (!rawSetting) {
        addSystemMessage(`Usage: ${ONDEATH_USAGE}`);
        return;
      }
      const inventory_on_death: string = rawSetting.toLowerCase();
      if (!isValidInventoryOnDeathSetting(inventory_on_death)) {
        addSystemMessage(
          `'${rawSetting}' is not an inventory-on-death rule: expected one of ${INVENTORY_ON_DEATH_SETTINGS.join(", ")}.`,
        );
        return;
      }
      connection
        .setInventoryOnDeath(
          inventory_on_death,
          world as WorldId | undefined,
          SET_INVENTORY_ON_DEATH_TIMEOUT_MS,
        )
        .then((response: SetInventoryOnDeathResponse): void => {
          if (!response.ok) {
            addSystemMessage(`Could not set inventory on death: ${response.reason}`);
            return;
          }
          const notLoaded: string[] = response.worlds.filter(
            (id) => !response.live_worlds.includes(id),
          );
          addSystemMessage(
            `Set inventory on death to ${response.inventory_on_death} in ${response.worlds.join(", ")}.` +
              (notLoaded.length > 0
                ? ` ${notLoaded.join(", ")} ${notLoaded.length === 1 ? "is" : "are"} not loaded and will start that way.`
                : ""),
          );
        })
        .catch((e: unknown): void => {
          addSystemMessage(
            `Setting inventory on death failed: ${e instanceof Error ? e.message : String(e)}`,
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
  // Admin only; the server refuses the command for everyone else and the
  // refusal is printed like any other result. The acknowledgement is the
  // game loop's real outcome (healed, or why not — dead, not spawned...).
  heal: {
    usage: HEAL_USAGE,
    description:
      "Restore a player's health to full (admins only; yourself unless a player is named).",
    run: (args, { connection, addSystemMessage }): void => {
      const target: string | undefined = parsePlayerTargetArgument(args);
      connection
        .healPlayer(
          target === undefined ? {} : { target },
          HEAL_PLAYER_TIMEOUT_MS,
        )
        .then((response: HealPlayerResponse): void => {
          if (!response.ok) {
            addSystemMessage(`Could not heal: ${response.reason}`);
            return;
          }
          const who: string =
            target === undefined ? "you" : response.target.character_name;
          addSystemMessage(
            `Healed ${who} to ${response.health}/${response.max_health}.`,
          );
        })
        .catch((e: unknown): void => {
          addSystemMessage(
            `Healing failed: ${e instanceof Error ? e.message : String(e)}`,
          );
        });
    },
  },
  // Admin only, as /heal. The item is named by its id (dirt_block, ...);
  // an unknown one lists every id, so the command is its own reference.
  item: {
    usage: ITEM_USAGE,
    description:
      "Give a player items (admins only; one to yourself unless told otherwise).",
    run: (args, { connection, addSystemMessage }): void => {
      const [rawItem, ...rest] = args;
      if (!rawItem) {
        addSystemMessage(`Usage: ${ITEM_USAGE}`);
        return;
      }
      const item: string = rawItem.toLowerCase();
      if (!isItemTypeId(item)) {
        addSystemMessage(
          `Unknown item '${rawItem}'. Items: ${itemTypeIds.join(", ")}`,
        );
        return;
      }
      const item_type_id: ItemTypeId = item;
      const parsed: TGiveItemArguments = parseGiveItemArguments(rest);
      if (!parsed.ok) {
        addSystemMessage(`${parsed.error} Usage: ${ITEM_USAGE}`);
        return;
      }
      const { quantity, target } = parsed;
      connection
        .giveItem(
          {
            item_type_id,
            ...(quantity === undefined ? {} : { quantity }),
            ...(target === undefined ? {} : { target }),
          },
          GIVE_ITEM_TIMEOUT_MS,
        )
        .then((response: GiveItemResponse): void => {
          if (!response.ok) {
            addSystemMessage(`Could not give the item: ${response.reason}`);
            return;
          }
          const who: string =
            target === undefined ? "you" : response.target.character_name;
          const whose: string = target === undefined ? "your" : "their";
          const name: string = getItemTypeDefinition(
            response.item_type_id,
          ).display_name;
          addSystemMessage(
            `Gave ${who} ${response.given} × ${name}.` +
              (response.remaining > 0
                ? ` ${response.remaining} did not fit — ${whose} inventory is full.`
                : ""),
          );
        })
        .catch((e: unknown): void => {
          addSystemMessage(
            `Giving the item failed: ${e instanceof Error ? e.message : String(e)}`,
          );
        });
    },
  },
  // Fire and forget: the server drops us to zero health and the ordinary
  // death screen and respawn countdown follow from its broadcasts, so there
  // is nothing to print beyond confirming the request went out.
  suicide: {
    usage: SUICIDE_USAGE,
    description: "Kill your character and respawn.",
    run: (_args, { connection, uid, addSystemMessage }): void => {
      connection.suicide({ type: "suicide", uid, timestamp: Date.now() });
      addSystemMessage("Respawning...");
    },
  },
  // Closes the socket outright rather than walking back to the lobby: the
  // server treats the dropped connection like a playerLeave, and the
  // client lands on the connect page to pick a server again.
  exit: {
    usage: EXIT_USAGE,
    description: "Disconnect from the game server.",
    aliases: ["disconnect"],
    run: (_args, { addSystemMessage, disconnect }): void => {
      addSystemMessage("Disconnecting from the game server...");
      disconnect();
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

/**
 * Every name a command answers to (its own and its aliases) → the command.
 * Built once; an alias colliding with a command name is a programming error.
 */
const CHAT_COMMANDS_BY_NAME: ReadonlyMap<string, IChatCommandDefinition> =
  (() => {
    const byName = new Map<string, IChatCommandDefinition>();
    for (const [name, command] of Object.entries(CHAT_COMMANDS)) {
      for (const alias of [name, ...(command.aliases ?? [])]) {
        if (byName.has(alias)) {
          throw new Error(`Chat command name '/${alias}' is registered twice!`);
        }
        byName.set(alias, command);
      }
    }
    return byName;
  })();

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
