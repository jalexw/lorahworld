// promotePartyLeader.ts
//
// The party's leader hands the lead to another member.

import { z } from "zod";
import {
  createPartyMemberRequestSchema,
  type PartyCommandResponse,
} from "@lorahworld/common/SocketEvents";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { createPartyCommandHandler } from "./party-command";

const promotePartyLeader: TSocketEventHandler<"promotePartyLeader"> = createPartyCommandHandler({
  event: "promotePartyLeader",
  schema: createPartyMemberRequestSchema(z),
  run: (parties, request, { uid }): PartyCommandResponse => parties.promote(uid, request.uid),
});

export default promotePartyLeader;
