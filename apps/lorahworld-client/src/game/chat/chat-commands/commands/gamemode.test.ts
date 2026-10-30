import { describe, expect, test } from "bun:test";
import type GameServerConnection from "@/lib/GameServerConnection";
import type {
  SetGameModeRequest,
  SetGameModeResponse,
} from "@lorahworld/common/SocketEvents";
import { runChatCommand, type IChatCommandContext } from "../../chat-commands";
import { parseGameModeArguments } from "./gamemode";

const flush = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

const target = {
  uid: crypto.randomUUID(),
  character_name: "Bob the Builder",
  world: "lorahworld",
};

function gameModeContext(response: SetGameModeResponse | Error): IChatCommandContext & {
  requests: SetGameModeRequest[];
  systemMessages: string[];
} {
  const requests: SetGameModeRequest[] = [];
  const systemMessages: string[] = [];
  const connection: Partial<GameServerConnection> = {
    setGameMode: (request: SetGameModeRequest): Promise<SetGameModeResponse> => {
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

describe("parseGameModeArguments", () => {
  test("reads the mode, in any case, and the player after it", () => {
    expect(parseGameModeArguments(["Spectator"])).toEqual({ game_mode: "spectator" });
    expect(parseGameModeArguments(["Map-Editor"])).toEqual({ game_mode: "map-editor" });
    expect(parseGameModeArguments(["survival", "bob", "the", "builder"])).toEqual({
      game_mode: "survival",
      target: "bob the builder",
    });
  });

  test("refuses a missing or unknown mode", () => {
    expect(parseGameModeArguments([])).toBeNull();
    expect(parseGameModeArguments(["creative"])).toBeNull();
  });
});

describe("/gamemode", () => {
  test("puts you in spectator mode and says so", async () => {
    const context = gameModeContext({ ok: true, target, game_mode: "spectator", previous: "survival" });
    runChatCommand("/gamemode spectator", context);
    await flush();
    expect(context.requests).toEqual([{ game_mode: "spectator" }]);
    expect(context.systemMessages).toEqual(["You are now in Spectator mode."]);
  });

  test("answers to /gm and names the player it switched", async () => {
    const context = gameModeContext({ ok: true, target, game_mode: "survival", previous: "spectator" });
    runChatCommand("/gm survival bob the builder", context);
    await flush();
    expect(context.requests).toEqual([{ game_mode: "survival", target: "bob the builder" }]);
    expect(context.systemMessages).toEqual(["Bob the Builder is now in Survival mode."]);
  });

  test("says when nothing changed", async () => {
    const context = gameModeContext({ ok: true, target, game_mode: "spectator", previous: "spectator" });
    runChatCommand("/gamemode spectator", context);
    await flush();
    expect(context.systemMessages).toEqual(["You are already in Spectator mode."]);
  });

  test("prints the usage, or what is wrong with the mode, without asking the server", () => {
    const context = gameModeContext(new Error("unreachable"));
    runChatCommand("/gamemode", context);
    runChatCommand("/gamemode creative", context);
    expect(context.requests).toEqual([]);
    expect(context.systemMessages).toEqual([
      "Usage: /gamemode <survival|spectator|map-editor> [player]",
      "'creative' is not a game mode: expected one of survival, spectator, map-editor.",
    ]);
  });

  test("prints the server's refusal", async () => {
    const context = gameModeContext({ ok: false, reason: "Only admins can change game modes." });
    runChatCommand("/gamemode spectator", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not set the game mode: Only admins can change game modes.",
    ]);
  });
});
