import { create } from "zustand";

export type ChatMessageKind = "player" | "system";

export interface IChatMessage {
  id: number;
  kind: ChatMessageKind;
  /** uid of the sending player (player messages only). */
  uid?: string;
  /** id of the character the sender is playing as (player messages only). */
  character_id?: string;
  /** Character name shown before the message (player messages only). */
  character_name?: string;
  text: string;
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
  lastStateModification: number;
  openChat: (draft?: string) => void;
  closeChat: () => void;
  addPlayerMessage: (message: {
    uid: string;
    character_id: string;
    character_name: string;
    text: string;
  }) => void;
  addSystemMessage: (text: string) => void;
}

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
  addSystemMessage: (text: string) =>
    set((state) => ({
      messages: appendMessage(state.messages, { kind: "system", text }),
    })),
}));

export default useChatStore;
