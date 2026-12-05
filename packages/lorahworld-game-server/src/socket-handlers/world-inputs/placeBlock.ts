// placeBlock.ts
//
// Place a block. A portal placement is gated here (only the main thread can
// reach the database): its destination world must exist and must not be the
// world it is placed in, so a freshly placed portal always works. Refusals
// just drop the request — the client's optimistic edit rolls back, the same
// as any other ineffective placement.

import { z } from "zod";
import { createPlaceBlockRequestSchema } from "@lorahworld/common/SocketEvents";
import { error, log } from "@/utils/logger";
import describeError from "@/utils/describeError";
import type { TPortalPlacementVerdict } from "@/world/WorldSwapController";
import type { TSocketEventHandler } from "../SocketEventHandler";

const placeBlockRequestSchema = createPlaceBlockRequestSchema(z);

const placeBlock: TSocketEventHandler<"placeBlock"> =
  ({ socket, worlds, worldSwap }) =>
  (request: unknown): void => {
    const parsed = placeBlockRequestSchema.safeParse(request);
    if (!parsed.success) {
      error(`Received invalid placeBlock request from socket '${socket.id}'`);
      return;
    }
    const portal_destination: string | undefined =
      parsed.data.portal_destination;
    if (parsed.data.block_type === "PORTAL" && portal_destination) {
      worldSwap
        .canPlacePortal({
          socket_id: socket.id,
          destination: portal_destination,
        })
        .then((verdict: TPortalPlacementVerdict): void => {
          if (!verdict.ok) {
            log(
              `Refusing portal placement from socket '${socket.id}': ${verdict.reason}`,
            );
            return;
          }
          worlds.forwardInput(socket.id, "placeBlock", parsed.data);
        })
        .catch((e: unknown): void => {
          error(`Error handling portal placeBlock: ${describeError(e)}`);
        });
      return;
    }
    try {
      // WorldManager stamps the uid from the socket's world association
      worlds.forwardInput(socket.id, "placeBlock", parsed.data);
    } catch (e: unknown) {
      error(`Error handling placeBlock: ${describeError(e)}`);
    }
  };

export default placeBlock;
