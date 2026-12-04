import type {
  OpenDungeonPortalRequest,
  OpenDungeonPortalResponse,
  SetDungeonPortalsResponse,
  SetInventoryOnDeathResponse,
  SetBuildingResponse,
  SetPvpResponse,
} from "@lorahworld/common/SocketEvents";
import { beforeEach, describe, expect, test } from "bun:test";
import type GameServerConnection from "@/lib/GameServerConnection";
import {
  CHAT_COMMANDS,
  filterChatCommandHelpForViewer,
  indexChatCommandsByName,
  listChatCommandHelp,
  parseChatCommandInput,
  parseDaylightCycleArgument,
  parseGiveItemArguments,
  runChatCommand,
  usageArguments,
  type IChatCommandContext,
  type IChatCommandDefinition,
  type IChatCommandHelpEntry,
} from "./chat-commands";
import {
  GIVE_ITEM_MAX_QUANTITY,
  type SuicideRequest,
  type GiveItemRequest,
  type GiveItemResponse,
  type HealPlayerRequest,
  type HealPlayerResponse,
  type SetTimeResponse,
  type SetWeatherResponse,
  type SetMobSpawningResponse,
  type SwapWorldResponse,
  type SendServerAnnouncementRequest,
  type SendServerAnnouncementResponse,
} from "@lorahworld/common/SocketEvents";
import usePortalDestinationStore from "@/stores/usePortalDestinationStore";
import {
  MIDNIGHT_PHASE,
  NOON_PHASE,
  SUNRISE_PHASE,
} from "@lorahworld/common/WorldTime";

const flush = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

const LOCAL_UID = "11111111-1111-4111-8111-111111111111";

function fakeContext(
  connection: Partial<GameServerConnection> = {},
  { isAdmin = false }: { isAdmin?: boolean } = {},
): IChatCommandContext & {
  systemMessages: string[];
  /** Each /help table printed, as its rows. */
  helpTables: (readonly IChatCommandHelpEntry[])[];
  disconnects: number;
  clears: number;
} {
  const systemMessages: string[] = [];
  const helpTables: (readonly IChatCommandHelpEntry[])[] = [];
  const context = {
    connection: connection as GameServerConnection,
    uid: LOCAL_UID,
    isAdmin,
    addSystemMessage: (text: string): void => {
      systemMessages.push(text);
    },
    addCommandHelp: (commands: readonly IChatCommandHelpEntry[]): void => {
      helpTables.push(commands);
    },
    clearHistory: (): void => {
      context.clears += 1;
    },
    disconnect: (): void => {
      context.disconnects += 1;
    },
    systemMessages,
    helpTables,
    disconnects: 0,
    clears: 0,
  };
  return context;
}

describe("parseChatCommandInput", () => {
  test("parses a bare command", () => {
    expect(parseChatCommandInput("/ping")).toEqual({
      command: "ping",
      args: [],
    });
  });

  test("parses arguments and lowercases the command name", () => {
    expect(parseChatCommandInput("  /Ping foo  bar ")).toEqual({
      command: "ping",
      args: ["foo", "bar"],
    });
  });

  test("returns null for plain chat text", () => {
    expect(parseChatCommandInput("hello world")).toBeNull();
  });

  test("returns null for a lone slash", () => {
    expect(parseChatCommandInput("/")).toBeNull();
    expect(parseChatCommandInput("/   ")).toBeNull();
  });
});

describe("runChatCommand", () => {
  test("reports an unknown command and points at /help", () => {
    const context = fakeContext();
    runChatCommand("/warp home", context);
    expect(context.systemMessages).toEqual([
      "Unknown command: /warp (try /help)",
    ]);
  });

  test("/ping prints the round-trip latency from the connection", async () => {
    const context = fakeContext({
      ping: (): Promise<number> => Promise.resolve(42.4),
    });
    runChatCommand("/ping", context);
    await flush();
    expect(context.systemMessages).toEqual(["Pong! Round-trip latency: 42ms"]);
  });

  test("/ping reports a timeout as a system message", async () => {
    const context = fakeContext({
      ping: (): Promise<number> =>
        Promise.reject(new Error("No response from the server within 5000ms.")),
    });
    runChatCommand("/ping", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Ping failed: No response from the server within 5000ms.",
    ]);
  });
});

