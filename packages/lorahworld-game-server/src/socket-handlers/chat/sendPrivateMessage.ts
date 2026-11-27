// sendPrivateMessage.ts
//
// A whisper to one other player (the chat's /msg and its aliases, /r to
// answer). Like chat, it is attributed to the character the sender joined
// their world with, so a socket still in the lobby cannot whisper; the
// recipient is found among the players in a world by character name (any
// case) or uid. The whisper goes to every connection of the two players —
// the sender's other tabs see what they said, the recipient's lobby tab what
// they were told — and to nobody else. The log records who whispered to
// whom, never what.

import { z } from "zod";
import {
  CHAT_MESSAGE_MAX_LENGTH,
  createSendPrivateMessageRequestSchema,
  type AnnouncePrivateMessageEvent,
  type PrivateMessageParty,
  type SendPrivateMessageResponse,
} from "@lorahworld/common/SocketEvents";
import { error, log } from "@/utils/logger";
import { splitAcknowledgement } from "../acknowledgement";
import { requireAuthenticatedUid } from "../authenticated-uid";
import type { TSocketEventHandler } from "../SocketEventHandler";
import type { IGameServer } from "@/transport/GameServerTransport";

const sendPrivateMessageRequestSchema = createSendPrivateMessageRequestSchema(z);

/** What the acknowledgement says when a whisper is refused. */
export const PRIVATE_MESSAGE_REFUSALS = {
  not_authenticated: "Not authenticated.",
  invalid: `A whisper needs someone to whisper to and a message of at most ${CHAT_MESSAGE_MAX_LENGTH} characters.`,
  not_in_world: "Join the game to send whispers.",
  self: "You cannot whisper to yourself.",
  no_such_player: (to: string): string => `No player named '${to}' is playing right now.`,
} as const;

/** Send a whisper to every connected socket of the given users. */
export function deliverPrivateMessage(
  server: IGameServer,
  uids: ReadonlySet<string>,
  event: AnnouncePrivateMessageEvent,
): void {
  for (const connected of server.of("/").sockets.values()) {
    const uid: string | undefined = connected.data.uid;
    if (uid && uids.has(uid)) {
      connected.emit("privateMessage", event);
    }
  }
}

const sendPrivateMessage: TSocketEventHandler<"sendPrivateMessage"> =
  ({ socket, server, worlds }) =>
  (...rawArgs: unknown[]): void => {
    const { args, ack } = splitAcknowledgement<SendPrivateMessageResponse>(rawArgs);
    const refuse = (reason: string): void => {
      ack?.({ ok: false, reason });
    };

    const uid: string | undefined = requireAuthenticatedUid(socket, "sendPrivateMessage");
    if (!uid) {
      refuse(PRIVATE_MESSAGE_REFUSALS.not_authenticated);
      return;
    }
    const parsed = sendPrivateMessageRequestSchema.safeParse(args[0]);
    if (!parsed.success) {
      error(`Received invalid sendPrivateMessage request from socket '${socket.id}'`);
      refuse(PRIVATE_MESSAGE_REFUSALS.invalid);
      return;
    }
    const sender = worlds.getSocketCharacter(socket.id);
    if (!sender) {
      refuse(PRIVATE_MESSAGE_REFUSALS.not_in_world);
      return;
    }
    const recipient = worlds.findConnectedPlayer(parsed.data.to);
    if (!recipient) {
      refuse(PRIVATE_MESSAGE_REFUSALS.no_such_player(parsed.data.to));
      return;
    }
    if (recipient.uid === uid) {
      refuse(PRIVATE_MESSAGE_REFUSALS.self);
      return;
    }

    const from: PrivateMessageParty = { uid, character_name: sender.character_name };
    const to: PrivateMessageParty = {
      uid: recipient.uid,
      character_name: recipient.character_name,
    };
    log(`[whisper] <${from.character_name}> -> <${to.character_name}>`);
    deliverPrivateMessage(server, new Set([from.uid, to.uid]), {
      type: "privateMessage",
      server_timestamp: Date.now(),
      from,
      to,
      message: parsed.data.message,
    });
    ack?.({ ok: true, to });
  };

export default sendPrivateMessage;
