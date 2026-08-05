# @lorahworld/pr-screenshot-bot

Captures screenshots of the running Lorahworld game — the **game lobby**, the
**spawn area** (in both third- and first-person views), and the **character
editor** — and posts them as a single, continuously updated comment on pull
requests.

## How it works

The `.github/workflows/pr-screenshots.yml` workflow runs on every pull request
(same-repo branches only):

1. Boots the full stack on the runner: Postgres (service container), the game
   server, and the Next.js client — in **insecure dev mode**
   (`DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true` on both apps), so the bot can
   self-declare a player uid without a SchemaVaults auth server. This is the
   same opt-in flow described under "Local dev without the auth server" in the
   repo `CLAUDE.md`.
2. `src/capture.ts` (Playwright + headless Chromium with software WebGL)
   seeds the client's persisted connection settings, then visits and
   screenshots:
   - `/game/lobby` — waits for the server's `serverConfig` announcement, then
     creates (or re-selects) the bot's character, which persists as the
     selected character,
   - `/game/character-editor` — waits for the 3D preview canvas,
   - `/game/play` — waits for the game canvas, which only mounts after every
     loading gate (connection, join, spawn, terrain, …) is ready, then clicks
     to engage pointer lock (hiding the mouse-look HUD hint) and captures the
     spawn twice: the default behind-the-back third-person view, and — after
     pressing `V` — the first-person view, which starts level at the horizon.
3. The workflow commits the PNGs to the **`pr-screenshots` branch** under
   `pr-<number>/`, appending a commit per run (no force pushes, so older
   commits stay resolvable).
4. `src/post-comment.ts` upserts one marker-tagged PR comment
   (`<!-- lorahworld-pr-screenshot-bot -->`) and edits the same comment in
   place on later pushes. On a **public** repository it embeds the images
   inline via `raw.githubusercontent.com/<repo>/<commit-sha>/…` URLs pinned
   to the just-pushed commit. On a **private** repository those URLs 404 for
   GitHub's anonymous Camo image proxy, so the comment instead links each
   PNG's `github.com/…/blob/<sha>/…` page, which renders the image for
   anyone with repository access. Visibility is detected automatically each
   run, so making the repo public upgrades the comment to inline images on
   the next push.

## Screens captured

Defined once in `src/screens.ts` (shared by capture + comment so they cannot
drift): `game-lobby`, `spawn-area-third-person`, `spawn-area-first-person`,
`character-editor`.

## Running locally

Start the stack (see `CLAUDE.md` → "Local dev without the auth server"), then:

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
| `SCREENSHOT_PLAYER_UID`      | fixed uuid               |
| `SCREENSHOT_CHARACTER_NAME`  | `Screenshot Bot`         |
| `PW_CHROMIUM_EXECUTABLE`     | Playwright's own browser |

## Future ideas

- Join extra headless players over socket.io-client so the lobby list and
  spawn area show real multiplayer state.
- Capture additional screens (connect form, in-game HUD states, night time).
- Visual diffing against the previous run to flag unexpected changes.
