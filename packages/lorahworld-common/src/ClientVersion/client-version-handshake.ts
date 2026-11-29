// client-version-handshake.ts
//
// The client tells the game server which version of the Lorahworld client it
// is (its app semver, apps/lorahworld-client/package.json) in the Socket.IO
// handshake, and the server decides whether it accepts that version (the
// dedicated server's ACCEPTED_CLIENT_VERSIONS). Both ends read the same names
// from here: the handshake field, and the refusal a server sends back to a
// client it does not accept — `connect_error`'s `data`, beside a message
// that reads well on its own (clients from before this check show only it).

import { z } from "zod";

/** The handshake `auth` field the client's version rides in. */
export const CLIENT_VERSION_HANDSHAKE_FIELD = "client_version" as const;

/** The `code` of a refusal over the client's version. */
export const CLIENT_VERSION_REFUSED = "client_version_refused" as const;

/** What a server tells a client whose version it does not accept. */
export const clientVersionRefusalSchema = z.object({
  code: z.literal(CLIENT_VERSION_REFUSED),
  /** The version the client presented; null when it presented none (it predates the field). */
  client_version: z.string().nullable(),
  /** The versions the server accepts, as a semver range (e.g. `>=0.0.39`). */
  accepted_client_versions: z.string(),
});

export type ClientVersionRefusal = z.infer<typeof clientVersionRefusalSchema>;

/** The longest version string a handshake may carry, so nothing unbounded reaches the logs. */
export const MAX_CLIENT_VERSION_LENGTH = 64 as const;

/**
 * The client version a handshake's `auth` payload presents, or null when it
 * presents none (a client from before the field, or a value that is not a
 * short string).
 */
export function readHandshakeClientVersion(handshakeAuth: unknown): string | null {
  if (typeof handshakeAuth !== "object" || handshakeAuth === null) {
    return null;
  }
  const value: unknown = (handshakeAuth as Record<string, unknown>)[CLIENT_VERSION_HANDSHAKE_FIELD];
  if (typeof value !== "string") {
    return null;
  }
  const version: string = value.trim();
  if (version.length === 0 || version.length > MAX_CLIENT_VERSION_LENGTH) {
    return null;
  }
  return version;
}

/**
 * The refusal a `connect_error`'s `data` carries, if the server refused the
 * client over its version; null for any other connection error.
 */
export function parseClientVersionRefusal(data: unknown): ClientVersionRefusal | null {
  const parsed = clientVersionRefusalSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
}

/**
 * The refusal's message, for clients that only show a connection error's
 * text: what the server accepts, what was presented, and what to do.
 */
export function describeClientVersionRefusal({
  client_version,
  accepted_client_versions,
}: Pick<ClientVersionRefusal, "client_version" | "accepted_client_versions">): string {
  const presented: string =
    client_version === null
      ? "This Lorahworld client is too old to say its version"
      : `This Lorahworld client is version ${client_version}`;
  return (
    `${presented}, and this game server only accepts versions ${accepted_client_versions}. ` +
    "Reload the page, or update the app, to get the latest version."
  );
}
