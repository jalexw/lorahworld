// answerPartyInvite.ts
//
// Accept or decline an invitation to a party.

import { z } from "zod";
import {
  createAnswerPartyInviteRequestSchema,
  type PartyCommandResponse,
} from "@lorahworld/common/SocketEvents";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { createPartyCommandHandler } from "./party-command";

const answerPartyInvite: TSocketEventHandler<"answerPartyInvite"> = createPartyCommandHandler({
  event: "answerPartyInvite",
  schema: createAnswerPartyInviteRequestSchema(z),
  run: (parties, request, { uid }): PartyCommandResponse =>
    parties.answer(uid, request.party_id, request.accept),
});

export default answerPartyInvite;