describe("/help", () => {
  test("prints one table listing every registered command for an admin, alphabetically", () => {
    // The empty connection stub also proves /help never talks to the server.
    const context = fakeContext({}, { isAdmin: true });
    runChatCommand("/help", context);

    expect(context.systemMessages).toEqual([]);
    expect(context.helpTables).toHaveLength(1);
    expect(context.helpTables[0]!.map((entry) => entry.name)).toEqual([
      "announce",
      "bow",
      "building",
      "cheer",
      "clap",
      "clear",
      "dance",
      "dungeonportals",
      "emote",
      "exit",
      "gamemode",
      "god",
      "heal",
      "help",
      "invite",
      "item",
      "loadout",
      "mobs",
      "msg",
      "ondeath",
      "p",
      "party",
      "perf",
      "ping",
      "point",
      "portal",
      "pvp",
      "r",
      "rift",
      "shrug",
      "sit",
      "suicide",
      "time",
      "wave",
      "weather",
      "world",
      "worlds",
      "xp",
    ]);
    for (const entry of context.helpTables[0]!) {
      expect(entry.description.length).toBeGreaterThan(0);
    }
  });

  test("marks the admin-only commands for an admin", () => {
    const context = fakeContext({}, { isAdmin: true });
    runChatCommand("/help", context);
    const adminOnly: string[] = context.helpTables[0]!
      .filter((entry) => entry.adminOnly)
      .map((entry) => entry.name);
    expect(adminOnly).toEqual([
      "announce",
      "building",
      "dungeonportals",
      "gamemode",
      "god",
      "heal",
      "item",
      "loadout",
      "mobs",
      "ondeath",
      "perf",
      "pvp",
      "rift",
      "time",
      "weather",
      "world",
      "worlds",
      "xp",
    ]);
  });

  test("lists a command's aliases on its own row instead of as rows", () => {
    const context = fakeContext();
    runChatCommand("/help", context);
    const rows = context.helpTables[0]!;
    expect(rows.find((entry) => entry.name === "exit")).toEqual({
      name: "exit",
      arguments: "",
      description: "Disconnect from the game server.",
      aliases: ["disconnect"],
      adminOnly: false,
    });
    expect(rows.some((entry) => entry.name === "disconnect")).toBeFalse();
  });

  test("leaves the admin-only commands out for everyone else", () => {
    const context = fakeContext();
    runChatCommand("/help", context);
    expect(context.helpTables).toHaveLength(1);
    expect(context.helpTables[0]!.map((entry) => entry.name)).toEqual([
      "bow",
      "cheer",
      "clap",
      "clear",
      "dance",
      "emote",
      "exit",
      "help",
      "invite",
      "msg",
      "p",
      "party",
      "ping",
      "point",
      "portal",
      "r",
      "shrug",
      "sit",
      "suicide",
      "wave",
    ]);
    expect(context.helpTables[0]!.some((entry) => entry.adminOnly)).toBeFalse();
  });

  test("separates each command's arguments from its name", () => {
    const context = fakeContext({}, { isAdmin: true });
    runChatCommand("/help", context);
    const item = context.helpTables[0]!.find((entry) => entry.name === "item");
    expect(item?.arguments).toBe("<item> [quantity] [player]");
  });
});

describe("filterChatCommandHelpForViewer", () => {
  const rows: IChatCommandHelpEntry[] = [
    { name: "ping", arguments: "", description: "Ping.", aliases: [], adminOnly: false },
    { name: "time", arguments: "<t>", description: "Time.", aliases: [], adminOnly: true },
  ];

  test("keeps every row for an admin", () => {
    expect(filterChatCommandHelpForViewer(rows, true)).toEqual(rows);
  });

  test("drops admin-only rows for everyone else", () => {
    expect(
      filterChatCommandHelpForViewer(rows, false).map((row) => row.name),
    ).toEqual(["ping"]);
  });
});

describe("listChatCommandHelp", () => {
  const noop = (): void => {};

  test("defaults the optional fields", () => {
    const commands: Record<string, IChatCommandDefinition> = {
      zap: { usage: "/zap <target>", description: "Zap.", run: noop },
    };
    expect(listChatCommandHelp(commands)).toEqual([
      {
        name: "zap",
        arguments: "<target>",
        description: "Zap.",
        aliases: [],
        adminOnly: false,
      },
    ]);
  });

  test("every registered command's usage starts with its own name", () => {
    for (const [name, command] of Object.entries(CHAT_COMMANDS)) {
      expect(() => usageArguments(name, command.usage)).not.toThrow();
    }
  });

  test("refuses a usage that names a different command", () => {
    expect(() => usageArguments("time", "/timer <x>")).toThrow();
    expect(() => usageArguments("time", "/weather")).toThrow();
  });
});

describe("indexChatCommandsByName", () => {
  const noop = (): void => {};

  test("resolves names and aliases to the same command", () => {
    const exit: IChatCommandDefinition = {
      usage: "/exit",
      description: "Leave.",
      aliases: ["quit"],
      run: noop,
    };
    const byName = indexChatCommandsByName({ exit });
    expect(byName.get("exit")).toBe(exit);
    expect(byName.get("quit")).toBe(exit);
  });

  test("refuses an alias that collides with another command", () => {
    expect(() =>
      indexChatCommandsByName({
        exit: { usage: "/exit", description: "Leave.", aliases: ["help"], run: noop },
        help: { usage: "/help", description: "Help.", run: noop },
      }),
    ).toThrow("registered twice");
  });
});

describe("/clear", () => {
  test("clears the local chat history without talking to the server", () => {
    const context = fakeContext();
    runChatCommand("/clear", context);
    expect(context.clears).toBe(1);
    expect(context.systemMessages).toEqual([]);
  });
});

describe("/suicide", () => {
  test("asks the server to kill the local player and says so", () => {
    const requests: SuicideRequest[] = [];
    const context = fakeContext({
      suicide: (request: SuicideRequest): void => {
        requests.push(request);
      },
    });
    const before: number = Date.now();
    runChatCommand("/suicide", context);

    expect(requests).toHaveLength(1);
    expect(requests[0]!.type).toBe("suicide");
    expect(requests[0]!.uid).toBe(LOCAL_UID);
    expect(requests[0]!.timestamp).toBeGreaterThanOrEqual(before);
    expect(context.systemMessages).toEqual(["Respawning..."]);
    expect(context.disconnects).toBe(0);
  });
});

describe("/exit", () => {
  test("disconnects from the game server", () => {
    const context = fakeContext();
    runChatCommand("/exit", context);
    expect(context.disconnects).toBe(1);
    expect(context.systemMessages).toEqual([
      "Disconnecting from the game server...",
    ]);
  });

  test("/disconnect is an alias", () => {
    const context = fakeContext();
    runChatCommand("/Disconnect", context);
    expect(context.disconnects).toBe(1);
    expect(context.systemMessages).toEqual([
      "Disconnecting from the game server...",
    ]);
  });
});

