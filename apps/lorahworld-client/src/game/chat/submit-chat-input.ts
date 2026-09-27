// submit-chat-input.ts
//
// What happens to one line typed into a chat input, shared by the in-game chat
// overlay and the lobby's chat panel: slash inputs run client-side commands,
// anything else goes to the server as a chat message.

import type GameServerConnection from "@/lib/GameServerConnection";
import { runChatCommand, type IChatCommandContext } from "./chat-commands";

/**
 * A chat command's context (uid, where output goes, how to disconnect),
 * with the connection allowed to be missing and the lobby/in-game switch.
 */
export interface ISubmitChatInputContext
  extends Omit<IChatCommandContext, "connection"> {
  /** The live connection, or null while the socket is not ready. */
  connection: GameServerConnection | null;
  /**
   * Whether plain (non-command) messages can be sent from here. The server
   * attributes chat to the character the sender joined their world with, so
   * it silently drops messages from players still in the lobby; the lobby's
   * chat panel passes `false` so the player is told instead. Commands run
   * either way — `/help`, `/ping` and the admin commands work from the lobby.
   */
  canSendMessages: boolean;
}

export const CHAT_NOT_CONNECTED_MESSAGE =
  "Not connected to the game server." as const satisfies string;

export const CHAT_JOIN_TO_SEND_MESSAGE =
  "Join the game to send chat messages. Commands (try /help) still work from the lobby." as const satisfies string;

/**
 * Dispatch one chat input line. Blank input is ignored; a line starting with
 * `/` runs a client-side command instead of being broadcast.
 */
export function submitChatInput(
  input: string,
  context: ISubmitChatInputContext,
): void {
  const text: string = input.trim();
  if (!text) {
    return;
  }
  const { connection, canSendMessages, ...commandContext } = context;
  if (!connection) {
    commandContext.addSystemMessage(CHAT_NOT_CONNECTED_MESSAGE);
    return;
  }
  if (text.startsWith("/")) {
    runChatCommand(text, { ...commandContext, connection });
    return;
  }
  if (!canSendMessages) {
    commandContext.addSystemMessage(CHAT_JOIN_TO_SEND_MESSAGE);
    return;
  }
  connection.sendChatMessage({ type: "sendChatMessage", message: text });
}

export default submitChatInput;
