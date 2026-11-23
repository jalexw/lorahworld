# @lorahworld/pr-screenshot-bot

Captures screenshots of the running Lorahworld game — the **first-join
welcome**, the **game lobby**, the
**spawn area** (in both third- and first-person views), the **overworld sky
in each weather condition** (clear, cloudy, rain), a **two-player
multiplayer shot**, the **touch controls on a phone-sized screen**, and the
**character editor** — and posts them as a
single, continuously updated comment on pull requests.

## Running it

The `.github/workflows/pr-screenshots.yml` workflow runs only when dispatched
by hand, for one pull request: **Actions → PR Screenshots → Run workflow**,
entering the PR's number, or

```bash
gh workflow run pr-screenshots.yml -f pr_number=123
```

It captures the PR's current head commit (whichever branch the run is
dispatched from only decides which copy of the workflow file runs), and
refuses a PR from a fork, since a dispatched run's token can push and
comment. It used to run on every pull request; now that the game can be
played single-player with no server at all (`/play-offline`), the slow,
software-rendered capture is kept for the PRs that want screenshots.

## How it works

Each run:

1. Boots the full stack on the runner: Postgres (service container), the game
   server, and the Next.js client — in **insecure dev mode**
   (`DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true` on both apps), so the bot can
   self-declare a player uid without a SchemaVaults auth server. This is the
   same opt-in flow described under "Local dev without the auth server" in the
   repo `CLAUDE.md`. The bot's first player uid is also seeded into the game
   server's `ADMIN_UIDS`, so it may run the admin `setWeather` and
   `setMobSpawning` commands, and the world is created with **no mobs**
   (`DEFAULT_MOB_SPAWNING=no-mobs`) so no mob — not even an animal — ever
   spawns on the runner.