describe("parseDaylightCycleArgument", () => {
  test("resolves named times of day", () => {
    expect(parseDaylightCycleArgument("sunrise")).toBe(SUNRISE_PHASE);
    expect(parseDaylightCycleArgument("NOON")).toBe(NOON_PHASE);
    expect(parseDaylightCycleArgument("midnight")).toBe(MIDNIGHT_PHASE);
  });

  test("accepts a raw daylight cycle value in [0, 1]", () => {
    expect(parseDaylightCycleArgument("0")).toBe(0);
    expect(parseDaylightCycleArgument("0.3")).toBe(0.3);
    expect(parseDaylightCycleArgument("1")).toBe(1);
  });

  test("rejects anything else", () => {
    expect(parseDaylightCycleArgument("-0.1")).toBeNull();
    expect(parseDaylightCycleArgument("1.5")).toBeNull();
    expect(parseDaylightCycleArgument("elevenses")).toBeNull();
    expect(parseDaylightCycleArgument("")).toBeNull();
  });
});

describe("/time", () => {
  /** Capture what the command asks the connection to set. */
  function setTimeContext(response: SetTimeResponse): ReturnType<
    typeof fakeContext
  > & {
    calls: { daylight_cycle: number; world: string | undefined }[];
  } {
    const calls: { daylight_cycle: number; world: string | undefined }[] = [];
    const context = fakeContext({
      setTime: (
        daylight_cycle: number,
        world: string | undefined,
      ): Promise<SetTimeResponse> => {
        calls.push({ daylight_cycle, world });
        return Promise.resolve(response);
      },
    });
    return { ...context, calls };
  }

  test("sets a named time of day in every world", async () => {
    const context = setTimeContext({
      ok: true,
      daylight_cycle: NOON_PHASE,
      worlds: ["lorahworld"],
    });
    runChatCommand("/time noon", context);
    await flush();

    expect(context.calls).toEqual([
      { daylight_cycle: NOON_PHASE, world: undefined },
    ]);
    expect(context.systemMessages).toEqual([
      "Set the time to 0.25 in lorahworld.",
    ]);
  });

  test("passes a named world through", async () => {
    const context = setTimeContext({
      ok: true,
      daylight_cycle: 0.5,
      worlds: ["other_world"],
    });
    runChatCommand("/time 0.5 other_world", context);
    await flush();
    expect(context.calls).toEqual([
      { daylight_cycle: 0.5, world: "other_world" },
    ]);
  });

  test("prints the server's refusal for a non-admin", async () => {
    const context = setTimeContext({
      ok: false,
      reason: "Only admins can set the time.",
    });
    runChatCommand("/time midnight", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not set the time: Only admins can set the time.",
    ]);
  });

  test("explains itself when given no time", async () => {
    const context = setTimeContext({ ok: false, reason: "unused" });
    runChatCommand("/time", context);
    await flush();
    expect(context.calls).toHaveLength(0);
    expect(context.systemMessages[0]).toContain("Usage: /time");
  });

  test("rejects a time it cannot parse without asking the server", async () => {
    const context = setTimeContext({ ok: false, reason: "unused" });
    runChatCommand("/time elevenses", context);
    await flush();
    expect(context.calls).toHaveLength(0);
    expect(context.systemMessages[0]).toContain("is not a time of day");
  });
});

describe("/world", () => {
  /** Capture what the command asks the connection to swap. */
  function swapWorldContext(response: SwapWorldResponse): ReturnType<
    typeof fakeContext
  > & {
    calls: { world: string; create: boolean }[];
  } {
    const calls: { world: string; create: boolean }[] = [];
    const context = fakeContext({
      swapWorld: (
        world: string,
        create: boolean,
      ): Promise<SwapWorldResponse> => {
        calls.push({ world, create });
        return Promise.resolve(response);
      },
    });
    return { ...context, calls };
  }

  test("swaps to an existing world", async () => {
    const context = swapWorldContext({
      ok: true,
      world: "far_realm",
      created: false,
    });
    runChatCommand("/world far_realm", context);
    await flush();

    expect(context.calls).toEqual([{ world: "far_realm", create: false }]);
    expect(context.systemMessages).toEqual([
      "Traveling to world 'far_realm'...",
    ]);
  });

  test("passes the create option through and reports the creation", async () => {
    const context = swapWorldContext({
      ok: true,
      world: "fresh_world",
      created: true,
    });
    runChatCommand("/world fresh_world create", context);
    await flush();

    expect(context.calls).toEqual([{ world: "fresh_world", create: true }]);
    expect(context.systemMessages).toEqual([
      "Creating world 'fresh_world' and traveling there...",
    ]);
  });

  test("prints the server's refusal for a non-admin", async () => {
    const context = swapWorldContext({
      ok: false,
      reason: "Only admins can swap worlds.",
    });
    runChatCommand("/world far_realm", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not swap worlds: Only admins can swap worlds.",
    ]);
  });

  test("explains itself when given no world", async () => {
    const context = swapWorldContext({ ok: false, reason: "unused" });
    runChatCommand("/world", context);
    await flush();
    expect(context.calls).toHaveLength(0);
    expect(context.systemMessages[0]).toContain("Usage: /world");
  });

  test("rejects an invalid world id without asking the server", async () => {
    const context = swapWorldContext({ ok: false, reason: "unused" });
    runChatCommand(`/world ${"x".repeat(64)}`, context);
    await flush();
    expect(context.calls).toHaveLength(0);
    expect(context.systemMessages[0]).toContain("is not a valid world id");
  });

  test("rejects an unknown option without asking the server", async () => {
    const context = swapWorldContext({ ok: false, reason: "unused" });
    runChatCommand("/world far_realm delete", context);
    await flush();
    expect(context.calls).toHaveLength(0);
    expect(context.systemMessages[0]).toContain("Unknown option 'delete'");
  });
});

