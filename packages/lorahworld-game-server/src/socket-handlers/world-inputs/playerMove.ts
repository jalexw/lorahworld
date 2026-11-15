// playerMove.ts
//
// One fixed physics step of movement input. Sent 60 times a second, so it is
// forwarded without a schema pass; the WorldManager stamps the uid and the
// game loop consumes the inputs one per step.

import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import { error } from "@/utils/logger";
import describeError from "@/utils/describeError";
import type { TSocketEventHandler } from "../SocketEventHandler";

const playerMove: TSocketEventHandler<"playerMove"> =
  ({ worlds, socket }) =>
  (input: ClientControlsInput): void => {
    try {
      worlds.move(socket.id, input);
    } catch (e: unknown) {
      error(`Error handling playerMove: ${describeError(e)}`);
    }
  };

export default playerMove;
