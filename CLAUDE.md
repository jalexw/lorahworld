# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Lorahworld is a 3D multiplayer fantasy RPG built with a Bun/Turborepo monorepo. The game features real-time multiplayer via Socket.IO with a tick-based authoritative server — and the same server, as a library, runs inside the browser for offline single-player (the client is a PWA).

## Commands

```bash
# Install dependencies
bun install

# Development (runs both client and server)
bun run dev

# Build all packages
bun run build

# Typecheck all packages
bun run typecheck

# Run all tests
bun run test

# Run tests for a specific workspace
bun run test --filter @lorahworld/game-server   # the game loop, world manager, socket handlers
bun run test --filter @lorahworld/server        # the dedicated server's config, auth, database
bun run test --filter @lorahworld/client
bun run test --filter @lorahworld/common

# Run a single test file
bun test path/to/file.test.ts
```

The apps consume the packages' **built** `dist`, so after changing
`packages/lorahworld-common` run `cd packages/lorahworld-common && bun run build`
— and after changing `packages/lorahworld-game-server` (which itself consumes
common's `dist`) `cd packages/lorahworld-game-server && bun run build` —
before typechecking or testing what depends on them (`bun run typecheck` /
`bun run test` at the root go through turbo, which builds the packages
first; a running `bun run dev` needs a restart to pick a rebuilt package up).

### Local dev without the auth server

Normal gameplay authenticates sockets with a SchemaVaults access token, which
local dev can't mint. To play locally, enable the opt-in insecure dev mode:

1. Set `DANGEROUSLY_ALLOW_INSECURE_UID_AUTH="true"` in both
   `apps/lorahworld-server/.env` (with `SCHEMAVAULTS_APP_ENVIRONMENT="development"`)
   and `apps/lorahworld-client/.env` (with
   `DEFAULT_GAME_SERVER_URL="http://localhost:4269"`) — see the `.env.example`
   files. Alternatively `./dev.sh` (docker compose `development` profile) has
   the flag pre-set.
2. Start Postgres (`docker compose --profile db up -d`) and run `bun run dev`.
3. Open `http://localhost:4268/connect`, generate/enter a Player UID (any
   UUID), and connect — the uid is sent raw in the Socket.IO handshake and the
   server trusts it without token validation. Then create or select a
   character (a first-time player is walked through the `/game/welcome` flow;
   otherwise on the `/game/characters` page) to join the game from the lobby.
   A character new to the server starts in the tutorial world; set
   `TUTORIAL_WORLD="disabled"` on the server to go straight to the default
   world (see the `tutorial` skill).

The server only honors the flag in the `development` and `test` environments
and refuses to boot with it in staging/production (or with
`NODE_ENV=production` in the `development` environment — compiled test
deployments may use it). Two clients sharing a UID are the same player as far
as the server is concerned.

Production deployment, the game server password, granting admins, and the
healthcheck endpoints are documented for operators in `README.md`.

### Playing with no server at all

`http://localhost:4268/play-offline` needs neither the game server nor
Postgres: the game server runs in a Web Worker of the page, on in-memory
storage (nothing is saved). It is the quickest way to try a gameplay change
in a browser. The service worker that makes the client open with no
connection only registers in production builds — see the `offline-play`
skill.

## Monorepo Structure

- **apps/lorahworld-client** — Next.js 16 + React 19 + React Three Fiber client (port 4268), a PWA: `public/sw.js` keeps it on the device, and `src/offline/` + the `/play-offline` page run the game single-player against a game server inside a Web Worker (see the `offline-play` skill). `src/app/` routes (the lobby pages under `(authenticated)/game/(dashboard)/` — the lobby, the characters page, the character editor, the admin worlds page — share the `@schemavaults/ui` `DashboardLayout` chrome — sidebar navigation with an admin-only group, the server chat in the top bar, a "Leave Server" footer button — while `game/play` and the first-join `game/welcome` flow stay fullscreen outside that route group), `src/game/` the Three.js game (scene, camera, HUD, controls, per-feature stores under `src/game/stores/`), `src/components/` (character editor, headshots, wiki, the lobby's server chat panel, the title screen and its sky backdrop), `src/contexts/`, `src/hooks/`, `src/lib/` (pure helpers).
- **apps/lorahworld-server** — the dedicated game server (port 4269): a thin Bun host around `@lorahworld/game-server` that supplies Socket.IO (with the auth / password middlewares), Postgres (`src/db/`, the stores, migrations), the env config and one worker thread per world; see the `game-server` skill.
- **apps/lorahworld-deploy-webhook** — zero-dependency Bun sidecar on the production VM (port 4270, loopback) that redeploys on push to main; see `README.md` ("Automatic deploys").
- **apps/lorahworld-pr-screenshot-bot** — Playwright bot behind `.github/workflows/pr-screenshots.yml`; run by hand for a PR (`workflow_dispatch` with its number — no longer on every PR, since `/play-offline` covers quick looks), it boots the stack in insecure dev mode (the world spawning no mobs, the bot's uid seeded as an admin so it can run `setWeather`, `setTime` and `setMobSpawning` — it switches the world to `no-mobs` (peaceful would keep its animals) and waits for the mobs to clear before any in-world shot, and streams a larger render distance than the client's default at a fixed full resolution), screenshots the first-join welcome / lobby / spawn / the arrival's swoop (held a moment in with `pinWorldArrival`) / the overworld sky in each weather condition / the stars at midnight, the full moon and the morning sun / a two-player scene / the touch controls from a phone-sized touch context / the character editor, pushes the PNGs to the `pr-screenshots` branch, and upserts one PR comment embedding them. Its `bun run profile:sprint` is the headless sprint profile (see the `client-performance` skill).
- **packages/lorahworld-game-server** — the game server itself, as a library (`@lorahworld/game-server/*`): `create-game-server.ts` (the composition root every host calls), `game-loop/`, `world/` (WorldManager, WorldHandle, the world worker), `socket-handlers/`, `admin/` and `dungeons/` controllers, `terrain/` (the persistence queue), `perf/`, and the seams a host fills — `transport/` (sockets), `storage/` (with the in-memory storage), `world/world-runtime.ts` — plus `local/`, the complete in-browser host. No Socket.IO, Postgres, `node:` or `process.env` in it: it must run in a browser worker.
- **packages/lorahworld-common** — shared types, Zod schemas, and game logic (`@lorahworld/common/*`, exports mapped in its `package.json`): `GameState/` (schema + builder + `simulation/`), `SocketEvents/`, `player/`, `physics/`, `Terrain/`, `Blocks/`, `Inventory/`, `Equipment/`, `Combat/`, `Archery/`, `SkillTrees/`, `ItemAbilities/`, `PlayerStats/`, `StatusEffects/`, `Farming/`, `Crafting/`, `Potions/`, `Structures/` (with the castles' loot tables), `Prefabs/` (the map editor's pre-made structures), `MapEditor/` (its reach, palette and terrain brush), `Dungeons/`, `Tutorial/` (the tutorial world new characters start in), `Npcs/` (NPCs and their dialog trees), `Emotes/` (the emote registry), `TestWorlds/`, `Atmosphere/`, `GameModes/`, `WorldTime.ts`, `WorldDefinition.ts`, `GameServerHttpRoutes.ts`.

Both client and server use `@/*` for `./src/*`.

## Core Design Rules

- **The server is authoritative — wherever it runs.** Every world runs a tick-based game loop (default 40 ticks/sec) in `packages/lorahworld-game-server/src/game-loop/` (on the dedicated server, or in the page's Web Worker when playing offline): process queued inputs → simulate → broadcast. Game logic lives in the shared `GameState/game-state-builder.ts` and `GameState/simulation/*` (pure functions taking the state, config, living players and a log callback) so the client can predict movement with the same physics. The client never edits state locally except the documented optimistic block edits; inventory, combat, and world membership all come back from the server.
- **Content is data in registries, not branches in code.** Items (`Inventory/item-type-registry.ts`; wearables are items with a `wearable` definition), equipment slots (`Equipment/`), rig styles (`player/rig/`), spells (`Combat/spells/`, one file per school), melee strikes (`Combat/MeleeStrike.ts`), mobs (`Combat/MobType.ts`), bows (`Archery/bows.ts`), skill trees and skills (`SkillTrees/`), blocks (`Blocks/BlockType.ts`), growing blocks — crops and bee hives (`Farming/`), crafting recipes, stations and material groups (`Crafting/`), potions (`Potions/`), structures and loot tables (`Structures/`), the map editor's prefabs (`Prefabs/`) and terrain brush tools (`MapEditor/`), dungeons (`Dungeons/dungeons/`), NPCs and their dialog (`Npcs/`), player stats (`PlayerStats/`), status effects (`StatusEffects/`), wands and grimoires (`Inventory/`), terrain generators (`Terrain/ChunkTerrainGenerator/registry.ts`), atmosphere types and weather conditions (`Atmosphere/`), player game modes — survival, spectator, map editor (`GameModes/`) —, emotes (`Emotes/`), animation clips, sound effects, and projectile/mob client models are all registries. Adding an entry is what adds a feature: the schemas, wire events, HUD, and the in-client wiki (`/docs`) walk the registry. Look for the registry before adding a `switch`.
- **Mouse, touch and gamepad produce the same inputs.** The keyboard, the touch controls' stick and a gamepad's left stick all resolve to one `MovementIntent` (`game/controls/movement-intent.ts`), the mouse buttons, the touch Attack / Use buttons and a gamepad's triggers press the same `IGameActions`, the touch menu row and a gamepad's buttons share the menu keys' rules (`game/controls/menu-dialog-toggles.ts`), and anything that reads the aim gates on `isAimEngaged()` (pointer lock, touch controls *or* a gamepad in use), never on the pointer lock alone — see the `mobile-touch-controls` and `gamepad-controls` skills.
- **The wire protocol is typed once.** `SocketEvents/ClientToServerEvents.ts` and `ServerToClientEvents.ts` are the source of truth for every socket event; each payload has its own request/event file with a Zod schema beside it. Do not list events elsewhere — read those files.
- **Persistence is per world and serialized.** All of a world's terrain/block writes go through one queue (`terrain/WorldPersistenceQueue.ts`) in game-loop order. Database migrations use `@schemavaults/dbh` — see the `database-migrations` skill.
- **No asset files for textures or sounds.** Terrain/block textures are procedural pixel-art recipes (`game/world/textures/`) and sound effects — and the music, scored as data and played by synth instruments — are Web Audio recipes (`game/audio/`); all pure and unit-tested. The textures are soft and warm — gentle flecks, hand-drawn motifs (grass tufts, pebbles) and a softening pass, not harsh speckle (see the `terrain` skill's "Textures"). Item icons in `public/items` are rendered from the same sprite recipes by `scripts/render-item-icons.ts`.
- **One look from the title screen to the HUD.** The client always renders in dark mode in the night-and-gold palette (`src/lib/theme/lorahworld-theme.ts`, applied as `@schemavaults/theme` override variables on `<html>`), so the lobby, the loading screen and the dialogs over the game all share it: use the theme tokens (`bg-card`, `text-primary`, `text-muted-foreground`, …), not fixed light colours. Titles use `font-display` — Cinzel, committed in `src/app/fonts/` and loaded with `next/font/local`; never `next/font/google` or a font CDN, so builds need no network. The pages on the way into the game sit in `components/title-screen/TitleScreen` over the animated `components/sky-backdrop/SkyBackdrop` (pure star field / terrain-noise hills, CSS opacity loops). The link preview (`app/opengraph-image.tsx`) and the home screen icons (`app/apple-icon.tsx`, the manifest's `app/maskable-icon.png/route.tsx`) are that sky as a still picture, drawn by `next/og` at build time from `components/brand-images/` — satori can't read WOFF2, so it sets Cinzel from the static WOFF weights beside the variable font.
- **Wiki pages are server components.** `cn` from `@schemavaults/ui` is client-only — compose plain class strings in `app/docs/`.

## Where to look: subsystem skills

Detailed subsystem guides live as Claude Code skills in `.claude/skills/<name>/SKILL.md`. Each one maps the feature to its files and gives the recipe for extending it. Read the relevant skill before working on that area.

| Skill | Covers |
| --- | --- |
| `socket-events` | The Socket.IO protocol: where request/event types and schemas live, server handlers, client handler hooks, admin acknowledged commands, and how to add an event end-to-end. |
| `game-server` | Server runtime: the `@lorahworld/game-server` package and what a host supplies (sockets, storage, world runtime), the dedicated server app around it, world workers and `WorldManager`, the game loop and post-tick broadcast, per-player rooms, persistence queue, the players' autosave and the graceful shutdown on SIGTERM / SIGINT, database tables and queries, auth / game-server-password middleware, HTTP healthcheck routes. |
| `terrain` | Terrain schemas and geometry (flat tiles, ramps, cliffs, smooth heightfield tiles with shallow / deep / frozen water), chunk terrain generators (`biome_v2` default — smooth ground, seas and lakes — and the terraced `biome_v1`, with their procedural tree variants and boulders), `TerrainMap`, chunk streaming and render distance, procedural textures, the smooth terrain mesh and the water shader (waves, surf, ripples, splashes), and the deterministic test worlds. |
| `voxel-blocks` | The block registry (the masonry — stone bricks, cobblestone, stairs, battlements — the chest, the oak fence whose rails join its neighbours, and still water among it), the cottage blocks (cherry and birch planks, the hay bale, the bookshelf, the woven rug, the flower pot, the glowing lantern), the village blocks (pine planks, thatch and thatch stairs, oak stairs, clay bricks, plaster, the timber frame, the glass window, the barrel, the oak table and chair), the water fountain (solid, its spray and babble on the client, watering the crops beside it), the cottagecore decorations (pantry shelf, crockery dresser, patchwork quilt, picnic blanket, candles, picnic basket, tea table, rose trellis) and the white picket fence, the castle blocks (mossy, cracked and chiseled stone bricks, the arrow slit, the iron portcullis, the heraldic banner, the suit of armour, the weapon rack, ivy and cobwebs), and the glowing blocks' lights, orientable blocks' facing and container blocks' contents, block collision and raycasting, place/break wire flow and validation, client instanced rendering, and optimistic edits. |
| `magic` | Everything a spell does besides fly: status effects on players and mobs (haste, water walking, barrier, bound, burning… — where each is read, how they reach client prediction), self buffs, party auras and heals, strikes round an aimed point, buffing projectiles and debuff riders, per-spell recasts, staves vs. wands, the arcane (Frieren-inspired), frost and enchantment schools, grimoires (an advanced spell is learned only with its book carried) and where they drop (the dungeon hoard chest, castle treasure), `spellEffectPlayed`, and the HUD's status bar and the spell / status visuals. |
| `combat-and-mobs` | Melee (the strike registry and each strike's own animation and sound), spells and projectiles, mana, holding your breath and drowning, mobs — hostile monsters and passive animals — with their AI and light-driven spawning (monsters in the dark, animals by day), the combat log, and the client's combat rendering. |
| `inventory-and-items` | Item types and use actions, the server-authoritative inventory, chests (`chestTransfer`, the chest dialog, the shared menu-dialog gating), dropped items, the hotbar and inventory menu, held item models, how they are carried (held steady through the stride) and the equip swap animation, and the equipment system (wearable items and iron armour that raises Defense, equipment slots, the starter outfit, dressing the rig — tunics and robes with hems, cuirasses, boots, helmets), the dresses, skirts and hair accessories (tutus, gowns, bows, ribbons, crowns) and fabric prints. |
| `player-stats` | The stat block, stat modifier formulas, and adding a stat or magic school. |
| `archery` | Bows and consumable arrows, the server-timed draw and release, arrows arcing under gravity and dropping back as pickups, goblin loot, and the bow's client side (models, upper-body draw/release clips, first-person aim, charge ring). |
| `skill-trees` | The skill tree registry (archery, swordsmanship, axemanship, the five magic schools, stamina; passive and ability skills, modifiers scoped per tree), each tree's experience source, levels, spending and resetting points, skill persistence, the skills dialog, the admin `/xp` and `/loadout` commands — and weapon abilities: binding learned abilities to a staff, sword or battleaxe (`ItemAbilities/`, `setItemAbility`, the inventory's abilities panel), switching with R (the ability bar) and the server's check that a cast or strike is the held weapon's. |
| `worlds-and-admin` | Per-world clocks and `setTime`, per-world atmosphere types and live weather (`setWeather`: clear, cloudy, fog, rain, storm), the client's shared per-frame atmosphere state (`atmosphereFrame`) and everything that follows it — the sky dome, view-distance fog and dawn mist, sun, moon and stars, clouds, rain, snow, lightning, wind, the lights —, the admins table and admin chat commands, the worlds admin page, creating worlds from it (any generator, test world copies included), world deletion, world swapping and portals. |
| `crafting-and-potions` | Crafting, cooking and brewing: the recipe registry (by hand, or at a station within reach — the workbench, the campfire, the alchemy table; decor and home cooking among the categories), material groups, the server's `craftItem`, the crafting dialog (B, the touch menu, a right click on a station), the potion registry (status effects, healing, mana), drinking (`drink` on `consumeInventoryItem`), water breathing, the alchemy skill tree, potions in loot, and the station blocks', flasks' and potions' art. |
| `farming` | Growing blocks (the wheat crop, the bee hive that fills with honey): the farming registry and its growth boosts (flowers, water, rain), the server's farming step and growth index, tilling with a hoe, sowing, harvesting (scaled by the botany skill tree), wild hives in trees, growth stages on the wire and in `world_blocks`, the stage-by-stage rendering, the bee particle effect and the crosshair farming hint. |
| `tutorial` | The tutorial world every new character starts in (`TUTORIAL_WORLD`), told as the opening of the story of conquering the Demon King (its people — Wren, Elder Maren, Captain Brannoc, Ilsa the seer — are NPCs to talk to): the reserved `tutorial` world and its row, characters' tutorial status and the WorldManager's join routing, finishing it through the rift (for good, state wiped for a fresh start) and the guards against going back, the vale — a village in a deep valley on the smooth terrain (a fountain and market stalls in its square, a windmill, a chapel, an apiary, a cottage garden, a gazebo by the pond, lamp posts along the road — nothing climbable within a sprinting jump of the terrace), walled in by a ring of crags — and its generator, the step registry (talk / reach / defeat / rift goals, the armoury kit, keyboard and touch wording), per-player progress and its persistence, the stationary training dummies, the `tutorialStatus` event and the HUD's tutorial panel. |
| `social` | Whispers (`sendPrivateMessage` / `privateMessage`, `/msg`, `/r`, Tab name completion, the whisper chime), the live server player list (re-sent to every socket as players come, go and change worlds; the lobby list, the in-game list on Tab, the touch Players dialog), and emotes (the emote registry, the `playEmote` world input and its cooldown, `playerEmoted`, the emote clips played on any player's rig and broken off by moving, the emote menu on G, `/emote` and a command per emote). |
| `npcs-and-dialog` | NPCs and dialog: the NPC type registry (look on the character rig, outfit, held item), dialog trees as data (nodes, replies, conditions on the tutorial step or what is carried, replies that finish a step or give items), NPCs in a world's state, the server-walked conversation (`talkToNpc`, `chooseDialogOption`, `npcDialog`, `npcsInWorld`, talking reach), and the client's NPC renderer (name tag, gold "!" marker), right click / Use to talk, the dialog panel and the wiki's People page. |
| `dungeons` | Dungeons built on worlds: the dungeon registry (hand-drawn maps, procedural rooms and corridors, and the rolled Demon King's Castle — moat, drawbridge, walkable ramparts, courtyards, throne room — built from layout features), their terrain generators and walls (standing because a dungeon world disallows building — the `building` world setting), rifts opening at random in overworlds (the `dungeon_portals` world setting, `/dungeonportals`, `/rift`) and which dungeons they lead to for the player they open near (each character's cleared dungeons, persisted — the Demon King's Castle only once every other dungeon is cleared), creating the dungeon world on first entry, its monster roster, dungeon objectives (slay every monster, or only the boss) and the exit rift once the objective is met, returning beside the rift, `world_dungeons`, cleanup, the HUD and wiki page. |
| `map-editor` | The admin-only map editor game mode: its block hands (any block, no inventory, long reach, building disabled or not), the prefab registry (the village's voxel models — cottage, log cabin, stone house, thatched cottage, brick house, tavern, barn, well, watchtower, animal pen, wheat field, village fountain, market stall, windmill, chapel, apiary, gazebo, cottage garden —, camps, totems, the seeded castle; rotation, foundations), the terrain brush on smooth ground, the acknowledged `placePrefab` / `editTerrain`, the batched `mapEdited` broadcast and write, and the client's panel (P), toolbar, previews and wiki entries. |
| `world-structures` | Generated structures: the structure registry (goblin camps, wizard totems, and abandoned castles — multi-chunk, rolled from the Demon King's castle plan, with loot chests filled from loot tables, and dressed with the castle blocks: mossy and cracked masonry, carved bands, arrow slits, a raised portcullis, banners, suits of armour, weapon racks, ivy and cobwebs), their layouts and the campfire / wizard totem blocks, where the biome generators place them (castles far from spawn, on a plinth over level-enough ground; camps and totems on clearings `biome_v2` levels), the server's structure sites and the garrisons posted when a player comes near, guard leashes, and the wiki's structures page. |
| `movement-physics` | Player movement and collision: the fixed-step model, wading through and sinking in water, the player collision body (a box as tall as the character, shorter crouched) against terrain + solid blocks as 3D cells (footing, swept walls, ceilings, corner sliding, crouching held down by low ceilings), client prediction vs. the server's sub-steps, and the parkour test world and suites. |
| `mobile-touch-controls` | Playing on phones and tablets: touch-first and phone-size detection (and the game menu's touch controls preference), the virtual movement stick (analog heading, sprint at the rim), the Attack / Use / Jump / Crouch buttons sharing the mouse buttons' action path, the top-right menu row, drag-to-look, the HUD's touch layout and safe-area insets, the "aim engaged" gate (pointer lock *or* touch), the fullscreen offer (Fullscreen API, landscape lock, the lobby's fullscreen join, the web app manifest for iPhones) and the game page's viewport. |
| `gamepad-controls` | Playing with a controller (Gamepad API, standard mapping): the per-frame poll ahead of the input loop, the pure step (dead zones, look curve, trigger hysteresis, sprint latch, crouch toggle), the binding tables (world, map editor, a dialog's own — the NPC replies on the D-pad), the commands run through the keys' and touch row's code, working every menu by focus (spatial D-pad moves, confirm = click — the inventory's click-to-move moves items —, back = Esc, tabs on the bumpers, right-stick scroll, the focus ring), the pad taking the aim from the mouse and back, the legend, prompts in the pad's own button names (tutorial `{token}`s, target hints, the minimap), and the scripted-pad browser check. |
| `character-and-camera` | The character rig and its rig styles (classic / petite), the body measurements derived from the rig, height and body type, the cute look (big round heads, big sparkly lidded eyes, rosy blush, round / pointed / elf ears, chubby limbs, mitten hands with a thumb, bean shoes), hair built from tapering locks (partings, curtains, tail bundles), the sculpted head and its tunable face (chin, cheekbones, eye distance, blush, freckles, nose, mouth and smile), the lofted body and trousers (broad, square-shouldered male builds with defined deltoids), the default look (Lorah), legwear cuts (trousers of a fit and length, skirts swung by the legs, tiered skirts), dresses (puff or no sleeves, necklines, sashes), fabric prints, hair tucked under hats and headbands, bows and crowns fitted over it, keyframe animation clips (built per rig style) and the melee strikes' own clips with the rig mirror that checks them for clearance, crouching, the camera view modes, the arrival into a world (the camera's swoop down into the player's view, the lifting mist, the iris, the HUD held back), the first-person view model, character headshots, and the character editor (including the face features and the outfit try-on). |
| `ambient-life` | Cosmetic, seeded life following the atmosphere frame: birds (flocks, perched birds that scatter, roosting at nests, bats), fireflies, butterflies, falling leaves and petals, campfire smoke and embers, fountain spray, cave dust — instanced, hidden while idle, picked per chunk on a throttle. |
| `client-audio` | Synthesized sound effects (recipe format, registry, playback, where sounds are triggered), the ambience soundscape, footsteps, and the adaptive soundtrack: original synthesized themes per place, scored in a scale-degree notation and blending from calm to battle with the danger. |
| `server-performance` | The game server profiler: per-tick spans and counters in every world worker (self vs. total time, tick rate, input wait, dropped movement inputs, the heaviest ticks), slow-tick warnings, the main thread's profile, `PERF_*` settings, the admin `/perf` command, the `perf:walk` benchmark, and the known causes of server lag. |
| `client-performance` | The client frame profiler: dropped-frame attribution, the F3 performance overlay, the debug handle's performance report, adding a span, the known causes of hitches, the canvas resolution (the Resolution setting and its Auto mode, the pixel ratio cap, the opaque context), the terrain worker that merges regions off the main thread, and prefetching the game's code from the lobby. |
| `game-screenshots` | Screenshots of the game in an agent session that show the subject: clear weather and noon pinned through the debug handle, no mobs, render distance 10–12 so the view fog sits far off, framing the subject short of the fog, avoiding snow / sand haze, settling, pointer lock and first person, and looking at every shot before showing it. |
| `wiki-docs` | The in-client `/docs` wiki: registry-driven pages, anchors, navigation, and mob previews. |
| `database-migrations` | Authoring and running `@schemavaults/dbh` Kysely migrations (installed by the SessionStart hook). |
| `offline-play` | Offline single-player and the PWA: the local game server (in-memory transport and storage, in-process worlds) the client boots in a Web Worker, the `/play-offline` page and its session, the local socket behind `GameServerConnection`, `GameExitContext`, and the service worker — precache manifest, registration, updates, the cached-worker pitfall. |
| `small-modules` | Keeping files under ~200 lines: splitting a module into a folder of sub-modules behind a barrel, one registry entry per file, and writing logic as standalone, testable pure functions. |

When you change how a subsystem works, update its skill rather than growing this file.