describe("/heal", () => {
  function healContext(response: HealPlayerResponse): ReturnType<
    typeof fakeContext
  > & { requests: HealPlayerRequest[] } {
    const requests: HealPlayerRequest[] = [];
    const context = fakeContext({
      healPlayer: (request: HealPlayerRequest): Promise<HealPlayerResponse> => {
        requests.push(request);
        return Promise.resolve(response);
      },
    });
    return { ...context, requests };
  }

  test("heals yourself when no player is named", async () => {
    const context = healContext({
      ok: true,
      target: { uid: crypto.randomUUID(), character_name: "me", world: "lorahworld" },
      health: 100,
      max_health: 100,
    });
    runChatCommand("/heal", context);
    await flush();
    expect(context.requests).toEqual([{}]);
    expect(context.systemMessages).toEqual(["Healed you to 100/100."]);
  });

  test("names a player, keeping spaces in their character name", async () => {
    const context = healContext({
      ok: true,
      target: {
        uid: crypto.randomUUID(),
        character_name: "Bob the Builder",
        world: "other_world",
      },
      health: 100,
      max_health: 100,
    });
    runChatCommand("/heal bob   the builder", context);
    await flush();
    expect(context.requests).toEqual([{ target: "bob the builder" }]);
    expect(context.systemMessages).toEqual([
      "Healed Bob the Builder to 100/100.",
    ]);
  });

  test("prints the server's refusal", async () => {
    const context = healContext({
      ok: false,
      reason: "Only admins can heal players.",
    });
    runChatCommand("/heal", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not heal: Only admins can heal players.",
    ]);
  });

  test("reports a timeout as a system message", async () => {
    const context = fakeContext({
      healPlayer: (): Promise<HealPlayerResponse> =>
        Promise.reject(new Error("No response from the server within 5000ms.")),
    });
    runChatCommand("/heal", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Healing failed: No response from the server within 5000ms.",
    ]);
  });
});

describe("parseGiveItemArguments", () => {
  test("nothing means one item for yourself", () => {
    expect(parseGiveItemArguments([])).toEqual({ ok: true });
  });

  test("a leading number is the quantity, the rest the player", () => {
    expect(parseGiveItemArguments(["5"])).toEqual({ ok: true, quantity: 5 });
    expect(parseGiveItemArguments(["5", "Bob", "the", "Builder"])).toEqual({
      ok: true,
      quantity: 5,
      target: "Bob the Builder",
    });
  });

  test("a non-numeric first argument is the start of the player's name", () => {
    expect(parseGiveItemArguments(["Bob", "the", "Builder"])).toEqual({
      ok: true,
      target: "Bob the Builder",
    });
  });

  test("rejects a zero or oversized quantity", () => {
    expect(parseGiveItemArguments(["0"]).ok).toBeFalse();
    expect(parseGiveItemArguments([String(GIVE_ITEM_MAX_QUANTITY + 1)]).ok).toBeFalse();
    expect(parseGiveItemArguments([String(GIVE_ITEM_MAX_QUANTITY)])).toEqual({
      ok: true,
      quantity: GIVE_ITEM_MAX_QUANTITY,
    });
  });
});

describe("/item", () => {
  function itemContext(response: GiveItemResponse): ReturnType<
    typeof fakeContext
  > & { requests: GiveItemRequest[] } {
    const requests: GiveItemRequest[] = [];
    const context = fakeContext({
      giveItem: (request: GiveItemRequest): Promise<GiveItemResponse> => {
        requests.push(request);
        return Promise.resolve(response);
      },
    });
    return { ...context, requests };
  }

  const target = {
    uid: crypto.randomUUID(),
    character_name: "Bob the Builder",
    world: "lorahworld",
  };

  test("gives one item to yourself by default", async () => {
    const context = itemContext({
      ok: true,
      target,
      item_type_id: "dirt_block",
      given: 1,
      remaining: 0,
    });
    runChatCommand("/item dirt_block", context);
    await flush();
    expect(context.requests).toEqual([{ item_type_id: "dirt_block" }]);
    expect(context.systemMessages).toEqual(["Gave you 1 × Dirt Block."]);
  });

  test("passes the quantity and player through and names the player", async () => {
    const context = itemContext({
      ok: true,
      target,
      item_type_id: "stone_block",
      given: 64,
      remaining: 6,
    });
    runChatCommand("/item Stone_Block 70 bob the builder", context);
    await flush();
    expect(context.requests).toEqual([
      { item_type_id: "stone_block", quantity: 70, target: "bob the builder" },
    ]);
    expect(context.systemMessages).toEqual([
      "Gave Bob the Builder 64 × Stone Block. 6 did not fit — their inventory is full.",
    ]);
  });

  test("prints the usage without an item", async () => {
    const context = itemContext({ ok: false, reason: "unused" });
    runChatCommand("/item", context);
    await flush();
    expect(context.requests).toHaveLength(0);
    expect(context.systemMessages).toEqual([
      "Usage: /item <item> [quantity] [player]",
    ]);
  });

  test("lists the item ids for an unknown item without asking the server", async () => {
    const context = itemContext({ ok: false, reason: "unused" });
    runChatCommand("/item diamond_sword", context);
    await flush();
    expect(context.requests).toHaveLength(0);
    expect(context.systemMessages).toHaveLength(1);
    expect(context.systemMessages[0]).toStartWith("Unknown item 'diamond_sword'. Items: tree_stick,");
    expect(context.systemMessages[0]).toContain("dirt_block");
  });

  test("rejects a bad quantity without asking the server", async () => {
    const context = itemContext({ ok: false, reason: "unused" });
    runChatCommand("/item dirt_block 0", context);
    await flush();
    expect(context.requests).toHaveLength(0);
    expect(context.systemMessages).toEqual([
      `The quantity must be between 1 and ${GIVE_ITEM_MAX_QUANTITY}. Usage: /item <item> [quantity] [player]`,
    ]);
  });

  test("prints the server's refusal", async () => {
    const context = itemContext({
      ok: false,
      reason: "Bob the Builder's inventory is full.",
    });
    runChatCommand("/item dirt_block 1 Bob the Builder", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not give the item: Bob the Builder's inventory is full.",
    ]);
  });
});

