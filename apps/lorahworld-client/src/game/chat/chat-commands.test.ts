import { beforeEach, describe, expect, test } from "bun:test";
import type GameServerConnection from "@/lib/GameServerConnection";
import {
  parseChatCommandInput,
  parseDaylightCycleArgument,
  runChatCommand,
  type IChatCommandContext,
} from "./chat-commands";
import type {
  SetTimeResponse,
  SwapWorldResponse,
} from "@lorahworld/common/SocketEvents";
import usePortalDestinationStore from "@/stores/usePortalDestinationStore";
import {
  MIDNIGHT_PHASE,
  NOON_PHASE,
  SUNRISE_PHASE,
} from "@lorahworld/common/WorldTime";

const flush = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

function fakeContext(
  connection: Partial<GameServerConnection> = {},
): IChatCommandContext & { systemMessages: string[] } {
  const systemMessages: string[] = [];
  return {
    connection: connection as GameServerConnection,
    addSystemMessage: (text: string): void => {
      systemMessages.push(text);
    },
    systemMessages,
  };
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
  test("lists every registered command with usage and description", () => {
    // The empty connection stub also proves /help never talks to the server.
    const context = fakeContext();
    runChatCommand("/help", context);

    expect(context.systemMessages[0]).toBe("Available commands:");
    const lines: string[] = context.systemMessages.slice(1);
    // One line per command, alphabetical, each "usage — description".
    expect(lines.map((line) => line.split(" ")[0])).toEqual([
      "/help",
      "/ping",
      "/portal",
      "/time",
      "/world",
    ]);
    for (const line of lines) {
      expect(line).toContain(" — ");
    }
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
