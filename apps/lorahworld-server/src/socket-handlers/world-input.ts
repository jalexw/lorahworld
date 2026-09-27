// world-input.ts
//
// The pipeline shared by fire-and-forget gameplay inputs (attacks, spells,
// block breaking, inventory moves...): validate the payload, then hand it to
// the WorldManager, which stamps the uid from the socket's world association
// — so a player can only ever act as themselves — and queues it into their
// world's game loop. Invalid payloads are logged and dropped.

import type { ZodType, ZodTypeDef } from "zod";
import { error } from "@/utils/logger";
import describeError from "@/utils/describeError";
import type { WorldManager } from "@/world/WorldManager";
import type { ISocketHandlerContext } from "./SocketHandlerContext";
import type { THandledClientEvent } from "./SocketEventHandler";

export interface IWorldInputSpec<TRequest> {
  /** The socket event, for log lines. */
  event: THandledClientEvent;
  schema: ZodType<TRequest, ZodTypeDef, unknown>;
  /** Queue the validated request into the socket's world. */
  forward: (worlds: WorldManager, socket_id: string, request: TRequest) => void;
}

/** Build the socket listener for a world input from its spec. */
export function createWorldInputHandler<TRequest>(
  spec: IWorldInputSpec<TRequest>,
): (context: ISocketHandlerContext) => (request: unknown) => void {
  return ({ socket, worlds }: ISocketHandlerContext) =>
    (request: unknown): void => {
      const parsed = spec.schema.safeParse(request);
      if (!parsed.success) {
        error(
          `Received invalid ${spec.event} request from socket '${socket.id}'`,
        );
        return;
      }
      try {
        spec.forward(worlds, socket.id, parsed.data);
      } catch (e: unknown) {
        error(`Error handling ${spec.event}: ${describeError(e)}`);
      }
    };
}

export default createWorldInputHandler;
