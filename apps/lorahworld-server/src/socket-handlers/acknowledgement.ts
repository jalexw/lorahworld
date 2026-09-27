// acknowledgement.ts
//
// Socket.IO hands an event's acknowledgement callback to the listener as its
// last argument, after however many arguments the client actually sent. A
// client that leaves off a trailing optional argument (setTime's world,
// swapWorld's create flag) therefore lands the callback in that argument's
// place. Splitting it off the end first means handlers read their positional
// arguments without caring whether the callback was sent, or where it landed.

export type TAcknowledge<TResponse> = (response: TResponse) => void;

export interface ISplitAcknowledgement<TResponse> {
  /** The arguments the client sent, without the callback. */
  args: readonly unknown[];
  /** The acknowledgement callback, when the client sent one. */
  ack: TAcknowledge<TResponse> | undefined;
}

/**
 * Split a listener's raw arguments into the payload arguments and the
 * trailing acknowledgement. Only a callback can be a function — nothing
 * decoded off the wire ever is — so a function in last place is the ack.
 */
export function splitAcknowledgement<TResponse>(
  rawArgs: readonly unknown[],
): ISplitAcknowledgement<TResponse> {
  const last: unknown = rawArgs.at(-1);
  if (typeof last !== "function") {
    return { args: rawArgs, ack: undefined };
  }
  return {
    args: rawArgs.slice(0, -1),
    ack: last as TAcknowledge<TResponse>,
  };
}
