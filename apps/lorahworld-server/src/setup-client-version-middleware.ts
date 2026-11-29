// setup-client-version-middleware.ts
//
// Refuses clients whose version this game server does not accept. Every
// client presents its app version (apps/lorahworld-client/package.json) in
// the handshake `auth` payload (`@lorahworld/common/ClientVersion`); the
// server accepts a semver range of them — the code's built-in minimum
// (MINIMUM_CLIENT_VERSION), or ACCEPTED_CLIENT_VERSIONS where a deployment
// sets one (see utils/client-version-config.ts and the `client-versions`
// skill). Every socket's version is logged.
//
// Registered first (see main.ts), ahead of the password and the token: a
// client that cannot play here should be told so before anything else, and
// its token never looked at. The refusal is a `connect_error` whose message
// reads well alone (clients from before this check show only the message)
// and whose `data` names the versions, for the client to offer an update.

import semver from "semver";
import {
  CLIENT_VERSION_REFUSED,
  describeClientVersionRefusal,
  readHandshakeClientVersion,
  type ClientVersionRefusal,
} from "@lorahworld/common/ClientVersion";
import { verbose, warn } from "@/utils/logger";
import type LorahworldServer from "@/lorahworld-server";

export interface ISetupClientVersionMiddlewareOpts {
  server: LorahworldServer;
  /**
   * The accepted semver range (the dedicated server always has one), or
   * `null` to accept every client — for a host that cannot be out of step
   * with its clients.
   */
  accepted_client_versions: string | null;
}

export type ClientVersionDecision =
  | { accepted: true }
  | { accepted: false; refusal: ClientVersionRefusal };

/**
 * Pure: whether a presented client version is accepted. A client that
 * presents no version (it predates the field) or one that is not a version
 * at all is refused once a range is set. Prerelease versions are compared
 * like any other.
 */
export function decideClientVersion(
  client_version: string | null,
  accepted_client_versions: string | null,
): ClientVersionDecision {
  if (accepted_client_versions === null) {
    return { accepted: true };
  }
  const version: string | null = client_version === null ? null : semver.valid(client_version);
  if (
    version !== null &&
    semver.satisfies(version, accepted_client_versions, { includePrerelease: true })
  ) {
    return { accepted: true };
  }
  return {
    accepted: false,
    refusal: { code: CLIENT_VERSION_REFUSED, client_version, accepted_client_versions },
  };
}

/** The `connect_error` a refused client receives. */
export function createClientVersionRefusalError(refusal: ClientVersionRefusal): Error {
  return Object.assign(new Error(describeClientVersionRefusal(refusal)), { data: refusal });
}

export default function setupClientVersionMiddleware({
  server,
  accepted_client_versions,
}: ISetupClientVersionMiddlewareOpts): void {
  verbose(
    accepted_client_versions === null
      ? "No client version range; every client version is accepted (and logged)."
      : `Setting up the client version middleware; accepting client versions ${accepted_client_versions}.`,
  );

  server.use((socket, next): void => {
    const client_version: string | null = readHandshakeClientVersion(socket.handshake.auth);
    const decision: ClientVersionDecision = decideClientVersion(
      client_version,
      accepted_client_versions,
    );
    if (!decision.accepted) {
      warn(
        `Refusing socket '${socket.id}': client version ${client_version ?? "(none)"} is not in ACCEPTED_CLIENT_VERSIONS (${accepted_client_versions}).`,
      );
      next(createClientVersionRefusalError(decision.refusal));
      return;
    }
    verbose(`Socket '${socket.id}' presented client version ${client_version ?? "(none)"}.`);
    next();
  });
}
