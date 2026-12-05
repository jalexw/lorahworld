// emit-acknowledged.ts
//
// Sending a request the server acknowledges (the admin commands, whispers,
// the party's requests) and waiting for its answer: one typed helper
// instead of a hand-written promise per request. The event's arguments and
// its answer are read off `ClientToServerEvents`, whose acknowledged events
// end with an `ack: (response) => void` callback.

import type { ClientToServerEvents } from "@lorahworld/common/SocketEvents";

type TEvents = ClientToServerEvents;

/** An event's arguments before its acknowledgement callback. */
export type TAcknowledgedArgs<E extends keyof TEvents> =
  Parameters<TEvents[E]> extends [...infer TArgs, (response: never) => void]
    ? TArgs
    : never;

/** The answer an acknowledged event's callback receives. */
export type TAcknowledgedResponse<E extends keyof TEvents> =
  Parameters<TEvents[E]> extends [...unknown[], (response: infer TResponse) => void]
    ? TResponse
    : never;

/** The events the server answers through an acknowledgement callback. */
export type TAcknowledgedEvent = {
  [E in keyof TEvents]: Parameters<TEvents[E]> extends [...unknown[], (response: never) => void]
    ? E
    : never;
}[keyof TEvents];

/** The part of a socket an acknowledged request is sent through. */
export interface IAcknowledgingSocket {
  timeout(timeoutMs: number): unknown;
}

/** What a socket's `timeout(ms)` returns, as this helper calls it. */
interface ITimedEmitter {
  emit(event: string, ...args: unknown[]): unknown;
}

/** The error a request rejects with when the server never answered. */
export function noResponseError(timeoutMs: number): Error {
  return new Error(`No response from the server within ${timeoutMs}ms.`);
}

/**
 * The acknowledgement callback of a request sent with `timeout(timeoutMs)`:
 * settles its promise with the server's answer, or rejects it when none
 * came in time.
 */
export function settleAcknowledged<TResponse>(
  timeoutMs: number,
  resolve: (response: TResponse) => void,
  reject: (error: Error) => void,
): (err: Error | null, response: TResponse) => void {
  return (err: Error | null, response: TResponse): void => {
    if (err) {
      reject(noResponseError(timeoutMs));
      return;
    }
    resolve(response);
  };
}

/**
 * Send `event` with `args` and resolve with the server's acknowledgement,
 * or reject if none arrives within `timeoutMs`.
 */
export function emitAcknowledged<E extends TAcknowledgedEvent>(
  socket: IAcknowledgingSocket,
  timeoutMs: number,
  event: E,
  ...args: TAcknowledgedArgs<E>
): Promise<TAcknowledgedResponse<E>> {
  return new Promise((resolve, reject): void => {
    // Socket.IO's own typing cannot follow an event chosen by a type
    // parameter; the signature above is what checks the arguments.
    const timed = socket.timeout(timeoutMs) as ITimedEmitter;
    timed.emit(event, ...args, settleAcknowledged(timeoutMs, resolve, reject));
  });
}

export default emitAcknowledged;
