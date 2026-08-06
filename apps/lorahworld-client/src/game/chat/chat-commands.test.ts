import { describe, expect, test } from "bun:test";
import type GameServerConnection from "@/lib/GameServerConnection";
import {
  parseChatCommandInput,
  runChatCommand,
  type IChatCommandContext,
} from "./chat-commands";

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
  test("reports an unknown command as a system message", () => {
    const context = fakeContext();
    runChatCommand("/warp home", context);
    expect(context.systemMessages).toEqual(["Unknown command: /warp"]);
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
