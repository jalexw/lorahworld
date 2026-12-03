// leaveParty.ts
//
// Leave one's party (the lead passes on; a party left too small breaks up).

import type { PartyCommandResponse } from "@lorahworld/common/SocketEvents";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { createPartyCommandHandler } from "./party-command";

const leaveParty: TSocketEventHandler<"leaveParty"> = createPartyCommandHandler<void, PartyCommandResponse>({
  event: "leaveParty",
  run: (parties, _request, { uid }): PartyCommandResponse => parties.leave(uid),
});

export default leaveParty;
