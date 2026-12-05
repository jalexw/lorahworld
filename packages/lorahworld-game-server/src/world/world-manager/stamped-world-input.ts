// stamped-world-input.ts
//
// The world inputs that carry a client's request as `request` — placing
// and breaking blocks, inventory moves, crafting, talking, fishing, emotes
// and the rest of the fire-and-forget gameplay inputs. The uid on such a
// request is the client's word for who sent it; the main thread replaces
// it with the uid of the socket's world association (established by the
// validated playerJoin), so a client can never act as someone else.

import type { TWorldInputMessage } from "../world-messages";

type TRequestWorldInput = Extract<TWorldInputMessage, { request: unknown }>;

/** The kinds of world input that carry a uid-stamped `request`. */
export type TStampedWorldInputKind = TRequestWorldInput["kind"];

/** The request a world input of kind `K` carries. */
export type TStampedWorldInputRequest<K extends TStampedWorldInputKind> = Extract<
  TRequestWorldInput,
  { kind: K }
>["request"];

/** The world input of kind `kind` carrying `request`, stamped with `uid`. */
export function stampedWorldInput<K extends TStampedWorldInputKind>(
  kind: K,
  request: TStampedWorldInputRequest<K>,
  uid: string,
): TWorldInputMessage {
  // The kind and its request type travel together through K; TypeScript
  // cannot narrow the union on a generic kind, hence the assertion
  return { type: "input", kind, request: { ...request, uid } } as Extract<
    TRequestWorldInput,
    { kind: K }
  >;
}
