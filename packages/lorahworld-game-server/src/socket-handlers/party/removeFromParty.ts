// removeFromParty.ts
//
// The party's leader removes a member.

import { z } from "zod";
import {
  createPartyMemberRequestSchema,
  type PartyCommandResponse,
} from "@lorahworld/common/SocketEvents";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { createPartyCommandHandler } from "./party-command";

const removeFromParty: TSocketEventHandler<"removeFromParty"> = createPartyCommandHandler({
  event: "removeFromParty",
  schema: createPartyMemberRequestSchema(z),
  run: (parties, request, { uid }): PartyCommandResponse => parties.remove(uid, request.uid),
});

export default removeFromParty;
