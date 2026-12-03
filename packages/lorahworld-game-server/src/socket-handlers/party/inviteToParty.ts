// inviteToParty.ts
//
// Invite another player into one's party (the chat's /invite, the Players
// list's Invite button); see parties/PartyBook.ts for the rules.

import { z } from "zod";
import {
  createInviteToPartyRequestSchema,
  type InviteToPartyResponse,
} from "@lorahworld/common/SocketEvents";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { createPartyCommandHandler } from "./party-command";

const inviteToParty: TSocketEventHandler<"inviteToParty"> = createPartyCommandHandler({
  event: "inviteToParty",
  schema: createInviteToPartyRequestSchema(z),
  invalidReason: "Say whom to invite: /invite <name>.",
  run: (parties, request, { uid, socket }): InviteToPartyResponse =>
    parties.invite(uid, socket.id, request.to),
});

export default inviteToParty;
