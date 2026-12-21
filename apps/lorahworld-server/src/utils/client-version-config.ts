// client-version-config.ts
//
// Which versions of the Lorahworld client this game server accepts: a
// semver range over the client's app version (apps/lorahworld-client/
// package.json), which every client presents in its handshake. See
// setup-client-version-middleware.ts for the check, and the
// `client-versions` skill for when to raise the minimum below.
//
// By default the server accepts the versions from MINIMUM_CLIENT_VERSION on:
// the oldest client this server's code still works with. The
// ACCEPTED_CLIENT_VERSIONS environment variable replaces that range on one
// deployment — to hold a minimum back while a release is on its way, or to
// demand more than the code does.

import semver from "semver";

/**
 * The oldest client version this server works with. Raise it — to the
 * client version that ships alongside — in the same change as anything an
 * older client cannot follow: a request or event it would send or read
 * wrongly, content it does not have in its registries (it throws on an id
 * it does not know), physics it would predict differently. The `client-versions`
 * skill has the rules. It never runs ahead of the client's own version
 * (client-version-config.test.ts checks), or the newest client is refused.
 *
 * 0.0.39 is the first client that presents its version at all.
 * 0.0.40: wool, shears, the dyes and the bed — items and a block older
 * clients do not know, a sheep's `shorn` and the `spawnPointUpdated` event.
 * 0.0.41: swimming and fishing — swimming changes the movement older
 * clients predict (they would sink where the server floats them), and the
 * fishing rod, the fish, the fishing skill tree and its skills are content
 * they do not know (`playerMoved.swimming`, `fishingLineUpdated`).
 * 0.0.42: villages and quests — the villagers are NPCs older clients do not
 * know (they throw on the ids in `npcsInWorld`), the dialog's replies may
 * now number more than six, and the `questLog` event and the quests' ids
 * are new.
 * 0.0.47: interest management — players and mobs out of a player's range
 * are no longer sent to them, and an older client, which does not know
 * the `entitiesOutOfRange` event telling it to forget them, would keep
 * them standing frozen where it last saw them; a player's state is sent
 * only when it changes, which stopped older clients' status effect and
 * respawn countdowns (they counted from that state's tick).
 * 0.0.48: the hedge, crate and woodpile blocks and their items, and the
 * cobblestone ground — ids older clients throw on.
 */
export const MINIMUM_CLIENT_VERSION = "0.0.48" as const satisfies string;

/** The range accepted when ACCEPTED_CLIENT_VERSIONS is unset or blank. */
export const DEFAULT_ACCEPTED_CLIENT_VERSIONS: string = `>=${MINIMUM_CLIENT_VERSION}`;

/**
 * Pure: the accepted range — as written (trimmed) when the environment sets
 * one, else {@link DEFAULT_ACCEPTED_CLIENT_VERSIONS}. Blank counts as unset
 * (docker compose passes unset variables through as blank). Throws —
 * refusing to boot — on a value that is not a semver range: a typo would
 * otherwise refuse every player.
 */
export function parseAcceptedClientVersions(raw: string | undefined): string {
  const value: string | undefined = raw?.trim();
  if (!value) {
    return DEFAULT_ACCEPTED_CLIENT_VERSIONS;
  }
  if (semver.validRange(value) === null) {
    throw new TypeError(
      `Environment variable 'ACCEPTED_CLIENT_VERSIONS' must be a semver range (e.g. ">=0.0.39" or "^0.1.0"), got '${value}'!`,
    );
  }
  return value;
}
