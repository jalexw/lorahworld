// createWorld.ts
//
// Admin command: store a brand new world — id, name, terrain generator (a
// world generator or a test world fixture) and settings — for the admin
// worlds page's "Create world" dialog. The controller checks the generator
// and that the id is free; no worker starts until someone joins the world.
// Answered entirely through the acknowledgement, so one sent without it is
// ignored rather than creating a world nobody hears about.

import { z } from "zod";
import {
  createCreateWorldRequestSchema,
  type CreateWorldResponse,
} from "@lorahworld/common/SocketEvents";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";

const createWorldRequestSchema = createCreateWorldRequestSchema(z);

/** The first thing wrong with a rejected request, phrased for the admin. */
export function describeInvalidCreateWorldRequest([
  request,
]: readonly unknown[]): string {
  const parsed = createWorldRequestSchema.safeParse(request);
  const issue = parsed.success ? undefined : parsed.error.issues[0];
  if (!issue) {
    return "Invalid createWorld request.";
  }
  const field: string = issue.path.join(".");
  return `Invalid createWorld request: ${field ? `${field}: ` : ""}${issue.message}`;
}

const createWorld: TSocketEventHandler<"createWorld"> = createAdminCommandHandler({
  event: "createWorld",
  requireAck: true,
  readRequest: ([request]: readonly unknown[]): unknown => request,
  schema: createWorldRequestSchema,
  invalidRequestReason: describeInvalidCreateWorldRequest,
  notAdminReason: "Only admins can create worlds.",
  failureReason: "Failed to create the world.",
  run: (request, { context, uid }): Promise<CreateWorldResponse> =>
    context.worldCreation.createWorld({ request, admin_uid: uid }),
});

export default createWorld;
