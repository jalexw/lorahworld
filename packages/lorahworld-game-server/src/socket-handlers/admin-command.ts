// admin-command.ts
//
// The pipeline every acknowledged admin command shares, so each command
// module only states what differs: how its arguments form a request, the
// schema that checks it, the reasons it gives, and what it runs.
//
//   split the ack off → (require it?) → authenticated uid? → schema →
//   admin? → run → acknowledge the outcome (or the failure, if it throws)
//
// Every refusal is answered through the acknowledgement with a reason the
// chat can print; a client that sends no acknowledgement still has its
// command run unless the spec requires one.

import type { ZodType, ZodTypeDef } from "zod";
import { error, log } from "@/utils/logger";
import describeError from "@/utils/describeError";
import { splitAcknowledgement } from "./acknowledgement";
import { requireAuthenticatedUid } from "./authenticated-uid";
import type { ISocketHandlerContext } from "./SocketHandlerContext";
import type { THandledClientEvent } from "./SocketEventHandler";

/** How every admin command acknowledges a refusal. */
export interface IAdminCommandRefusal {
  ok: false;
  reason: string;
}

export interface IAdminCommandInvocation {
  context: ISocketHandlerContext;
  /** The requester's authenticated uid (an admin, by the time run is called). */
  uid: string;
}

export interface IAdminCommandSpec<TRequest, TResponse> {
  /** The socket event, for log lines. */
  event: THandledClientEvent;
  /**
   * Ignore (rather than run silently) a command sent without an
   * acknowledgement — for commands whose only output is the answer
   * (queryWorlds) or that must never run unannounced (deleteWorld).
   */
  requireAck?: boolean;
  /** Shape the positional arguments (ack removed) into the request object. */
  readRequest: (args: readonly unknown[]) => unknown;
  schema: ZodType<TRequest, ZodTypeDef, unknown>;
  /** Reason given for arguments the schema rejects. */
  invalidRequestReason: string | ((args: readonly unknown[]) => string);
  /** Reason given to a player who is not an admin ("Only admins can ..."). */
  notAdminReason: string;
  /** Reason given when running the command throws. */
  failureReason: string;
  /** Carry out the (validated, admin-requested) command. */
  run: (
    request: TRequest,
    invocation: IAdminCommandInvocation,
  ) => TResponse | Promise<TResponse>;
}

/** Build the socket listener for an admin command from its spec. */
export function createAdminCommandHandler<TRequest, TResponse>(
  spec: IAdminCommandSpec<TRequest, TResponse>,
): (context: ISocketHandlerContext) => (...rawArgs: unknown[]) => void {
  return (context: ISocketHandlerContext) =>
    (...rawArgs: unknown[]): void => {
      const { socket, admins } = context;
      const { args, ack } = splitAcknowledgement<
        TResponse | IAdminCommandRefusal
      >(rawArgs);
      if (!ack && spec.requireAck) {
        error(
          `Ignoring ${spec.event} from socket '${socket.id}': no acknowledgement callback.`,
        );
        return;
      }
      const respond = (response: TResponse | IAdminCommandRefusal): void => {
        ack?.(response);
      };

      const uid: string | undefined = requireAuthenticatedUid(
        socket,
        spec.event,
      );
      if (!uid) {
        respond({ ok: false, reason: "Not authenticated." });
        return;
      }

      const parsed = spec.schema.safeParse(spec.readRequest(args));
      if (!parsed.success) {
        error(
          `Received invalid ${spec.event} request from socket '${socket.id}'`,
        );
        respond({
          ok: false,
          reason:
            typeof spec.invalidRequestReason === "function"
              ? spec.invalidRequestReason(args)
              : spec.invalidRequestReason,
        });
        return;
      }
      const request: TRequest = parsed.data;

      admins
        .isAdmin(uid)
        .then(async (isAdmin: boolean): Promise<void> => {
          if (!isAdmin) {
            log(
              `Refusing ${spec.event} from player '${uid}': they are not an admin.`,
            );
            respond({ ok: false, reason: spec.notAdminReason });
            return;
          }
          respond(await spec.run(request, { context, uid }));
        })
        .catch((e: unknown): void => {
          error(`Error handling ${spec.event}: ${describeError(e)}`);
          respond({ ok: false, reason: spec.failureReason });
        });
    };
}

export default createAdminCommandHandler;
