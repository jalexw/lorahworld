// timingSafeCompare.ts
//
// Constant-time comparison for shared secrets (currently the optional game
// server password presented in the Socket.IO handshake).

import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Compare two secrets without leaking, through timing, how much of the
 * presented value was correct.
 *
 * Both sides are hashed to a fixed-width digest first, which serves two
 * purposes: `timingSafeEqual` requires equal-length buffers (it throws
 * otherwise), and hashing means the comparison cannot leak the length of the
 * expected secret either.
 */
export function timingSafeCompare(presented: string, expected: string): boolean {
  const presented_digest: Buffer = createHash("sha256")
    .update(presented, "utf8")
    .digest();
  const expected_digest: Buffer = createHash("sha256")
    .update(expected, "utf8")
    .digest();
  return timingSafeEqual(presented_digest, expected_digest);
}

export default timingSafeCompare;
