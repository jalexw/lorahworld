---
name: game-screenshots
description: Taking in-game screenshots of Lorahworld in an agent coding session — a headless Playwright drive of the local dev stack — that show the subject clearly. The weather pinned to clear and the time to noon through the client's debug handle (and waited on), no mobs, a render distance of 10–12 so the view-distance fog sits far off, the subject framed well inside the fog's near distance and away from snow / sand / dirt haze, the terrain streamed in and the sky eased, the pointer lock taken to hide the "Click to look around" hint, first person to get the character out of the frame, and every shot looked at before it is shown. Use when taking screenshots (or a recording) of the game to show or verify a change, for a PR, a reply or a review, or when shots come out foggy, hazy, washed out, dark, empty or blocked by the HUD.
---

# Game screenshots

A screenshot that is meant to show something has to show it. The overworld
draws fog on purpose — weather, distance, the ground's mood, the morning
mist, the night — and a headless drive that ignores it gets a white haze
with the subject somewhere inside. Set the scene up before shooting, and
look at every shot before handing it over.

## Why shots come out hazy

The fog's far edge is the nearest of these, multiplied together
(`Atmosphere/atmosphere-fog.ts`, the client's `ground-mood.ts`; see
`worlds-and-admin`, "the atmosphere frame"):

| Source | Effect | Fix |
| --- | --- | --- |
| **View distance** | The overworld's view fog starts at 50 % and is solid at 95 % of the view distance = render distance × chunk size (10). The client default of 5 chunks fogs from **25** to **47** blocks; 4 chunks from 20 to 38. | Seed a render distance of 10–12 (fog from 50–60 blocks). Never lower it to load faster. Admins are exempt from the server's `client_max_render_distance` cap (14). |
| **Weather** | Fog distances × 1 clear, 0.8 cloudy, 0.55 rain, 0.45 storm, **0.3 fog**. Weather rolls on its own every few minutes. | `setWeather("clear")` and wait until the client sees it; re-pin before each batch of shots. |
| **Ground under the camera** | Snow and ice × 0.85 (white glare), sand × 0.9, the dead forest's dirt × 0.72 (grey murk), each tinting the haze. | Shoot from over grass where you can; otherwise get closer. |
| **Time of day** | Dawn mist thickens the fog from just before sunrise (phase 0) until about phase 0.12; night is dark. | `setTime(0.25)` (noon) unless the shot is about the sky. |

What went wrong once: map editor shots taken at render distance 4, over
the snowy spawn, with the subject 26–33 blocks off. The weather was clear,
but the fog ran from about 17 to 32 blocks, so the castle and cottage were
white shapes. Render distance 12 at noon, framed 20–40 blocks off, made
the same scene crisp.

## The recipe

1. **The stack.** Insecure dev mode with your player uid in the server's
   `ADMIN_UIDS` (see CLAUDE.md, "Local dev without the auth server");
   `DEFAULT_MOB_SPAWNING=no-mobs` on the server keeps animals out of frame.
   No docker in a cloud session: `initdb` a scratch Postgres cluster
   somewhere the `postgres` user can reach (not under the scratchpad's
   `/tmp/claude-*` folders), start it on a spare port, and point the
   `POSTGRES_*` variables at it.
2. **Seed the client before it loads** (`context.addInitScript`):
   `server-connection-settings` → `{ state: { settings: { game_server_url, game_server_password: "", uid } }, version: 0 }`,
   `render-distance` → `{ state: { renderDistance: 12 }, version: 1 }`,
   `graphics-settings` → `{ state: { resolutionScale: "100" }, version: 1 }`
   (a software renderer's few frames a second would have the default
   "Auto" resolution draw the shots with fewer pixels — see
   `client-performance`, "Resolution"). Bloom and the sun's lens flare are
   on by default in a desktop context: add `bloom: false` / `lensFlare: false`
   to that state when a shot must show exact colours, or the sun's flare
   would lie over the subject. Use a desktop context (no `hasTouch`) unless the touch controls are the
   subject.
3. **Wait for the game, not the page.** The loading screen's
   `progressbar` "Loading progress" is not there yet right after a
   navigation, so `waitFor({ state: "detached" })` alone passes at once and
   you shoot the loading screen. Wait for it `attached`, then `detached`.
