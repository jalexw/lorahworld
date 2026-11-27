// /msg — whisper to one other player: nobody else sees it. Character names
// can have spaces in them, so the name is matched against the players
// online (or given in double quotes); Tab in the chat completes one.

import useServerPlayerListStore from "@/stores/useServerPlayerListStore";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import { parseWhisperArguments } from "../../whispers";
import { sendWhisper } from "./send-whisper";

const MSG_USAGE: string = "/msg <player> <message>";

/** The character names of everyone playing, from the server's player list. */
export function listOnlineCharacterNames(): readonly string[] {
  return (useServerPlayerListStore.getState().players ?? []).flatMap((player) =>
    player.character_name ? [player.character_name] : [],
  );
}

/** Built with where the names online come from (the player list; a test's own). */
export function createMsgChatCommand(
  listOnlineNames: () => readonly string[] = listOnlineCharacterNames,
): IChatCommandDefinition {
  return {
    usage: MSG_USAGE,
    description:
      "Whisper to one other player — only the two of you see it. Tab completes their name.",
    aliases: ["w", "whisper", "tell", "pm"],
    run: (args, { connection, addSystemMessage }): void => {
      const parsed = parseWhisperArguments(args, listOnlineNames());
      if (!parsed.ok) {
        addSystemMessage(`Usage: ${MSG_USAGE}`);
        return;
      }
      sendWhisper(connection, parsed.to, parsed.message, addSystemMessage);
    },
  };
}

export default createMsgChatCommand();
