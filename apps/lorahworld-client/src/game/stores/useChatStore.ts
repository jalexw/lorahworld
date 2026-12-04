import { create } from "zustand";
import type { PrivateMessageParty } from "@lorahworld/common/SocketEvents";
import type { IChatCommandHelpEntry } from "@/game/chat/chat-commands/help-entries";

/**
 * `player`: a message someone said. `server`: a message from the server
 * itself (an admin's /announce), shown after SERVER_MESSAGE_PREFIX.
 * `system`: a line only the local player sees (a command's result).
 * `command_help`: the /help command reference, rendered as a table rather
 * than as text. `whisper`: a private message to or from the local player
 * (`whisper_direction`, `whisper_party`). `emote`: someone acting out an
 * emote within sight ("Wren waves.": the name, then the text). `party`: a
 * message on the local player's party channel (`uid`, `character_name`).
 * `party_notice`: something that happened to their party ("Wren joined
 * the party.").
 */
export type ChatMessageKind =
  | "player"
  | "server"
  | "system"
  | "command_help"
  | "whisper"
  | "emote"
  | "party"
  | "party_notice";

/** Whether a whisper was sent to the local player or by them. */
export type WhisperDirection = "incoming" | "outgoing";

export interface IChatMessage {
  id: number;
  kind: ChatMessageKind;
  /** uid of the sending player (player, emote and party messages only). */
  uid?: string;
  /** id of the character the sender is playing as (player messages only). */
  character_id?: string;
  /** Character name shown before the message (player, emote and party messages only). */
  character_name?: string;
  /** The message; for command_help, the table's caption. */
  text: string;
  /** The rows of the command reference (command_help messages only). */
  commands?: readonly IChatCommandHelpEntry[];
  /** Whispers only: to the local player, or from them. */
  whisper_direction?: WhisperDirection;
  /** Whispers only: the other player — whom it is from, or to. */
  whisper_party?: PrivateMessageParty;
  /** Client clock (Date.now()) when the message was added. */
  received_at: number;
}

/** Oldest messages are dropped once the history grows past this. */
export const CHAT_HISTORY_LIMIT = 100 as const satisfies number;

export interface IChatStore {
  messages: readonly IChatMessage[];
  /** Whether the chat input is open (the player is typing). */
  open: boolean;
  /** Text the input starts with when opened (e.g. "/" from the slash key). */
  draft: string;
  /**
   * Whom the chat's `/r` answers: the last player who whispered to the
   * local player, or whom they whispered to — the conversation in hand.
   */
  reply_target: PrivateMessageParty | null;
  lastStateModification: number;
  openChat: (draft?: string) => void;
  closeChat: () => void;
  addPlayerMessage: (message: {
    uid: string;
    character_id: string;
    character_name: string;
    text: string;
  }) => void;
  /** Add a message from the server (a `serverMessage` event). */
  addServerMessage: (text: string) => void;
  /** Add a whisper (a `privateMessage` event); it becomes what `/r` answers. */
  addWhisper: (whisper: {
    direction: WhisperDirection;
    party: PrivateMessageParty;
    text: string;
  }) => void;
  /** Add someone's emote as a line ("Wren" + "waves."). */
  addEmoteLine: (line: { uid: string; character_name: string; text: string }) => void;
  /** Add a message said on the party's channel (a `partyMessage` event). */
  addPartyMessage: (message: { uid: string; character_name: string; text: string }) => void;
  /** Add a line saying what happened to the party (a `partyNotice` event). */
  addPartyNotice: (text: string) => void;
  addSystemMessage: (text: string) => void;
  /** Add the /help command reference table. */
  addCommandHelp: (commands: readonly IChatCommandHelpEntry[]) => void;
  /** Forget every message (the /clear command); only this client's copy. */
  clearMessages: () => void;
}

/** What server messages are prefixed with in the chat. */
export const SERVER_MESSAGE_PREFIX = "[SERVER]" as const satisfies string;

/** What the party's messages and notices are prefixed with in the chat. */
export const PARTY_MESSAGE_PREFIX = "[Party]" as const satisfies string;

/** Caption of the /help table (and its text wherever it is read as text). */
export const COMMAND_HELP_CAPTION = "Available commands" as const satisfies string;

let nextMessageId: number = 1;

function appendMessage(
  messages: readonly IChatMessage[],
  message: Omit<IChatMessage, "id" | "received_at">,
): readonly IChatMessage[] {
  return [
    ...messages,
    { ...message, id: nextMessageId++, received_at: Date.now() },
  ].slice(-CHAT_HISTORY_LIMIT);
}

const useChatStore = create<IChatStore>((set) => ({
  messages: [],
  open: false,
  draft: "",
  reply_target: null,
  lastStateModification: Date.now(),
  openChat: (draft: string = "") =>
    set({ open: true, draft, lastStateModification: Date.now() }),
  closeChat: () =>
    set({ open: false, draft: "", lastStateModification: Date.now() }),
  addPlayerMessage: ({ uid, character_id, character_name, text }) =>
    set((state) => ({
      messages: appendMessage(state.messages, {
        kind: "player",
        uid,
        character_id,
        character_name,
        text,
      }),
    })),
  addServerMessage: (text: string) =>
    set((state) => ({
      messages: appendMessage(state.messages, { kind: "server", text }),
    })),
  addWhisper: ({ direction, party, text }) =>
    set((state) => ({
      messages: appendMessage(state.messages, {
        kind: "whisper",
        whisper_direction: direction,
        whisper_party: party,
        text,
      }),
      reply_target: party,
    })),
  addEmoteLine: ({ uid, character_name, text }) =>
    set((state) => ({
      messages: appendMessage(state.messages, {
        kind: "emote",
        uid,
        character_name,
        text,
      }),
    })),
  addPartyMessage: ({ uid, character_name, text }) =>
    set((state) => ({
      messages: appendMessage(state.messages, {
        kind: "party",
        uid,
        character_name,
        text,
      }),
    })),
  addPartyNotice: (text: string) =>
    set((state) => ({
      messages: appendMessage(state.messages, { kind: "party_notice", text }),
    })),
  addSystemMessage: (text: string) =>
    set((state) => ({
      messages: appendMessage(state.messages, { kind: "system", text }),
    })),
  addCommandHelp: (commands: readonly IChatCommandHelpEntry[]) =>
    set((state) => ({
      messages: appendMessage(state.messages, {
        kind: "command_help",
        text: COMMAND_HELP_CAPTION,
        commands,
      }),
    })),
  clearMessages: () => set({ messages: [] }),
}));

export default useChatStore;
