import useChatStore from "@/stores/useChatStore";
import type { IChatCommandContext } from "./chat-commands";

/** Where a chat input's local output goes: printed lines, /help, /clear. */
export type IChatOutput = Pick<
  IChatCommandContext,
  "addSystemMessage" | "addCommandHelp" | "clearHistory"
>;

/**
 * The chat store as a chat input's output, shared by the in-game overlay
 * and the lobby's chat panel so both write the one history.
 */
export function chatStoreOutput(): IChatOutput {
  return {
    addSystemMessage: (text): void => {
      useChatStore.getState().addSystemMessage(text);
    },
    addCommandHelp: (commands): void => {
      useChatStore.getState().addCommandHelp(commands);
    },
    clearHistory: (): void => {
      useChatStore.getState().clearMessages();
    },
  };
}

export default chatStoreOutput;
