# @lorahworld/desktop

Lorahworld as a desktop app for Windows, macOS and Linux: an Electron shell
around the client's static export — online play with the player's account,
and offline single-player with none. The shell is a main process only — the
game's page is the web client, sandboxed, with no preload and no access to
Node.

```bash
# The client's static export first (apps/lorahworld-client/out)
cd ../lorahworld-client && bun run build:static && cd -

bun run launch                 # build the main process and start the app
bun run launch --windowed      # ... in a window (F11 / Alt+Enter toggles)
bun run package                # this platform's installers → release/
bun run package:dir            # the unpacked app only
bun run smoke --packaged       # start the packaged app and check it comes up
bun run test                   # the shell's pure modules
```

The packaged app takes the **client's** version
(`apps/lorahworld-client/package.json`) — the one it presents to game servers.
Bumping it and merging to main publishes a GitHub Release `v<version>` with
every platform's installers (`.github/workflows/desktop.yml`).

To work on the game inside the app with hot reload (and the insecure dev
auth a local game server takes), point it at a running `bun run dev`
client:

```bash
LORAHWORLD_DESKTOP_DEV_SERVER_URL=http://localhost:4268 bun run launch --windowed --devtools
```

On Linux as root, or in a container, add `--no-sandbox`; without a display,
run under `xvfb-run -a`.

How it works — why the pages are served under the site's own origin, how
signing in works without the site's server, what the static export leaves
out, the CI workflow — is in the `desktop-app` skill:
[`.claude/skills/desktop-app/SKILL.md`](../../.claude/skills/desktop-app/SKILL.md).
