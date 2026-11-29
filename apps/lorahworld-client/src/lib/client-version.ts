// client-version.ts
//
// This build's version of the Lorahworld client: package.json's `version`,
// inlined by next.config.ts. Every connection to a game server presents it
// in the handshake, and a server may refuse versions it does not accept
// (`@lorahworld/common/ClientVersion`; the server's ACCEPTED_CLIENT_VERSIONS).
// Bump it when releasing: each version of it is also a release of the
// desktop app (.github/workflows/desktop.yml).

/** This build's client version; null outside a Next build (unit tests). */
export const CLIENT_VERSION: string | null =
  process.env.NEXT_PUBLIC_LORAHWORLD_CLIENT_VERSION || null;
