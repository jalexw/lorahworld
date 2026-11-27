// send-whisper.ts
//
// What /msg and /r share: send the whisper and print only what went wrong
// — the whisper's own line comes back from the server as a
// `privateMessage` ("To Wren: …"), like the copy the recipient gets.

import type { SendPrivateMessageResponse } from "@lorahworld/common/SocketEvents";
import type GameServerConnection from "@/lib/GameServerConnection";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  reportAcknowledgement,
} from "../acknowledged-command";

export function sendWhisper(
  connection: GameServerConnection,
  to: string,
  message: string,
  addSystemMessage: (text: string) => void,
): void {
  reportAcknowledgement<SendPrivateMessageResponse>(
    connection.sendPrivateMessage({ to, message }, CHAT_COMMAND_ACK_TIMEOUT_MS),
    addSystemMessage,
    {
      refused: "Could not whisper",
      failed: "Whispering failed",
      // Its line arrives as the server's echo of it
      accepted: () => [],
    },
  );
}

export default sendWhisper;
