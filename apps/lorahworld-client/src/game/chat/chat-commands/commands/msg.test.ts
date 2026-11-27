import { describe, expect, test } from "bun:test";
import type GameServerConnection from "@/lib/GameServerConnection";
import type {
  PrivateMessageParty,
  SendPrivateMessageRequest,
  SendPrivateMessageResponse,
} from "@lorahworld/common/SocketEvents";
import { runChatCommand, type IChatCommandContext } from "../../chat-commands";
import { createMsgChatCommand } from "./msg";
import { createReplyChatCommand, NOBODY_TO_REPLY_TO } from "./reply";

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const WREN: PrivateMessageParty = {
  uid: "33333333-3333-3333-3333-333333333333",
  character_name: "Sir Wren",
};

function whisperContext(response: SendPrivateMessageResponse | Error): IChatCommandContext & {
  requests: SendPrivateMessageRequest[];
  systemMessages: string[];
} {
  const requests: SendPrivateMessageRequest[] = [];
  const systemMessages: string[] = [];
  const connection: Partial<GameServerConnection> = {
    sendPrivateMessage: (request: SendPrivateMessageRequest): Promise<SendPrivateMessageResponse> => {
      requests.push(request);
      return response instanceof Error ? Promise.reject(response) : Promise.resolve(response);
    },
  };
  return {
    connection: connection as GameServerConnection,
    uid: crypto.randomUUID(),
    isAdmin: false,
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

describe("/msg", () => {
  const msg = createMsgChatCommand(() => ["Sir Wren", "Lorah"]);

  test("whispers to an online player whose name has a space, printing nothing itself", async () => {
    const context = whisperContext({ ok: true, to: WREN });
    msg.run(["sir", "wren", "meet", "me", "by", "the", "well"], context);
    await flush();
    expect(context.requests).toEqual([{ to: "Sir Wren", message: "meet me by the well" }]);
    // The line comes back from the server as the echoed privateMessage
    expect(context.systemMessages).toEqual([]);
  });

  test("prints the server's refusal", async () => {
    const context = whisperContext({ ok: false, reason: "No player named 'Bob' is playing right now." });
    msg.run(["Bob", "hi"], context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not whisper: No player named 'Bob' is playing right now.",
    ]);
  });

  test("prints a request that never got an answer", async () => {
    const context = whisperContext(new Error("No response from the server within 5000ms."));
    msg.run(["Lorah", "hi"], context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Whispering failed: No response from the server within 5000ms.",
    ]);
  });

  test("needs a name and a message", async () => {
    const context = whisperContext({ ok: true, to: WREN });
    msg.run(["Lorah"], context);
    await flush();
    expect(context.requests).toEqual([]);
    expect(context.systemMessages).toEqual(["Usage: /msg <player> <message>"]);
  });

  test("runs as /w, /whisper, /tell and /pm from the registry", async () => {
    for (const name of ["msg", "w", "whisper", "tell", "pm"]) {
      const context = whisperContext({ ok: true, to: WREN });
      runChatCommand(`/${name} Nobody hello`, context);
      await flush();
      expect(context.requests).toEqual([{ to: "Nobody", message: "hello" }]);
    }
  });
});

describe("/r", () => {
  test("answers the conversation in hand, by the other player's name", async () => {
    const reply = createReplyChatCommand(() => WREN);
    const context = whisperContext({ ok: true, to: WREN });
    reply.run(["on", "my", "way"], context);
    await flush();
    expect(context.requests).toEqual([{ to: "Sir Wren", message: "on my way" }]);
    expect(context.systemMessages).toEqual([]);
  });

  test("says so when nobody has whispered yet", async () => {
    const reply = createReplyChatCommand(() => null);
    const context = whisperContext({ ok: true, to: WREN });
    reply.run(["hello?"], context);
    await flush();
    expect(context.requests).toEqual([]);
    expect(context.systemMessages).toEqual([NOBODY_TO_REPLY_TO]);
  });

  test("needs a message", async () => {
    const reply = createReplyChatCommand(() => WREN);
    const context = whisperContext({ ok: true, to: WREN });
    reply.run([], context);
    await flush();
    expect(context.requests).toEqual([]);
    expect(context.systemMessages).toEqual(["Usage: /r <message>"]);
  });
});