4. **Pin the scene through `window.__lorahworldDebug`**
   (`game/hooks/useExposeGameDebugHandle.ts`; each runs the admin command
   over the page's own socket and resolves with its ack):
   `setWeather("clear")` then `waitForFunction(() => __lorahworldDebug.getWorldWeather()?.weather === "clear")`;
   `setTime(0.25)`; `setMobSpawning("no-mobs")`.
5. **Let it settle.** Wait for `getTerrainStreaming().missing_chunks === 0`,
   then about 6 s: the sky, light and fog ease toward a new weather or time
   over a couple of seconds. The arrival into the world (the camera's swoop
   down from a high shot, the lifting mist, the iris, the HUD held back —
   `character-and-camera`, "Arriving in a world") is over 2.6 s after the
   loading screen starts to fade, well inside that wait. To shoot the
   arrival itself on a slow software-rendered page, hold it at a moment with
   `pinWorldArrival(seconds)` and let it go with `pinWorldArrival(null)`.
6. **Clear the HUD's way.** Click the canvas once to take the pointer lock.
   That hides the "Click to look around" hint, and the first click only takes
   the lock, never using an item. Check `document.pointerLockElement`. Press
   `KeyV` for first person when the world is the subject, so your
   character's head is not in the middle of the frame.
7. **Frame it.** `setCameraOrientation(yaw, pitch)`: yaw 0 faces south
   (+z), π north (−z); negative pitch looks down. Keep the subject well inside
   the fog's near edge (under ~50 blocks at render distance 12, less over
   snow), and read `getPlayerPositions()` to know where you are.
8. **Look at every shot** (Read the PNG) before showing it. If it is hazy,
   dark, empty or covered by a dialog, find out which of the above caused
   it and shoot again; do not hand over a shot the reader has to squint at.

## Pitfalls in a scripted drive

- **Chat commands:** press `KeyT`, type, `Enter`. Enter sends *and closes*
  the chat, so an `Escape` after it opens the game menu. With the menu up,
  the canvas click takes no lock and the movement keys do nothing.
- **Flying** (spectator or map editor): W/A/S/D along the camera's heading,
  Space rises, `KeyC` sinks (avoid Ctrl in scripts — Ctrl+W), about 10
  blocks a second, with nothing to stop you going under the ground. Hold keys
  in short steps and check the position.
- **Clicks act.** Once the pointer is locked, a left click mines or breaks
  and a right click places or uses. Click the canvas only to take the
  lock. A headless pointer-locked mouse move turns the camera, so set the
  orientation again after any mouse action.
- **Walking somewhere exact.** At 1280×720 a software-rendered frame takes
  about 300 ms, and a screenshot more — a key held "for 500 ms" moves the
  player for as long as the frames that saw it down, several seconds when
  a shot is taken meanwhile. `getPlayerPositions()` is the server's echo, a
  second or more behind on such a page, so stopping "when x passes 20"
  overshoots. Walk in short pulses and wait for the position to stop
  changing before the next; walk at a small viewport
  (`page.setViewportSize`, ~480×270 draws 3–4× faster) and enlarge it for
  the shots; crouch-walk (`KeyC` + `KeyW`, 0.3× speed) the last stretch to
  an edge, which nothing stops you walking off. Never take a shot with a
  movement key down.
- **A test world offline:** `/play-offline` posts its Worker a
  `{ type: "boot", options }` message whose `options.config` is laid over the
  local server's config, so a drive can wrap `Worker.prototype.postMessage`
  in an init script and set `default_world_id` and
  `default_terrain_generator` to a test world's. Its other settings (no
  mobs, keep inventory…) come from the dedicated server's config resolution
  (`apps/lorahworld-server/src/utils/config.ts`), not the boot — pass
  `default_mob_spawning: "no-mobs"` and the rest too.
- **Timed reactions** (reeling in a bite, a 1.1 s window): the HUD and the
  page's timers trail the event by up to a second on a slow page; react
  from a wrapped `Worker` message listener (offline play) the moment the
  event's packet arrives instead of watching the DOM.
- **Software rendering is slow.** Headless Chromium draws with SwiftShader
  (`--use-angle=swiftshader --enable-unsafe-swiftshader`). Loading a render
  distance of 12 takes minutes, so give the waits generous timeouts rather
  than shrinking the render distance.

The PR screenshot bot (`apps/lorahworld-pr-screenshot-bot/src/capture.ts`)
does all of this for CI. Read its `setWorldWeather`, `clearWorldOfMobs` and
`waitForTerrainToStream` for the waits and their timeouts, and copy them
rather than reinventing them.
