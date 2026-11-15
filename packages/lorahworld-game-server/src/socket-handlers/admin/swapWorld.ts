// swapWorld.ts
//
// Admin command: move the requesting player into another world. Only
// initiates the swap — the server records a pending destination and sends
// `worldSwapped`, and the client's leave-and-rejoin completes the move. A
// world that does not exist yet is refused unless `create` is passed.

import { z } from "zod";
import {
  createSwapWorldRequestSchema,
  type SwapWorldResponse,
} from "@lorahworld/common/SocketEvents";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";

const swapWorld: TSocketEventHandler<"swapWorld"> = createAdminCommandHandler({
  event: "swapWorld",
  readRequest: ([world, create]: readonly unknown[]) => ({
    world,
    // Anything but an explicit true (omitted, null, junk) means "only an
    // existing world".
    create: create === true,
  }),
  schema: createSwapWorldRequestSchema(z),
  invalidRequestReason: "Invalid swapWorld request: expected a world id.",
  notAdminReason: "Only admins can swap worlds.",
  failureReason: "Failed to swap worlds.",
  run: (request, { context, uid }): Promise<SwapWorldResponse> =>
    context.worldSwap.swapConnectedPlayer({
      socket_id: context.socket.id,
      uid,
      world: request.world,
      create: request.create ?? false,
    }),
});

export default swapWorld;