2. `src/capture.ts` (Playwright + headless Chromium with software WebGL)
   seeds the client's persisted connection settings and its render distance
   setting (`SCREENSHOT_RENDER_DISTANCE`, default 10 chunks — twice the
   client's default, so the in-world shots show a real horizon), and browses
   with **reduced motion** (`prefers-reduced-motion: reduce`), which holds the
   title screen's animated sky still: composited in software, its glows and
   twinkling stars alone kept every core of the runner busy, slowing the dev
   server's page compiles until a navigation timed out, and a still sky shoots
   the same on every run. It also seeds the sound settings with the music
   volume at 0, so the game never starts its synthesized soundtrack: nothing
   is listened to, and the two-page multiplayer shot needs every core. It
   then visits and screenshots:
   - `/game/welcome` — the guided first-join flow, on its name step,
   - `/game/characters` — creates (or re-selects) the bot's character, which
     persists as the selected character (a player with no characters is
     redirected from the lobby into the welcome flow, so the character is
     seeded here first),
   - `/game/lobby` — waits for the server's `serverConfig` announcement and
     the selected character's join button,
   - `/game/character-editor` — waits for the 3D preview canvas,
   - `/game/play` — waits for the game canvas, which only mounts after every
     loading gate (connection, join, spawn, terrain, …) is ready. Before
     anything in the world is shot it removes the two things that could make
     a shot differ between runs: it switches the world to **no-mobs** through
     the debug handle's `setMobSpawning` (an admin command over the page's
     own socket, which stops spawns and clears any mob already roaming,
     animals included — a peaceful world would keep its deer and rabbits;
     a slime wandering into frame, or biting player one mid-capture, was a
     source of flaky diffs) and waits until the client reports no mobs
     left (`getMobPositions`); then waits for every chunk within the larger
     render distance to stream in (`getTerrainStreaming`, best-effort with
     a timeout). It then clicks to engage pointer lock (hiding the
     mouse-look HUD hint) and captures the spawn twice: the default
     behind-the-back third-person view, and — after pressing `V` — the
     first-person view, which starts level at the horizon. Weather rolls on
     its own on the server, so the bot also pins it to clear (the debug
     handle's `setWeather`) to keep the spawn shots comparable between runs.
   - **weather** — still in first person, the bot switches the world to
     clear, cloudy and rain in turn. Each switch waits until the client
     itself reports the world in that weather (the debug handle's
     `getWorldWeather`, mirrored off the server's `timeSync`) rather than
     trusting the acknowledgement's timing — the page's main thread is
     starved by software-rendered WebGL on the runner, so an ack can land
     seconds late — and then for the client to ease the sky, light and rain
     streaks over before shooting. It ends by clearing the sky and swapping
     back to third person, so the multiplayer shot runs in the same
     conditions as the spawn shot (rain in first person is the heaviest
     thing the software-rendered page draws).
   - **multiplayer** — a second browser context joins the same world as its
     own player (own uid + character). Spawn locations are randomized, so the
     capture reads both players' positions through the client's debug handle
     (`window.__lorahworldDebug`, exposed in insecure-dev builds) and aims
     player one's third-person camera straight at player two before
     screenshotting: the remote character rendered by `MultiPlayerRenderer`,
     overhead health bar included.
   - **touch controls** — after the desktop context has left, the first
     player rejoins from a phone-sized (844×390 at 2×), touch-emulating
     browser context — a coarse primary pointer is what turns the client's
     on-screen controls on — and the HUD is shot with the movement stick,
     the Attack / Use / Jump / Crouch buttons, the menu row, the compact
     hotbar and the "Play fullscreen" offer in place.
3. The workflow commits the PNGs to the **`pr-screenshots` branch** under
   `pr-<number>/`, appending a commit per run (no force pushes, so older
   commits stay resolvable). Each publish also copies the client's
   `vercel.json` onto the branch (at the branch root and at
   `apps/lorahworld-client/`, matching the Vercel project's root directory):
   its `git.deploymentEnabled` map disables the `pr-screenshots` branch, so
   Vercel — which otherwise previews **every** pushed branch — never tries to
   build the code-less screenshots branch. Vercel reads that setting from the
   pushed commit itself, which is why the branch must carry the file rather
   than relying on the copy on `main`.
4. `src/post-comment.ts` upserts one marker-tagged PR comment
   (`<!-- lorahworld-pr-screenshot-bot -->`) and edits the same comment in
   place on later runs for that PR. On a **public** repository it embeds the images
   inline via `raw.githubusercontent.com/<repo>/<commit-sha>/…` URLs pinned
   to the just-pushed commit. On a **private** repository those URLs 404 for
   GitHub's anonymous Camo image proxy, so the comment instead links each
   PNG's `github.com/…/blob/<sha>/…` page, which renders the image for
   anyone with repository access. Visibility is detected automatically each
   run, so making the repo public upgrades the comment to inline images on
   the next run.

## Screens captured

Defined once in `src/screens.ts` (shared by capture + comment so they cannot
drift): `first-join-welcome`, `game-lobby`, `spawn-area-third-person`, `spawn-area-first-person`,
`weather-clear`, `weather-cloudy`, `weather-rain`, `multiplayer-two-players`,
`character-editor`.

## Running locally

Start the stack (see `CLAUDE.md` → "Local dev without the auth server") with
the bot's player uid in the server's `ADMIN_UIDS` (the default uid is
`5c23e75b-0f21-4d0e-9c1a-8f4a2d6b7e90`), then:

Note that the capture switches the world it joins to no-mobs, and the setting is
persisted to the world's row — run `/mobs standard` in the game chat (as an
admin) afterwards if you want mobs back in a local world.

```bash
cd apps/lorahworld-pr-screenshot-bot

# Install a Chromium for Playwright once (or point PW_CHROMIUM_EXECUTABLE at one):
bunx playwright install chromium

bun run capture                      # writes ./screenshots/*.png
DRY_RUN=true GITHUB_REPOSITORY=o/r PR_NUMBER=1 SCREENSHOTS_COMMIT_SHA=x \
  SCREENSHOTS_PATH=pr-1 PR_HEAD_SHA=y bun run comment   # print comment body
```

Capture configuration (all optional):

| Env var                      | Default                  |
| ---------------------------- | ------------------------ |
| `LORAHWORLD_CLIENT_URL`      | `http://localhost:4268`  |
| `LORAHWORLD_GAME_SERVER_URL` | `http://localhost:4269`  |
| `SCREENSHOTS_OUT_DIR`        | `./screenshots`          |
| `SCREENSHOT_RENDER_DISTANCE` | `10` (chunks)            |
| `SCREENSHOT_PLAYER_UID`      | fixed uuid               |
| `SCREENSHOT_CHARACTER_NAME`  | `Screenshot Bot`         |
| `SCREENSHOT_SECOND_PLAYER_UID` | fixed uuid             |
| `SCREENSHOT_SECOND_CHARACTER_NAME` | `Screenshot Bot Two` |
| `PW_CHROMIUM_EXECUTABLE`     | Playwright's own browser |

## Sprint profile

`bun run profile:sprint` (`src/sprint-profile.ts`) uses the same stack to
profile sprinting through the world in the browser: it joins, waits for the
terrain to stream in and the shader warm-up to finish, holds Shift+W
(hopping and turning when stopped) and prints the client frame profiler's
heaviest spans, writing the full report as JSON. Frame times under
software rendering mean nothing for real hardware; compare the CPU spans
between runs on the same machine (see the client's `client-performance`
skill).

| Env var                          | Default                     |
| -------------------------------- | --------------------------- |
| `SPRINT_PROFILE_RENDER_DISTANCE` | `5` (chunks)                |
| `SPRINT_PROFILE_SECONDS`         | `30`                        |
| `SPRINT_PROFILE_MODE`            | `sprint` (or `walk`)        |
| `SPRINT_PROFILE_VIEWPORT`        | `1024x576` (shows the minimap) |
| `SPRINT_PROFILE_UID`             | fixed uuid                  |
| `SPRINT_PROFILE_CHARACTER`       | `Sprint Profiler` (unique per uid) |
| `SPRINT_PROFILE_OUT`             | `./sprint-profile.json`     |

## Future ideas

- Capture additional screens (connect form, in-game HUD states, night time, a cavern world).
- Visual diffing against the previous run to flag unexpected changes.
