// sendPartyMessage.ts
//
// A message on the party's channel (the chat's /p), to every connection of
// every member — whichever world they are in — and to nobody else. The log
// records who spoke to their party, never what.

import { z } from "zod";
import {
  createSendPartyMessageRequestSchema,
  type PartyCommandResponse,
} from "@lorahworld/common/SocketEvents";
import { PARTY_REFUSALS } from "@/parties/party-refusals";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { createPartyCommandHandler } from "./party-command";

const sendPartyMessage: TSocketEventHandler<"sendPartyMessage"> = createPartyCommandHandler({
  event: "sendPartyMessage",
  schema: createSendPartyMessageRequestSchema(z),
  invalidReason: PARTY_REFUSALS.invalid_message,
  run: (parties, request, { uid, socket }): PartyCommandResponse =>
    parties.say(uid, socket.id, request.message),
});

export default sendPartyMessage;
