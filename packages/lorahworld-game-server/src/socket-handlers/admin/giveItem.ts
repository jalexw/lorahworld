// giveItem.ts
//
// Admin command: put items into a player's inventory. Target resolution and
// acknowledgement exactly like healPlayer; the response reports how many
// items landed and how many did not fit.

import { z } from "zod";
import {
  createGiveItemRequestSchema,
  type GiveItemResponse,
} from "@lorahworld/common/SocketEvents";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { readAdminPlayerCommandRequest } from "./admin-player-command-request";

const giveItem: TSocketEventHandler<"giveItem"> = createAdminCommandHandler({
  event: "giveItem",
  readRequest: readAdminPlayerCommandRequest,
  schema: createGiveItemRequestSchema(z),
  invalidRequestReason:
    "Invalid giveItem request: expected a known item type, an optional positive quantity, and an optional character name or uid.",
  notAdminReason: "Only admins can give items.",
  failureReason: "Failed to give the item.",
  run: (request, { context, uid }): Promise<GiveItemResponse> =>
    context.adminPlayerCommands.giveItem({
      socket_id: context.socket.id,
      admin_uid: uid,
      item_type_id: request.item_type_id,
      quantity: request.quantity ?? 1,
      ...(request.target === undefined ? {} : { target: request.target }),
    }),
});

export default giveItem;