describe("/portal", () => {
  beforeEach(() => {
    usePortalDestinationStore.getState().clearDestination();
  });

  test("sets the portal destination for placed portal blocks", () => {
    const context = fakeContext();
    runChatCommand("/portal far_realm", context);
    expect(usePortalDestinationStore.getState().destination).toBe("far_realm");
    expect(context.systemMessages).toEqual([
      "Portal blocks you place will now lead to world 'far_realm'.",
    ]);
  });

  test("reports the current destination when given no argument", () => {
    const context = fakeContext();
    runChatCommand("/portal", context);
    expect(context.systemMessages[0]).toContain("No portal destination set");

    usePortalDestinationStore.getState().setDestination("far_realm");
    runChatCommand("/portal", context);
    expect(context.systemMessages[1]).toBe(
      "Portal blocks you place lead to world 'far_realm'.",
    );
  });

  test("clears the destination", () => {
    usePortalDestinationStore.getState().setDestination("far_realm");
    const context = fakeContext();
    runChatCommand("/portal clear", context);
    expect(usePortalDestinationStore.getState().destination).toBeNull();
    expect(context.systemMessages).toEqual([
      "Cleared the portal destination.",
    ]);
  });

  test("rejects an invalid world id", () => {
    const context = fakeContext();
    runChatCommand(`/portal ${"x".repeat(64)}`, context);
    expect(usePortalDestinationStore.getState().destination).toBeNull();
    expect(context.systemMessages[0]).toContain("is not a valid world id");
  });
});

describe("/mobs", () => {
  /** Capture what the command asks the connection to set. */
  function setMobSpawningContext(response: SetMobSpawningResponse): ReturnType<
    typeof fakeContext
  > & {
    calls: { mob_spawning: string; world: string | undefined }[];
  } {
    const calls: { mob_spawning: string; world: string | undefined }[] = [];
    const context = fakeContext({
      setMobSpawning: (
        mob_spawning: string,
        world: string | undefined,
      ): Promise<SetMobSpawningResponse> => {
        calls.push({ mob_spawning, world });
        return Promise.resolve(response);
      },
    });
    return { ...context, calls };
  }

  test("sets mob spawning in every world", async () => {
    const context = setMobSpawningContext({
      ok: true,
      mob_spawning: "peaceful",
      worlds: ["lorahworld"],
      live_worlds: ["lorahworld"],
    });
    runChatCommand("/mobs peaceful", context);
    await flush();

    expect(context.calls).toEqual([{ mob_spawning: "peaceful", world: undefined }]);
    expect(context.systemMessages).toEqual([
      "Set mob spawning to peaceful in lorahworld.",
    ]);
  });

  test("accepts no-mobs", async () => {
    const context = setMobSpawningContext({
      ok: true,
      mob_spawning: "no-mobs",
      worlds: ["lorahworld"],
      live_worlds: ["lorahworld"],
    });
    runChatCommand("/mobs NO-MOBS", context);
    await flush();
    expect(context.calls).toEqual([{ mob_spawning: "no-mobs", world: undefined }]);
    expect(context.systemMessages).toEqual([
      "Set mob spawning to no-mobs in lorahworld.",
    ]);
  });

  test("passes a named world through and lowercases the setting", async () => {
    const context = setMobSpawningContext({
      ok: true,
      mob_spawning: "standard",
      worlds: ["other_world"],
      live_worlds: ["other_world"],
    });
    runChatCommand("/mobs Standard other_world", context);
    await flush();
    expect(context.calls).toEqual([{ mob_spawning: "standard", world: "other_world" }]);
  });

  test("names the worlds that were not loaded", async () => {
    const context = setMobSpawningContext({
      ok: true,
      mob_spawning: "peaceful",
      worlds: ["lorahworld", "dungeon"],
      live_worlds: ["lorahworld"],
    });
    runChatCommand("/mobs peaceful", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Set mob spawning to peaceful in lorahworld, dungeon. dungeon is not loaded and will start that way.",
    ]);
  });

  test("prints the server's refusal for a non-admin", async () => {
    const context = setMobSpawningContext({
      ok: false,
      reason: "Only admins can set mob spawning.",
    });
    runChatCommand("/mobs peaceful", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not set mob spawning: Only admins can set mob spawning.",
    ]);
  });

  test("explains itself when given no setting", async () => {
    const context = setMobSpawningContext({ ok: false, reason: "unused" });
    runChatCommand("/mobs", context);
    await flush();
    expect(context.calls).toHaveLength(0);
    expect(context.systemMessages[0]).toContain("Usage: /mobs");
  });

  test("rejects a setting it does not know without asking the server", async () => {
    const context = setMobSpawningContext({ ok: false, reason: "unused" });
    runChatCommand("/mobs hostile", context);
    await flush();
    expect(context.calls).toHaveLength(0);
    expect(context.systemMessages[0]).toContain("hostile");
  });
});

