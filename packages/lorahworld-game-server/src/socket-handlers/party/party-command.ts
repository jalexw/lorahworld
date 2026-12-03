// party-command.ts
//
// The pipeline every acknowledged party command shares (see
// parties/PartyController.ts), so each command module only states its
// request's schema and what it runs:
//
//   split the ack off → authenticated uid? → parties on this server? →
//   schema → run → acknowledge the outcome (or the failure, if it throws)
//
// Every refusal is answered through the acknowledgement with a reason the
// chat can print.

import type { ZodType, ZodTypeDef } from "zod";
import { error } from "@/utils/logger";
import describeError from "@/utils/describeError";
import type { PartyController } from "@/parties/PartyController";
import { PARTY_REFUSALS } from "@/parties/party-refusals";
import { splitAcknowledgement } from "../acknowledgement";
import { requireAuthenticatedUid } from "../authenticated-uid";
import type { ISocketHandlerContext, TGameServerSocket } from "../SocketHandlerContext";
import type { THandledClientEvent } from "../SocketEventHandler";

interface IPartyCommandRefusal {
  ok: false;
  reason: string;
}

export interface IPartyCommandInvocation {
  /** The requester's authenticated uid. */
  uid: string;
  socket: TGameServerSocket;
}

export interface IPartyCommandSpec<TRequest, TResponse> {
  /** The socket event, for log lines. */
  event: THandledClientEvent;
  /** The request (the first argument); unset for a command that takes none. */
  schema?: ZodType<TRequest, ZodTypeDef, unknown>;
  /** Reason given for a request the schema rejects (unset: a generic one). */
  invalidReason?: string;
  run: (
    parties: PartyController,
    request: TRequest,
    invocation: IPartyCommandInvocation,
  ) => TResponse;
}

/** Build the socket listener for a party command from its spec. */
export function createPartyCommandHandler<TRequest, TResponse>(
  spec: IPartyCommandSpec<TRequest, TResponse>,
): (context: ISocketHandlerContext) => (...rawArgs: unknown[]) => void {
  return ({ socket, parties }: ISocketHandlerContext) =>
    (...rawArgs: unknown[]): void => {
      const { args, ack } = splitAcknowledgement<TResponse | IPartyCommandRefusal>(rawArgs);
      const refuse = (reason: string): void => {
        ack?.({ ok: false, reason });
      };
      const uid: string | undefined = requireAuthenticatedUid(socket, spec.event);
      if (!uid) {
        refuse(PARTY_REFUSALS.not_authenticated);
        return;
      }
      if (!parties) {
        refuse(PARTY_REFUSALS.unavailable);
        return;
      }
      let request: TRequest = undefined as TRequest;
      if (spec.schema) {
        const parsed = spec.schema.safeParse(args[0]);
        if (!parsed.success) {
          error(`Received invalid ${spec.event} request from socket '${socket.id}'`);
          refuse(spec.invalidReason ?? PARTY_REFUSALS.invalid);
          return;
        }
        request = parsed.data;
      }
      try {
        ack?.(spec.run(parties, request, { uid, socket }));
      } catch (e: unknown) {
        error(`Error handling ${spec.event}: ${describeError(e)}`);
        refuse(PARTY_REFUSALS.invalid);
      }
    };
}
