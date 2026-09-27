import { describe, expect, test } from "bun:test";
import type GameServerConnection from "@/lib/GameServerConnection";
import type { SendChatMessageRequest } from "@lorahworld/common/SocketEvents";
import {
  CHAT_JOIN_TO_SEND_MESSAGE,
  CHAT_NOT_CONNECTED_MESSAGE,
  submitChatInput,
  type ISubmitChatInputContext,
} from "./submit-chat-input";

const LOCAL_UID = "11111111-1111-4111-8111-111111111111";

function fakeContext(
  overrides: Partial<ISubmitChatInputContext> = {},
): ISubmitChatInputContext & {
  sent: SendChatMessageRequest[];
  systemMessages: string[];
  helpTables: unknown[];
  disconnects: number;
  clears: number;
} {
  const sent: SendChatMessageRequest[] = [];
  const systemMessages: string[] = [];
  const helpTables: unknown[] = [];
  const connection = {
    sendChatMessage: (request: SendChatMessageRequest): void => {
      sent.push(request);
    },
  } as Partial<GameServerConnection> as GameServerConnection;
  const context = {
    sent,
    systemMessages,
    helpTables,
    disconnects: 0,
    clears: 0,
    connection,
    uid: LOCAL_UID,
    isAdmin: false,
    addSystemMessage: (text: string): void => {
      systemMessages.push(text);
    },
    addCommandHelp: (commands: readonly unknown[]): void => {
      helpTables.push(commands);
    },
    clearHistory: (): void => {
      context.clears += 1;
    },
    disconnect: (): void => {
      context.disconnects += 1;
    },
    canSendMessages: true,
    ...overrides,
  };
  return context;
}

describe("submitChatInput", () => {
  test("ignores blank input", () => {
    const context = fakeContext();
    submitChatInput("   ", context);
    expect(context.sent).toHaveLength(0);
    expect(context.systemMessages).toHaveLength(0);
  });

  test("sends a trimmed plain message when the player can chat", () => {
    const context = fakeContext();
    submitChatInput("  hello there  ", context);
    expect(context.sent).toEqual([
      { type: "sendChatMessage", message: "hello there" },
    ]);
    expect(context.systemMessages).toHaveLength(0);
  });

  test("explains instead of sending when plain messages are not allowed (lobby)", () => {
    const context = fakeContext({ canSendMessages: false });
    submitChatInput("anyone here?", context);
    expect(context.sent).toHaveLength(0);
    expect(context.systemMessages).toEqual([CHAT_JOIN_TO_SEND_MESSAGE]);
  });

  test("runs slash commands even when plain messages are not allowed", () => {
    const context = fakeContext({ canSendMessages: false });
    submitChatInput("/help", context);
    expect(context.sent).toHaveLength(0);
    // /help prints its table through the context's output.
    expect(context.helpTables).toHaveLength(1);
  });

  test("/clear uses the context's clearHistory", () => {
    const context = fakeContext({ canSendMessages: false });
    submitChatInput("/clear", context);
    expect(context.clears).toBe(1);
    expect(context.sent).toHaveLength(0);
  });

  test("/exit uses the context's disconnect", () => {
    const context = fakeContext({ canSendMessages: false });
    submitChatInput("/exit", context);
    expect(context.disconnects).toBe(1);
    expect(context.sent).toHaveLength(0);
  });

  test("reports a missing connection instead of throwing", () => {
    const context = fakeContext({ connection: null });
    submitChatInput("hello", context);
    expect(context.systemMessages).toEqual([CHAT_NOT_CONNECTED_MESSAGE]);
  });
});