describe("/weather", () => {
  /** Capture what the command asks the connection to set. */
  function setWeatherContext(response: SetWeatherResponse): ReturnType<
    typeof fakeContext
  > & {
    calls: { weather: string; world: string | undefined }[];
  } {
    const calls: { weather: string; world: string | undefined }[] = [];
    const context = fakeContext({
      setWeather: (
        weather: string,
        world: string | undefined,
      ): Promise<SetWeatherResponse> => {
        calls.push({ weather, world });
        return Promise.resolve(response);
      },
    });
    return { ...context, calls };
  }

  test("sets the weather in every loaded world", async () => {
    const context = setWeatherContext({
      ok: true,
      weather: "rain",
      worlds: ["lorahworld"],
      unsupported_worlds: [],
    });
    runChatCommand("/weather rain", context);
    await flush();

    expect(context.calls).toEqual([{ weather: "rain", world: undefined }]);
    expect(context.systemMessages).toEqual([
      "Set the weather to rain in lorahworld.",
    ]);
  });

  test("passes a named world through and lowercases the condition", async () => {
    const context = setWeatherContext({
      ok: true,
      weather: "cloudy",
      worlds: ["other_world"],
      unsupported_worlds: [],
    });
    runChatCommand("/weather Cloudy other_world", context);
    await flush();
    expect(context.calls).toEqual([{ weather: "cloudy", world: "other_world" }]);
  });

  test("names the worlds whose atmosphere could not have the weather", async () => {
    const context = setWeatherContext({
      ok: true,
      weather: "rain",
      worlds: ["lorahworld"],
      unsupported_worlds: ["dungeon"],
    });
    runChatCommand("/weather rain", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Set the weather to rain in lorahworld. Skipped dungeon: atmosphere cannot have rain.",
    ]);
  });

  test("prints the server's refusal for a non-admin", async () => {
    const context = setWeatherContext({
      ok: false,
      reason: "Only admins can set the weather.",
    });
    runChatCommand("/weather clear", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not set the weather: Only admins can set the weather.",
    ]);
  });

  test("explains itself when given no condition", async () => {
    const context = setWeatherContext({ ok: false, reason: "unused" });
    runChatCommand("/weather", context);
    await flush();
    expect(context.calls).toHaveLength(0);
    expect(context.systemMessages[0]).toContain("Usage: /weather");
  });

  test("rejects a condition it does not know without asking the server", async () => {
    const context = setWeatherContext({ ok: false, reason: "unused" });
    runChatCommand("/weather snow", context);
    await flush();
    expect(context.calls).toHaveLength(0);
    expect(context.systemMessages[0]).toContain("snow");
  });

  test("reports a server that never answers", async () => {
    const context = fakeContext({
      setWeather: (): Promise<SetWeatherResponse> =>
        Promise.reject(new Error("No response from the server within 5000ms.")),
    });
    runChatCommand("/weather rain", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Setting the weather failed: No response from the server within 5000ms.",
    ]);
  });
});

describe("/ondeath", () => {
  /** Capture what the command asks the connection to set. */
  function setInventoryOnDeathContext(
    response: SetInventoryOnDeathResponse,
  ): ReturnType<typeof fakeContext> & {
    calls: { inventory_on_death: string; world: string | undefined }[];
  } {
    const calls: { inventory_on_death: string; world: string | undefined }[] = [];
    const context = fakeContext({
      setInventoryOnDeath: (
        inventory_on_death: string,
        world: string | undefined,
      ): Promise<SetInventoryOnDeathResponse> => {
        calls.push({ inventory_on_death, world });
        return Promise.resolve(response);
      },
    });
    return { ...context, calls };
  }

  test("sets the rule in every world", async () => {
    const context = setInventoryOnDeathContext({
      ok: true,
      inventory_on_death: "drop_all",
      worlds: ["lorahworld"],
      live_worlds: ["lorahworld"],
    });
    runChatCommand("/ondeath drop_all", context);
    await flush();

    expect(context.calls).toEqual([{ inventory_on_death: "drop_all", world: undefined }]);
    expect(context.systemMessages).toEqual([
      "Set inventory on death to drop_all in lorahworld.",
    ]);
  });

  test("passes a named world through and lowercases the rule", async () => {
    const context = setInventoryOnDeathContext({
      ok: true,
      inventory_on_death: "keep_equipment",
      worlds: ["other_world"],
      live_worlds: [],
    });
    runChatCommand("/ondeath Keep_Equipment other_world", context);
    await flush();
    expect(context.calls).toEqual([{ inventory_on_death: "keep_equipment", world: "other_world" }]);
    expect(context.systemMessages).toEqual([
      "Set inventory on death to keep_equipment in other_world. other_world is not loaded and will start that way.",
    ]);
  });

  test("prints the server's refusal for a non-admin", async () => {
    const context = setInventoryOnDeathContext({
      ok: false,
      reason: "Only admins can set what happens to inventories on death.",
    });
    runChatCommand("/ondeath drop_all", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not set inventory on death: Only admins can set what happens to inventories on death.",
    ]);
  });

  test("explains itself when given no rule", async () => {
    const context = setInventoryOnDeathContext({ ok: false, reason: "unused" });
    runChatCommand("/ondeath", context);
    await flush();
    expect(context.calls).toHaveLength(0);
    expect(context.systemMessages[0]).toContain("Usage: /ondeath");
  });

  test("rejects a rule it does not know without asking the server", async () => {
    const context = setInventoryOnDeathContext({ ok: false, reason: "unused" });
    runChatCommand("/ondeath drop_some", context);
    await flush();
    expect(context.calls).toHaveLength(0);
    expect(context.systemMessages[0]).toContain("drop_some");
  });
});

