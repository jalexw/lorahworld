---
name: client-versions
description: Lorahworld's client versions and the minimum client version the game server requires — the client's app version (apps/lorahworld-client/package.json) presented in every Socket.IO handshake, the server's built-in MINIMUM_CLIENT_VERSION and the ACCEPTED_CLIENT_VERSIONS override, the refusal and its update prompt, and above all WHEN a change must raise the minimum (new content an older client cannot look up, changed events or requests, physics the client predicts) and the recipe for raising it together with the client's version and its desktop release. Use when adding or changing a socket event or its schema, adding registry content the server sends to clients (blocks, items, mobs, spells, strikes, status effects, NPCs, emotes, structures, prefabs, dungeons, skills, terrain generators, atmospheres, weather), changing shared game rules or physics the client predicts, touching the handshake, bumping the client's version or preparing a release, or when the user mentions client versions, compatibility, old or outdated clients, MINIMUM_CLIENT_VERSION, ACCEPTED_CLIENT_VERSIONS, or refusing clients.
---

# Client versions and the minimum the server requires

A player can be on an older client than the server: the desktop app installs
a new release only when its player quits (and a portable copy only when its
player downloads one), and a page left open across a
deploy keeps its build (the service worker serves the cached one until every
Lorahworld tab closes), even when the server's restart reloads it. The server
refuses clients older than the oldest one its code still works with, so an
outdated player is told to update instead of crashing or desyncing part-way
into a game. **That minimum only means something if it is raised whenever a
change leaves older clients behind** — which is what this skill is for.

## How it works

