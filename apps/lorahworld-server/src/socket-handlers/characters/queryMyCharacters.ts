// queryMyCharacters.ts
//
// List the authenticated player's characters (the lobby's character picker).
// Character management runs on the main thread because it needs the
// database, which world workers never have.

import type { Character } from "@lorahworld/common/player";
import { error } from "@/utils/logger";
import describeError from "@/utils/describeError";
import { requireAuthenticatedUid } from "../authenticated-uid";
import type { TSocketEventHandler } from "../SocketEventHandler";

const queryMyCharacters: TSocketEventHandler<"queryMyCharacters"> =
  ({ socket, characters }) =>
  (): void => {
    const uid: string | undefined = requireAuthenticatedUid(
      socket,
      "queryMyCharacters",
    );
    if (!uid) {
      return;
    }
    characters
      .listForUser(uid)
      .then((myCharacters: readonly Character[]): void => {
        socket.emit("myCharacters", {
          type: "myCharacters",
          characters: myCharacters,
        });
      })
      .catch((e: unknown): void => {
        error(`Error handling queryMyCharacters: ${describeError(e)}`);
      });
  };

export default queryMyCharacters;