describe("/building", () => {
  /** Capture what the command asks the connection to set. */
  function setBuildingContext(
    response: SetBuildingResponse,
  ): ReturnType<typeof fakeContext> & {
    calls: { building: string; world: string | undefined }[];
  } {
    const calls: { building: string; world: string | undefined }[] = [];
    const context = fakeContext({
      setBuilding: (building: string, world: string | undefined): Promise<SetBuildingResponse> => {
        calls.push({ building, world });
        return Promise.resolve(response);
      },
    });
    return { ...context, calls };
  }

  test("switches building in every world but the dungeons", async () => {
    const context = setBuildingContext({
      ok: true,
      building: "disabled",
      worlds: ["lorahworld"],
      live_worlds: ["lorahworld"],
    });
    runChatCommand("/building disabled", context);
    await flush();
    expect(context.calls).toEqual([{ building: "disabled", world: undefined }]);
    expect(context.systemMessages).toEqual(["Building disabled in lorahworld."]);
  });

  test("passes a named world through and lowercases the setting", async () => {
    const context = setBuildingContext({
      ok: true,
      building: "enabled",
      worlds: ["dungeon-abc"],
      live_worlds: [],
    });
    runChatCommand("/building Enabled dungeon-abc", context);
    await flush();
    expect(context.calls).toEqual([{ building: "enabled", world: "dungeon-abc" }]);
    expect(context.systemMessages).toEqual([
      "Building enabled in dungeon-abc. dungeon-abc is not loaded and will start that way.",
    ]);
  });

  test("prints the server's refusal, and explains a missing or unknown setting itself", async () => {
    const refused = setBuildingContext({ ok: false, reason: "Only admins can switch building." });
    runChatCommand("/building disabled", refused);
    await flush();
    expect(refused.systemMessages).toEqual([
      "Could not switch building: Only admins can switch building.",
    ]);

    const context = setBuildingContext({ ok: false, reason: "unused" });
    runChatCommand("/building", context);
    runChatCommand("/building creative", context);
    await flush();
    expect(context.calls).toHaveLength(0);
    expect(context.systemMessages[0]).toContain("Usage: /building");
    expect(context.systemMessages[1]).toContain("creative");
  });
});

describe("/pvp", () => {
  /** Capture what the command asks the connection to set. */
  function setPvpContext(
    response: SetPvpResponse,
  ): ReturnType<typeof fakeContext> & {
    calls: { pvp: string; world: string | undefined }[];
  } {
    const calls: { pvp: string; world: string | undefined }[] = [];
    const context = fakeContext({
      setPvp: (pvp: string, world: string | undefined): Promise<SetPvpResponse> => {
        calls.push({ pvp, world });
        return Promise.resolve(response);
      },
    });
    return { ...context, calls };
  }

  test("switches PvP in every world when none is named", async () => {
    const context = setPvpContext({
      ok: true,
      pvp: "disabled",
      worlds: ["lorahworld", "dungeon-abc"],
      live_worlds: ["lorahworld", "dungeon-abc"],
    });
    runChatCommand("/pvp disabled", context);
    await flush();
    expect(context.calls).toEqual([{ pvp: "disabled", world: undefined }]);
    expect(context.systemMessages).toEqual(["PvP disabled in lorahworld, dungeon-abc."]);
  });

  test("passes a named world through and lowercases the setting", async () => {
    const context = setPvpContext({
      ok: true,
      pvp: "enabled",
      worlds: ["other_world"],
      live_worlds: [],
    });
    runChatCommand("/pvp Enabled other_world", context);
    await flush();
    expect(context.calls).toEqual([{ pvp: "enabled", world: "other_world" }]);
    expect(context.systemMessages).toEqual([
      "PvP enabled in other_world. other_world is not loaded and will start that way.",
    ]);
  });

  test("prints the server's refusal, and explains a missing or unknown setting itself", async () => {
    const refused = setPvpContext({
      ok: false,
      reason: "Only admins can set whether players may hurt each other.",
    });
    runChatCommand("/pvp disabled", refused);
    await flush();
    expect(refused.systemMessages).toEqual([
      "Could not switch PvP: Only admins can set whether players may hurt each other.",
    ]);

    const context = setPvpContext({ ok: false, reason: "unused" });
    runChatCommand("/pvp", context);
    runChatCommand("/pvp on", context);
    await flush();
    expect(context.calls).toHaveLength(0);
    expect(context.systemMessages[0]).toContain("Usage: /pvp");
    expect(context.systemMessages[1]).toContain("'on' is not a PvP setting");
  });
});

