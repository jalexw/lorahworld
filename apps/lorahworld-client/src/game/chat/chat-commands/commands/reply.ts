// /r — answer the whisper in hand: the last player who whispered to you,
// or whom you last whispered to.

import type { PrivateMessageParty } from "@lorahworld/common/SocketEvents";
import useChatStore from "@/stores/useChatStore";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import { sendWhisper } from "./send-whisper";

const REPLY_USAGE: string = "/r <message>";

export const NOBODY_TO_REPLY_TO =
  "Nobody has whispered with you yet — /msg <player> <message> starts a whisper." as const satisfies string;

/** Built with where the conversation in hand is kept (the chat store; a test's own). */
export function createReplyChatCommand(
  getReplyTarget: () => PrivateMessageParty | null = () =>
    useChatStore.getState().reply_target,
): IChatCommandDefinition {
  return {
    usage: REPLY_USAGE,
    description: "Answer the last whisper, to or from you.",
    aliases: ["reply"],
    run: (args, { connection, addSystemMessage }): void => {
      const message: string = args.join(" ").trim();
      if (!message) {
        addSystemMessage(`Usage: ${REPLY_USAGE}`);
        return;
      }
      const target: PrivateMessageParty | null = getReplyTarget();
      if (!target) {
        addSystemMessage(NOBODY_TO_REPLY_TO);
        return;
      }
      sendWhisper(connection, target.character_name, message, addSystemMessage);
    },
  };
}

export default createReplyChatCommand();
