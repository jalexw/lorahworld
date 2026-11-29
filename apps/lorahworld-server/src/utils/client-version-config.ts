// client-version-config.ts
//
// Which versions of the Lorahworld client this game server accepts
// (`ACCEPTED_CLIENT_VERSIONS`): a semver range over the client's app version
// (apps/lorahworld-client/package.json), which every client presents in its
// handshake. Unset, every client is accepted — clients from before the
// version was sent included. The desktop app is the client most likely to be
// out of date (it updates only when its player downloads a new release), but
// a browser tab left open across a deploy, or the PWA's cached build, can be
// behind too. See setup-client-version-middleware.ts.

import semver from "semver";

/**
 * Pure: the accepted range set in the environment, as written (trimmed), or
 * null when unset or blank. Throws — refusing to boot — on a value that is
 * not a semver range: a typo would otherwise refuse every player.
 */
export function parseAcceptedClientVersions(raw: string | undefined): string | null {
  const value: string | undefined = raw?.trim();
  if (!value) {
    return null;
  }
  if (semver.validRange(value) === null) {
    throw new TypeError(
      `Environment variable 'ACCEPTED_CLIENT_VERSIONS' must be a semver range (e.g. ">=0.0.39" or "^0.1.0"), got '${value}'!`,
    );
  }
  return value;
}