describe("/dungeonportals", () => {
  /** Capture what the command asks the connection to set. */
  function setDungeonPortalsContext(
    response: SetDungeonPortalsResponse,
  ): ReturnType<typeof fakeContext> & {
    calls: { dungeon_portals: string; world: string | undefined }[];
  } {
    const calls: { dungeon_portals: string; world: string | undefined }[] = [];
    const context = fakeContext({
      setDungeonPortals: (
        dungeon_portals: string,
        world: string | undefined,
      ): Promise<SetDungeonPortalsResponse> => {
        calls.push({ dungeon_portals, world });
        return Promise.resolve(response);
      },
    });
    return { ...context, calls };
  }

  test("switches rifts in every world", async () => {
    const context = setDungeonPortalsContext({
      ok: true,
      dungeon_portals: "disabled",
      worlds: ["lorahworld"],
      live_worlds: ["lorahworld"],
    });
    runChatCommand("/dungeonportals disabled", context);
    await flush();

    expect(context.calls).toEqual([{ dungeon_portals: "disabled", world: undefined }]);
    expect(context.systemMessages).toEqual(["Dungeon portals disabled in lorahworld."]);
  });

  test("passes a named world through and lowercases the setting", async () => {
    const context = setDungeonPortalsContext({
      ok: true,
      dungeon_portals: "enabled",
      worlds: ["other_world"],
      live_worlds: [],
    });
    runChatCommand("/dungeonportals Enabled other_world", context);
    await flush();
    expect(context.calls).toEqual([{ dungeon_portals: "enabled", world: "other_world" }]);
    expect(context.systemMessages).toEqual([
      "Dungeon portals enabled in other_world. other_world is not loaded and will start that way.",
    ]);
  });

  test("prints the server's refusal for a non-admin", async () => {
    const context = setDungeonPortalsContext({
      ok: false,
      reason: "Only admins can switch dungeon portals on or off.",
    });
    runChatCommand("/dungeonportals enabled", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not set dungeon portals: Only admins can switch dungeon portals on or off.",
    ]);
  });

  test("explains itself when given no setting, and rejects one it does not know", async () => {
    const context = setDungeonPortalsContext({ ok: false, reason: "unused" });
    runChatCommand("/dungeonportals", context);
    runChatCommand("/dungeonportals sometimes", context);
    await flush();
    expect(context.calls).toHaveLength(0);
    expect(context.systemMessages[0]).toContain("Usage: /dungeonportals");
    expect(context.systemMessages[1]).toContain("sometimes");
  });
});

const AUTHED_UID_FOR_RIFT = "33333333-3333-4333-8333-333333333333" as const;

describe("/rift", () => {
  function riftContext(): ReturnType<typeof fakeContext> & {
    requests: OpenDungeonPortalRequest[];
  } {
    const requests: OpenDungeonPortalRequest[] = [];
    const context = fakeContext({
      openDungeonPortal: (
        request: OpenDungeonPortalRequest,
      ): Promise<OpenDungeonPortalResponse> => {
        requests.push(request);
        return Promise.resolve({
          ok: true,
          target: { uid: AUTHED_UID_FOR_RIFT, character_name: "Bob", world: "lorahworld" },
          dungeon_type_id: request.dungeon_type_id ?? "catacombs",
          dungeon_world_id: "dungeon-abcdefghijkl",
          position: [4, 0, 9],
        });
      },
    });
    return { ...context, requests };
  }

  test("opens a rift to a random dungeon beside the requester", async () => {
    const context = riftContext();
    runChatCommand("/rift", context);
    await flush();
    expect(context.requests).toEqual([{}]);
    expect(context.systemMessages).toEqual([
      "A rift to The Catacombs opened beside you at (4, 0, 9).",
    ]);
  });

  test("reads a first word naming a dungeon as the dungeon, the rest as the player", async () => {
    const context = riftContext();
    runChatCommand("/rift Old_Crypt Bob", context);
    runChatCommand("/rift Bob", context);
    await flush();
    expect(context.requests).toEqual([
      { dungeon_type_id: "old_crypt", target: "Bob" },
      { target: "Bob" },
    ]);
    expect(context.systemMessages[0]).toBe("A rift to The Old Crypt opened beside Bob at (4, 0, 9).");
  });
});

describe("/announce", () => {
  function announceContext(
    answer: () => Promise<SendServerAnnouncementResponse>,
  ): ReturnType<typeof fakeContext> & {
    requests: SendServerAnnouncementRequest[];
  } {
    const requests: SendServerAnnouncementRequest[] = [];
    const context = fakeContext({
      sendServerAnnouncement: (
        request: SendServerAnnouncementRequest,
      ): Promise<SendServerAnnouncementResponse> => {
        requests.push(request);
        return answer();
      },
    });
    return { ...context, requests };
  }

  test("sends the rest of the line and reports how many players it reached", async () => {
    const context = announceContext(() =>
      Promise.resolve({ ok: true, recipients: 3 }),
    );
    runChatCommand("/announce Server restarts in 5 minutes!", context);
    await flush();
    expect(context.requests).toEqual([
      { message: "Server restarts in 5 minutes!" },
    ]);
    expect(context.systemMessages).toEqual(["Announced to 3 players."]);
  });

  test("says 'player' for a single recipient", async () => {
    const context = announceContext(() =>
      Promise.resolve({ ok: true, recipients: 1 }),
    );
    runChatCommand("/announce hi", context);
    await flush();
    expect(context.systemMessages).toEqual(["Announced to 1 player."]);
  });

  test("prints the server's refusal for a non-admin", async () => {
    const context = announceContext(() =>
      Promise.resolve({
        ok: false,
        reason: "Only admins can make announcements.",
      }),
    );
    runChatCommand("/announce hi", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not announce: Only admins can make announcements.",
    ]);
  });

  test("explains itself without a message and asks nothing of the server", async () => {
    const context = announceContext(() =>
      Promise.resolve({ ok: true, recipients: 0 }),
    );
    runChatCommand("/announce", context);
    runChatCommand("/announce    ", context);
    await flush();
    expect(context.requests).toHaveLength(0);
    expect(context.systemMessages).toEqual([
      "Usage: /announce <message>",
      "Usage: /announce <message>",
    ]);
  });

  test("reports a server that never answers", async () => {
    const context = announceContext(() =>
      Promise.reject(new Error("No response from the server within 5000ms.")),
    );
    runChatCommand("/announce hi", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Announcing failed: No response from the server within 5000ms.",
    ]);
  });
});
