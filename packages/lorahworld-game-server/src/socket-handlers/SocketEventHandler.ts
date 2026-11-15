// SocketEventHandler.ts
//
// The shape of one socket event handler module and the builder that attaches
// a whole registry of them to a freshly connected socket.
//
// A handler is a factory: given the connection's context it returns the
// listener for its event. The registry type is keyed by every event in
// ClientToServerEvents (bar the ones explicitly listed as unhandled), so
// adding an event to the wire protocol without a handler — or registering a
// listener whose signature does not match the event — is a type error.

import type { ClientToServerEvents } from "@lorahworld/common/SocketEvents";
import { measurePerfSpan } from "@lorahworld/common/Perf";
import type { ISocketHandlerContext } from "./SocketHandlerContext";

/**
 * Client events the server deliberately does not listen for (yet). Listed
 * here so the omission is a decision rather than an oversight.
 */
export const UNHANDLED_CLIENT_EVENTS = [
  "queryWorldPlayerList",
  "queryPlayer",
] as const satisfies readonly (keyof ClientToServerEvents)[];

export type THandledClientEvent = Exclude<
  keyof ClientToServerEvents,
  (typeof UNHANDLED_CLIENT_EVENTS)[number]
>;

/** Builds the listener for event `E` on one connected socket. */
export type TSocketEventHandler<E extends THandledClientEvent> = (
  context: ISocketHandlerContext,
) => ClientToServerEvents[E];

/** One handler per handled client event. */
export type TSocketEventHandlerRegistry = {
  readonly [E in THandledClientEvent]: TSocketEventHandler<E>;
};

function registerSocketEventHandler<E extends THandledClientEvent>(
  context: ISocketHandlerContext,
  event: E,
  handler: TSocketEventHandler<E>,
): void {
  // Socket.IO's typed `on` cannot follow a generic event name through its
  // conditional listener type; the registry's mapped type already ties each
  // handler to its event's signature.
  const listener = handler(context) as (...args: unknown[]) => unknown;
  // Timed for the main thread's performance report (the synchronous part:
  // parsing, validating, forwarding; an async handler's awaits are not
  // counted). A plain call when no profiler is installed.
  const label: string = `socket.${event}`;
  context.socket.on(
    event,
    ((...args: unknown[]): unknown =>
      measurePerfSpan(label, () => listener(...args))) as never,
  );
}

/** Attach every handler in the registry to the context's socket. */
export function registerSocketEventHandlers(
  context: ISocketHandlerContext,
  registry: TSocketEventHandlerRegistry,
): void {
  for (const event of Object.keys(registry) as THandledClientEvent[]) {
    registerSocketEventHandler(context, event, registry[event]);
  }
}
