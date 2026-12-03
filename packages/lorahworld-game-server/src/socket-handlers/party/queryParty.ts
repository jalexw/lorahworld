// queryParty.ts
//
// Answer with where the player stands with parties (`partyUpdated`): what
// a client asks for once connected, before it listens for changes.

import { requireAuthenticatedUid } from "../authenticated-uid";
import type { TSocketEventHandler } from "../SocketEventHandler";

const queryParty: TSocketEventHandler<"queryParty"> =
  ({ socket, parties }) =>
  (): void => {
    const uid: string | undefined = requireAuthenticatedUid(socket, "queryParty");
    if (!uid || !parties) {
      return;
    }
    parties.sendStateTo(socket, uid);
  };

export default queryParty;