| Piece | Where |
| --- | --- |
| The client's version | `version` in `apps/lorahworld-client/package.json` (semver), inlined by `next.config.ts` as `lib/client-version.ts`'s `CLIENT_VERSION` |
| Presented to the server | the handshake's `auth.client_version` (`lib/GameServerHandshakeAuth.ts`'s `withClientVersion`, used by `lib/game-server-connection/handshake-auth.ts`) |
| **The minimum** | `MINIMUM_CLIENT_VERSION` in `apps/lorahworld-server/src/utils/client-version-config.ts`; the default range is `>=` it |
| A deployment's override | `ACCEPTED_CLIENT_VERSIONS` (any semver range) replaces the default; blank counts as unset; an invalid range refuses to boot |
| The check | `apps/lorahworld-server/src/setup-client-version-middleware.ts`, the first Socket.IO middleware (before the password and the token); `decideClientVersion` is the pure part |
| Shared names | `@lorahworld/common/ClientVersion`: the handshake field, the refusal's code and schema, `describeClientVersionRefusal` |
| What the player sees | `components/game-server-connect-error/`: "Update Lorahworld to join this server", with **Update** in the desktop app (a link to `/downloads`, `DESKTOP_APP_DOWNLOAD_URL`, which the app answers with its updater — a restart into the downloaded update, or the site's downloads page) or **Reload** in a browser |
| Releases | each client version merged to main is published as the desktop app's GitHub Release `v<version>` (`.github/workflows/desktop.yml`), which installed apps update to by themselves and the site's `/downloads` lists (see `desktop-app`) |

A client that presents no version (0.0.38 and older) is refused under any
range; a version that is not semver is refused, never compared loosely. The
offline game never checks: its game server ships in the same build.

## When to raise the minimum

Ask: **if a player still on the last released client joined the server after
this change, would anything throw, desync, or silently fail?** If yes, raise
the minimum in the same change. If unsure, raise it — a prompt to update is
better than a crash mid-game.

**Raise it for:**

- **New content the server can send.** The client mostly does not validate
  incoming events; it looks ids up in its own compiled-in registries, and the
  lookups throw on an id they do not know (`getBlockTypeDefinition`,
  `getItemTypeDefinition`, `getMobTypeDefinition`, …). A new block, item
  (wearables, potions, grimoires, food…), mob or mob variant, spell, melee
  strike, status effect, NPC or dialog, emote, structure or prefab, dungeon,
  skill tree or skill, terrain generator, atmosphere or weather condition —
  anything with an id that reaches a client — crashes an older one the first
  time it meets it. The content registries live in `@lorahworld/common`
  (CLAUDE.md lists them).
- **Changed wire shapes.** A renamed or removed event; a field removed,
  renamed, retyped or given new meaning; a new value in an enum the client
  reads; a **required** field added to a client→server request (the server's
  strict Zod schemas refuse the older client's requests — silently, one
  action at a time). See `socket-events`.
- **Shared rules the client predicts.** Anything in `@lorahworld/common`
  that both sides run — movement physics, collision, terrain geometry, game
  rules the client predicts (`movement-physics`): an older client predicts
  differently and rubber-bands or desyncs.
- **A server→client event an older client needs to keep working**, e.g. one
  that replaces an event it relied on.
- **The handshake or authentication** changing shape.

**Leave it alone for:**

- **Server-only changes**: persistence, performance, logging, a server-side
  bug fix that changes nothing on the wire.
- **Client-only changes**: UI, rendering, audio, controls, the wiki. Older
  clients keep working; shipping these is a client release (bump the
  client's version — see below), not a requirement.
- **Purely additive wire changes an older client never notices**: a new
  client→server event (older clients never send it); a new server→client
  event (Socket.IO drops events nothing listens for); a new *optional* field
  the older client's handler ignores — check that handler does not pass the
  payload through a strict schema or a registry lookup first.

Prefer the compatible form when it is cheap — an optional request field the
server defaults, a fallback for an id the client does not know — so a
change need not lock anyone out. Content additions usually cannot avoid it.

## Raising it

1. **Bump the client's version** in `apps/lorahworld-client/package.json`
   (a patch bump while on 0.0.x: `0.0.39` → `0.0.40`) — unless this change
   already bumps it. It must be a version not yet released: check the
   repository's releases / `v*` tags.
2. **Set `MINIMUM_CLIENT_VERSION`** in
   `apps/lorahworld-server/src/utils/client-version-config.ts` to that same
   version.
3. **Say why in the commit message** ("raises the minimum client version to
   0.0.40: older clients throw on the new cherry blossom block"), so the
   history explains each step.
4. **Run the guard**: `bun test apps/lorahworld-server/src/utils/client-version-config.test.ts`
   fails when the minimum runs ahead of the client's own version (the newest
   client would be refused), and the full `bun run test` covers the rest.

What happens when it merges to main: the server redeploys with the new
minimum and restarts — connected players see the shutdown screen, which
reloads their page once the server is back, and a client still older than
the minimum is refused then — the site's client deploys, and the Desktop
app workflow publishes
the release `v<version>` once all three platforms have packaged — **several
minutes later** (and installed apps find it at their next look, at start or
every four hours). Until then a refused desktop player's Update finds
nothing newer, and the site's `/downloads` still lists the previous release. When that gap matters
and the server change can stay compatible for a while, split it: ship the
client release first with the minimum unchanged, then raise the minimum in a
follow-up change once the release is out.

## Bumping the client's version without raising the minimum

Every client version merged to main becomes a desktop release, so bump it to
ship user-visible client changes, and leave the minimum where it is when
older clients still work (the table above). Never lower the minimum to
"undo" a bump: a client older than the code's real minimum will break.

## Operators: `ACCEPTED_CLIENT_VERSIONS`

A deployment can replace the code's range — to hold the minimum back while a
release is on its way (`>=0.0.39`), or to demand more than the code does.
It replaces the code's minimum entirely, so **unset it once it is no longer
needed**: a stale override stops following the code, and later minimums
then never take effect. Documented for operators in README.md ("Accepted
client versions"), `.env.example` and `docker-compose.yml`.

## Seeing it

- In a browser: run the local stack in insecure dev mode (CLAUDE.md) with
  `ACCEPTED_CLIENT_VERSIONS=">=99.0.0"` on the server and connect — the
  refusal toast offers Reload. In the desktop app (`desktop-app`'s dev server
  mode, `LORAHWORLD_DESKTOP_DEV_SERVER_URL`) it offers Update.
- The server logs every socket's version (`verbose`), and each refusal
  (`warn`) with the range it applied.
- Tests: `client-version-config.test.ts`, `setup-client-version-middleware.test.ts`
  and its `.integration.test.ts` (a real Socket.IO handshake: what a refused
  client receives), `ClientVersion/client-version-handshake.test.ts`,
  `GameServerHandshakeAuth.test.ts`, `game-server-connect-error/describe-connect-error.test.ts`,
  and the desktop app's `release-version.test.ts`.
