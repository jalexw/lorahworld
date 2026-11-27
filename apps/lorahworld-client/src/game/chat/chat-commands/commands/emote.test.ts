import { afterEach, describe, expect, test } from "bun:test";
import type GameServerConnection from "@/lib/GameServerConnection";
import type { PlayEmoteRequest } from "@lorahworld/common/SocketEvents";
import { listEmotes } from "@lorahworld/common/Emotes";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import { runChatCommand, type IChatCommandContext } from "../../chat-commands";
import { EMOTE_REFUSALS, forgetLastLocalEmote } from "@/game/emotes/send-emote";
import { describeEmoteChoices } from "./emote";

function emoteContext(): IChatCommandContext & {
  emotes: PlayEmoteRequest[];
  systemMessages: string[];
} {
  const emotes: PlayEmoteRequest[] = [];
  const systemMessages: string[] = [];
  const connection: Partial<GameServerConnection> = {
    playEmote: (request: PlayEmoteRequest): void => {
      emotes.push(request);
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
    emotes,
    systemMessages,
  };
}

afterEach(() => {
  useJoinedWorldStore.getState().clearJoinedWorld();
  usePlayerStatesStore.getState().clearAllPlayerStates();
  // The last emote sent is send-emote's module state: leave none behind
  forgetLastLocalEmote();
});

describe("/emote", () => {
  test("lists the emotes when it is not told which", () => {
    const context = emoteContext();
    runChatCommand("/emote", context);
    expect(context.systemMessages).toEqual([describeEmoteChoices()]);
    for (const emote of listEmotes()) {
      expect(context.systemMessages[0]).toContain(emote.id);
    }
  });

  test("says so for an emote that does not exist", () => {
    const context = emoteContext();
    runChatCommand("/e moonwalk", context);
    expect(context.emotes).toEqual([]);
    expect(context.systemMessages[0]).toStartWith("Unknown emote 'moonwalk'.");
  });

  test("is held back from the lobby, with a reason", () => {
    const context = emoteContext();
    runChatCommand("/emote wave", context);
    expect(context.emotes).toEqual([]);
    expect(context.systemMessages).toEqual([EMOTE_REFUSALS.not_in_world]);
  });

  test("goes out from a world, by name, alias or its own command", () => {
    useJoinedWorldStore.getState().setJoinedWorld("lorahworld");
    const context = emoteContext();
    runChatCommand("/emote hello", context);
    expect(context.emotes.map((e) => [e.emote_id, e.uid])).toEqual([["wave", context.uid]]);
    expect(context.systemMessages).toEqual([]);
    // Straight after, inside the cooldown, the next is held back
    runChatCommand("/dance", context);
    expect(context.emotes).toHaveLength(1);
    expect(context.systemMessages).toEqual([EMOTE_REFUSALS.cooldown]);
  });
});
