import { describe, expect, test } from "bun:test";
import type GameServerConnection from "@/lib/GameServerConnection";
import type {
  SetGodModeRequest,
  SetGodModeResponse,
} from "@lorahworld/common/SocketEvents";
import { runChatCommand, type IChatCommandContext } from "../../chat-commands";
import { parseGodModeArguments } from "./god";

const flush = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

const target = {
  uid: crypto.randomUUID(),
  character_name: "Bob the Builder",
  world: "lorahworld",
};

function godContext(response: SetGodModeResponse | Error): IChatCommandContext & {
  requests: SetGodModeRequest[];
  systemMessages: string[];
} {
  const requests: SetGodModeRequest[] = [];
  const systemMessages: string[] = [];
  const connection: Partial<GameServerConnection> = {
    setGodMode: (request: SetGodModeRequest): Promise<SetGodModeResponse> => {
      requests.push(request);
      return response instanceof Error
        ? Promise.reject(response)
        : Promise.resolve(response);
    },
  };
  return {
    connection: connection as GameServerConnection,
    uid: crypto.randomUUID(),
    isAdmin: true,
    addSystemMessage: (text: string): void => {
      systemMessages.push(text);
    },
    addCommandHelp: (): void => {},
    clearHistory: (): void => {},
    disconnect: (): void => {},
    requests,
    systemMessages,
  };
}

describe("parseGodModeArguments", () => {
  test("reads a leading on/off, in any case, and the player after it", () => {
    expect(parseGodModeArguments([])).toEqual({});
    expect(parseGodModeArguments(["ON"])).toEqual({ enabled: true });
    expect(parseGodModeArguments(["off", "bob", "the", "builder"])).toEqual({
      enabled: false,
      target: "bob the builder",
    });
  });

  test("takes anything else as the player, to toggle", () => {
    expect(parseGodModeArguments(["bob", "the", "builder"])).toEqual({
      target: "bob the builder",
    });
  });
});

describe("/god", () => {
  test("toggles god mode for you and says it is on", async () => {
    const context = godContext({ ok: true, target, enabled: true });
    runChatCommand("/god", context);
    await flush();
    expect(context.requests).toEqual([{}]);
    expect(context.systemMessages).toEqual([
      "God mode on for you: nothing can hurt you.",
    ]);
  });

  test("switches it for a named player as asked", async () => {
    const context = godContext({ ok: true, target, enabled: false });
    runChatCommand("/god off bob the builder", context);
    await flush();
    expect(context.requests).toEqual([
      { enabled: false, target: "bob the builder" },
    ]);
    expect(context.systemMessages).toEqual(["God mode off for Bob the Builder."]);
  });

  test("names the player it protects", async () => {
    const context = godContext({ ok: true, target, enabled: true });
    runChatCommand("/god on bob the builder", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "God mode on for Bob the Builder: nothing can hurt them.",
    ]);
  });

  test("prints the server's refusal", async () => {
    const context = godContext({ ok: false, reason: "Only admins can use god mode." });
    runChatCommand("/god on", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not set god mode: Only admins can use god mode.",
    ]);
  });

  test("prints a request that failed outright", async () => {
    const context = godContext(new Error("No response from the server within 5000ms."));
    runChatCommand("/god", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Setting god mode failed: No response from the server within 5000ms.",
    ]);
  });
});
