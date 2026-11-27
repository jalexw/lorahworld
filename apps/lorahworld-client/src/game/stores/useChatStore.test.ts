import { beforeEach, describe, expect, test } from "bun:test";
import useChatStore, {
  CHAT_HISTORY_LIMIT,
  COMMAND_HELP_CAPTION,
  SERVER_MESSAGE_PREFIX,
} from "./useChatStore";

const initialState = useChatStore.getState();

beforeEach(() => {
  useChatStore.setState({ ...initialState, messages: [] }, true);
});

const UID = "22222222-2222-2222-2222-222222222222" as const;
const CHARACTER_ID = "44444444-4444-4444-4444-444444444444" as const;

describe("useChatStore", () => {
  test("starts closed with no messages", () => {
    const { open, draft, messages } = useChatStore.getState();
    expect(open).toBe(false);
    expect(draft).toBe("");
    expect(messages).toHaveLength(0);
  });

  test("openChat seeds the draft and closeChat clears it", () => {
    useChatStore.getState().openChat("/");
    expect(useChatStore.getState().open).toBe(true);
    expect(useChatStore.getState().draft).toBe("/");

    useChatStore.getState().closeChat();
    expect(useChatStore.getState().open).toBe(false);
    expect(useChatStore.getState().draft).toBe("");
  });

  test("appends player and system messages with unique increasing ids", () => {
    useChatStore.getState().addPlayerMessage({
      uid: UID,
      character_id: CHARACTER_ID,
      character_name: "player_one",
      text: "hello",
    });
    useChatStore.getState().addSystemMessage("Pong!");

    const { messages } = useChatStore.getState();
    expect(messages).toHaveLength(2);
    expect(messages[0]!.kind).toBe("player");
    expect(messages[0]!.character_id).toBe(CHARACTER_ID);
    expect(messages[0]!.character_name).toBe("player_one");
    expect(messages[0]!.text).toBe("hello");
    expect(messages[1]!.kind).toBe("system");
    expect(messages[1]!.text).toBe("Pong!");
    expect(messages[1]!.id).toBeGreaterThan(messages[0]!.id);
  });

  test("adds a server message as its own kind, prefixed [SERVER] when shown", () => {
    useChatStore.getState().addServerMessage("restart in 5 minutes");
    const { messages } = useChatStore.getState();
    expect(messages).toHaveLength(1);
    expect(messages[0]!.kind).toBe("server");
    expect(messages[0]!.text).toBe("restart in 5 minutes");
    expect(messages[0]!.uid).toBeUndefined();
    expect(SERVER_MESSAGE_PREFIX).toBe("[SERVER]");
  });

  test("adds the /help table as one command_help message", () => {
    const commands = [
      {
        name: "ping",
        arguments: "",
        description: "Measure your round-trip latency to the server.",
        aliases: [],
        adminOnly: false,
      },
    ];
    useChatStore.getState().addCommandHelp(commands);
    const { messages } = useChatStore.getState();
    expect(messages).toHaveLength(1);
    expect(messages[0]!.kind).toBe("command_help");
    expect(messages[0]!.text).toBe(COMMAND_HELP_CAPTION);
    expect(messages[0]!.commands).toEqual(commands);
  });

  test("clearMessages empties the history and later ids keep increasing", () => {
    useChatStore.getState().addSystemMessage("before");
    const before: number = useChatStore.getState().messages[0]!.id;
    useChatStore.getState().clearMessages();
    expect(useChatStore.getState().messages).toHaveLength(0);

    useChatStore.getState().addSystemMessage("after");
    expect(useChatStore.getState().messages[0]!.id).toBeGreaterThan(before);
  });

  test("drops the oldest messages past the history limit", () => {
    for (let i = 0; i < CHAT_HISTORY_LIMIT + 5; i++) {
      useChatStore.getState().addSystemMessage(`message ${i}`);
    }
    const { messages } = useChatStore.getState();
    expect(messages).toHaveLength(CHAT_HISTORY_LIMIT);
    expect(messages[0]!.text).toBe("message 5");
    expect(messages.at(-1)!.text).toBe(`message ${CHAT_HISTORY_LIMIT + 4}`);
  });
});

describe("useChatStore whispers and emotes", () => {
  const WREN = { uid: "33333333-3333-3333-3333-333333333333", character_name: "Wren" };
  const BRANNOC = { uid: "55555555-5555-5555-5555-555555555555", character_name: "Brannoc" };

  beforeEach(() => {
    useChatStore.setState({ ...initialState, messages: [], reply_target: null }, true);
  });

  test("a whisper is its own kind, with its direction and the other player", () => {
    useChatStore.getState().addWhisper({ direction: "incoming", party: WREN, text: "psst" });
    const [message] = useChatStore.getState().messages;
    expect(message!.kind).toBe("whisper");
    expect(message!.whisper_direction).toBe("incoming");
    expect(message!.whisper_party).toEqual(WREN);
    expect(message!.text).toBe("psst");
  });

  test("/r answers the conversation in hand: whoever whispered last, either way", () => {
    expect(useChatStore.getState().reply_target).toBeNull();
    useChatStore.getState().addWhisper({ direction: "incoming", party: WREN, text: "hi" });
    expect(useChatStore.getState().reply_target).toEqual(WREN);
    useChatStore.getState().addWhisper({ direction: "outgoing", party: BRANNOC, text: "on my way" });
    expect(useChatStore.getState().reply_target).toEqual(BRANNOC);
  });

  test("an emote line keeps the performer's name apart from what they did", () => {
    useChatStore.getState().addEmoteLine({ uid: WREN.uid, character_name: "Wren", text: "waves." });
    const [message] = useChatStore.getState().messages;
    expect(message!.kind).toBe("emote");
    expect(message!.character_name).toBe("Wren");
    expect(message!.text).toBe("waves.");
    // An emote is not something to answer
    expect(useChatStore.getState().reply_target).toBeNull();
  });
});
