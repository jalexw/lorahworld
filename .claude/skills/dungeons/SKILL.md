---
name: dungeons
description: Lorahworld's dungeons — the dungeon registry (the hand-drawn Old Crypt and Golem Forge, the procedural Catacombs, Barrow and Spider Warren), fixed ASCII maps and procedural room-and-corridor layouts, the dungeon terrain generators (each dungeon's floor and its own unbreakable wall block — DUNGEON_WALL, BARROW_WALL, WEBBED_WALL, FORGE_WALL — in columns, braziers), rifts to dungeons opening at random in the overworld (the per-world dungeon_portals setting, /dungeonportals, the admin /rift), the rift arch (DUNGEON_GATE + DUNGEON_PORTAL), creating the dungeon world on first entry, posting its monster roster, counting the slain, the exit rift opening once every monster is dead, returning to the overworld beside the rift, the world_dungeons table, cleaning up dungeon worlds, the dungeon HUD and the /docs/dungeons wiki page. Use when the user mentions dungeons, rifts, dungeon portals, clearing a dungeon, the crypt, catacombs, barrow, spider warren or golem forge, dungeon walls, an exit portal, or adding a new dungeon.
---

# Dungeons

A dungeon is a **world of its own** built on the worlds system: a
fixed-size map of halls walled in unbreakable stone, a roster of monsters
posted when the first adventurer arrives, and a rift back out that only
opens once every one of them is dead. Rifts to dungeons open at random in
overworlds whose `dungeon_portals` setting is `enabled`; nothing about a
dungeon exists until someone steps through its rift. Shared code:
`packages/lorahworld-common/src/Dungeons/` (`@lorahworld/common/Dungeons`)
and `GameState/simulation/dungeon/`.

## The registry and layouts

| File | Role |
| --- | --- |
| `Dungeons/DungeonType.ts` | `dungeonTypeIds` (`old_crypt`, `catacombs`, `barrow`, `spider_warren`, `golem_forge`), `IDungeonTypeDefinition` (display name, description, `terrain_generator_id`, `layout`, `wall_height`, `wall_block_type` — one of `DUNGEON_WALL_BLOCK_TYPES`, the unbreakable block its walls are built of —, `floor_terrain_type` — the ground of its halls —, `portal_weight` — how often a random rift leads there). A layout is either `IFixedDungeonLayoutSpec` (`rows` of map characters + `monsters`: map letter → mob) or `IProceduralDungeonLayoutSpec` (map size, room count / size ranges, corridor width, monsters per room, a weighted `roster`, a `boss` beside the exit, braziers per room). |
| `Dungeons/dungeons/old-crypt.ts`, `catacombs.ts`, `barrow.ts`, `spider-warren.ts`, `golem-forge.ts`, `registry.ts` | One entry per file, assembled into `DUNGEON_TYPES` (`getDungeonTypeDefinition`, `listDungeonTypeDefinitions`, `findDungeonTypeByTerrainGenerator`). The Old Crypt is a 32×32 hand-drawn map (`crypt_v1`, 23 monsters: slimes, imps, goblins, an evil wizard by the exit). The Catacombs (`catacombs_v1`) are rolled per dungeon world: 48×48, 6-9 rooms joined by 3-wide corridors, slimes / goblins / imps, an evil wizard boss. Both are soot-black `DUNGEON_WALL` on a `STONE` floor. The Barrow (`barrows_v1`): rolled, 44×44, 5-8 burial chambers, skeletons / slimes / wraiths with a wraith boss, mossy `BARROW_WALL` on `DIRT`. The Spider Warren (`spider_warren_v1`): rolled, 50×50, 8-12 small chambers joined by 1-wide tunnels, cave spiders and skeletons, the broodmother as boss, low (3) cobwebbed `WEBBED_WALL` on `GRAVEL`. The Golem Forge (`golem_forge_v1`): a 36×34 hand-drawn map with the tallest walls (6) of glowing `FORGE_WALL` basalt on `STONE` — imps in the bellows gallery, stone golems in the anvil hall, skeletons in the slag pits, and a warden golem (`G`) by the exit; 21 monsters. |
| `Dungeons/DungeonLayout.ts` | `IDungeonLayout` — what both kinds resolve to: `width` × `depth` tiles, a `walls` bitmap, `entry` tiles (arrival and respawn), the `exit` tile, `monsters` (`spawn_id` = index, `mob_type_id`, `tile`) and `braziers`. The map sits at `DUNGEON_ORIGIN_X/Z` (0), its floor at `DUNGEON_FLOOR_Y` (0); tile helpers (`dungeonTileFloorCell`, `dungeonTileCentre`, `worldCellToDungeonTile`, `isDungeonWallTile`, `dungeonWorldBounds`). |
| `Dungeons/parse-dungeon-map.ts` | Fixed maps → layouts. `FIXED_DUNGEON_MAP_LEGEND`: `#` wall, `.` floor, `S` entry, `E` exit, `c` brazier, plus the map's monster letters. Strict: a ragged map, an open edge, no entry / exit or no room round the exit tile for the arch and its steps (`exitGateRoomTiles` / `hasRoomForExitGate`: the arch's footprint and approaches, spanning `DUNGEON_EXIT_GATE_AXIS` — 4 tiles along the exit's row plus the 2 rift columns on the rows either side) throws, so a broken map fails the registry test. The procedural stocking keeps the same tiles free of monsters and braziers. |
| `Dungeons/procedural/` | `rooms.ts` (place non-overlapping rooms, carve L-shaped corridors between nearest neighbours), `walk-distances.ts` (BFS over floor tiles), `stocking.ts` (monsters and braziers per room), `procedural-dungeon-layout.ts` (first room = entry, the room farthest on foot = exit + boss; rerolls a salted seed up to 16 times if fewer than two rooms fit). Deterministic per seed. |
| `Dungeons/resolve-dungeon-layout.ts` | `resolveDungeonLayout(dungeon_type_id, seed)` with a cache. The seed is `hashStringToSeed(world id)`, so the terrain generator and the simulation see the same dungeon. |
| `Dungeons/dungeon-terrain-generator.ts`, `dungeon-terrain-generators.ts` | One terrain generator per dungeon type. Chunks overlapping the map are a flat floor of the dungeon's `floor_terrain_type` at y=0 with `wall_height` blocks of its `wall_block_type` per wall tile and `CAMPFIRE` braziers; every other chunk is solid `STONE` rock at the wall height, its cliff face sealing the map's edge. There is no ceiling: the halls are open to the cavern's dark sky (the third-person camera keeps out of the walls by its own collision — see `character-and-camera`). Registered lazily in `Terrain/ChunkTerrainGenerator/registry.ts` (unlisted: not offered when creating a world). |
| `Dungeons/dungeon-gate.ts` | The rift arch: a rift `DUNGEON_GATE_RIFT_WIDTH` (2) wide and `DUNGEON_GATE_RIFT_HEIGHT` (4) tall of `DUNGEON_PORTAL` cells, framed by a pillar of `DUNGEON_GATE` either side and a lintel over the top (4×5 in all), spanning `x` or `z`; `anchor` is the rift's bottom cell at one end, the rift running from it along the axis. The rift stone is solid, so the rift must clear the tallest character of every rig style standing (the gate test checks it against `getPlayerCollisionBody` at the maximum height scale). Every helper derives from those two constants: `dungeonGateLayout` / `Blocks` / `Footprint` / `Approaches` / `ArrivalColumns`, `dungeonGateRiftMiddle` and `dungeonGateArrivalPosition` (two blocks in front of the rift's middle, where returners are set down). |
| `Dungeons/DungeonState.ts`, `dungeon-progress.ts` | Schemas: `WorldDungeon` (the `world_dungeons` row: type, return world, return position, `slain_spawn_ids`, `cleared`), `DungeonState` (that plus in-memory `posted_spawn_ids`, on `state.dungeon`), `DungeonPortalSite` (an open rift: type, anchor, axis, return position, `closes_at_tick`). `summarizeDungeonProgress` is the HUD / wiki count. |
| `Dungeons/dungeon-constants.ts`, `dungeon-world-id.ts` | Rift tuning (every 60 s, 40% chance, at most 2 open, 20 min lifetime, 12-28 blocks from a player) and `createDungeonWorldId` (`dungeon-` + 12 base-36 chars). |
| `Blocks/dungeon-block-types.ts` | The walls (`DUNGEON_WALL_BLOCK_TYPES`: `DUNGEON_WALL` soot-black masonry, `BARROW_WALL` "Barrow Stone", `WEBBED_WALL` "Webbed Rock", `FORGE_WALL` "Forge Basalt" — all solid stone), `DUNGEON_GATE` ("Rift Stone"), `DUNGEON_PORTAL` (non-solid, carries `portal_destination`). All are `unbreakable` and drop nothing; see `voxel-blocks`. |

## Simulation (`GameState/simulation/dungeon/`)

Run from the server's `simulate.ts` right after the structure garrisons:
`advanceDungeon()` then `maybeSpawnDungeonPortals()`. Both log
`TDungeonLogEntry`s (`dungeon-log.ts`: `dungeonProgress`, `worldMessage`,
`dungeonPortalOpened`, `dungeonPortalClosed`), drained by the tick into the
`onDungeonLog` hook.

- **`advance-dungeon.ts`** (dungeon worlds only). Once a player is in the
  world, posts each roster monster not yet slain on its tile as its chunk
  streams in, with `home_position` and `dungeon_spawn_id`; a monster the
  world's mob spawning setting keeps out (peaceful) counts as slain at once.
  A posted monster gone from `state.mobs` is slain; any change logs
  `dungeonProgress`. When every spawn is slain the dungeon is `cleared`, a
  `worldMessage` goes to the world, and the exit arch
  (`dungeonExitGatePlan`: on the exit tile, spanning x) rises once its chunk
  is streamed, its rift leading to `return_world_id`. A cleared dungeon
  booted again puts the arch straight back.
- **`dungeon-portal-sites.ts`** (worlds with `dungeon_portals: "enabled"`,
  never a dungeon). Every interval, with room under the cap and a lucky
  roll, picks a dungeon type by `portal_weight`, a player, and a spot
  (`find-dungeon-portal-spot.ts`: level, dry, integer-height ground under
  the arch, its approaches and the arrival columns, clear of blocks — the
  approaches and arrival as high as the rift — and of water, of players
  (measured to the rift's middle) and of the other rifts), places the arch with its rift naming a
  fresh dungeon world id, and tells nearby players. Sites close (arch
  removed) when `closes_at_tick` passes, when an admin disables the
  setting (`apply-set-dungeon-portals.ts`), or when the server closes one
  (`applyCloseDungeonPortal`, its dungeon is gone).
- **Rift edits are ephemeral.** The arches are the world's doing:
  `blockPlaced` / `blockBroken` with `by_uid: null` and `ephemeral: true`,
  so `isPersistedBlockEdit` keeps them out of `world_blocks`. Rifts (and
  their dungeons) never outlive the world process.
- **`detect-portal-contacts.ts`** — touching an open site's rift adds
  `dungeon_entrance` (type + return position) to the contact; touching a
  dungeon's exit rift adds `arrival_position` (the dungeon's return
  position).
- **`dungeon-spawn-location.ts`** — joins and respawns in a dungeon land on
  an entry tile; a join with `arrival_position` lands there instead.
- **`spawn-mobs.ts`** skips dungeons (the roster is all there is), and
  `mob-sight.ts` makes mobs in a dungeon need line of sight (through
  solid blocks) to take a new target, so they do not aggro through walls.
- **Admin:** `apply-set-dungeon-portals.ts` and
  `apply-admin-open-dungeon-portal.ts` (`/rift`: a rift right in front of
  the player, refused `in_dungeon` or `no_room`).

## Server

| File | Role |
| --- | --- |
| `db/migrations/00020-world-dungeon-portals.ts` | `worlds.dungeon_portals` (default `disabled`; existing worlds not on a `test_*` generator are switched on). |
| `db/migrations/00021-world-dungeons.ts`, `db/tables/world-dungeons.ts` | `world_dungeons` (`world_id` PK → `worlds` ON DELETE CASCADE, type, return world / position, `slain_spawn_ids` jsonb, `cleared_at`). Queries in `db/queries/world-dungeons/`: `createDungeonWorld` (both rows in one transaction; a taken name falls back to the id, a taken id returns null), `getWorldDungeon`, `listWorldDungeons`, `saveWorldDungeonProgress` (`cleared_at` stamped once). |
| `world/world-runtime.ts`, `world/world.worker.ts` | A world loads its `dungeon` row with its terrain; the worker posts `persistDungeonProgress` (through the persistence queue) and `dungeonPortals { opened, closed }` (every open rift counts as closed when the worker stops). |
| `dungeons/DungeonController.ts`, `describe-dungeon-world.ts` | `ensureDungeonWorld` on the first step through a rift (a cavern world named "<display name> <id suffix>", monsters never despawn, no rifts of its own, the origin's inventory-on-death rule and friction); deletes a cleared dungeon once it empties (closing the overworld rift to it), a dungeon whose rift closed once it is empty, and every dungeon at boot (`purgeDungeonsAtBoot`). |
| `world/WorldSwapController.ts` | A contact with `dungeon_entrance` and no world yet → `ensureDungeonWorld`, then the usual pending swap; `arrival_position` rides the pending swap into `WorldJoinRequest.arrival_position`. |
| `game-loop/post-tick-broadcast.ts` | `dungeonStatus` to the world on progress and privately on arrival, the arrival greeting, and `worldMessage` entries as `serverMessage`s. |
| `admin/WorldDungeonPortalsController.ts`, `socket-handlers/admin/setDungeonPortals.ts`, `openDungeonPortal.ts` | `/dungeonportals <enabled\|disabled> [world]` (persisted for every non-dungeon world + pushed live; disabling closes open rifts) and `/rift [old_crypt\|catacombs] [player]` (through `AdminPlayerCommandController`). |

`DEFAULT_DUNGEON_PORTALS` (`utils/config.ts`) sets the setting for newly
created worlds; the PR screenshot bot runs with it `disabled`.

## Client

Block colours and textures (`block-colors.ts`, `textures/dungeon-face-textures.ts` —
every dungeon wall's and the rift stone's pixel-art recipe —,
`block-appearance.ts`: the crimson rift, glowing rune stone, the forge
basalt's glowing seams);
`block-mining-controller.ts` never starts on an unbreakable block. The HUD's
`DungeonStatusPanel` (`game/hud/dungeon/`, top centre) reads
`game/stores/useDungeonStatusStore.ts`, fed by
`useHandleDungeonStatusEvent` (ignores other worlds' events) and cleared
with the world-scoped stores. Chat commands `dungeonportals.ts` and
`rift.ts`; the worlds page shows "Dungeon rifts" and "Dungeon" columns and
the create-world dialog has the setting. The minimap and the full-screen
map mark every open rift among the loaded blocks (`game/hud/map/`:
`map-dungeon-rifts.ts` groups the `DUNGEON_PORTAL` cells by destination
into one marker each, `draw-map-dungeon-rifts.ts` draws it, pinned to the
minimap's rim when the rift lies beyond it) — the overworld's rifts and a
cleared dungeon's way out alike. `/docs/dungeons`
(`components/docs/dungeon-wiki-stats.ts`, `dungeon-map-text.ts`) lists each
dungeon with its map, monsters, walls and rift odds; the map marks each kind
of monster with a letter of its own (`assignDungeonMonsterLetters`: the
first free initial, then letters of its last word — never `c`, the
brazier's), and `listDungeonsHolding` tells the mob page which dungeons
hold a mob (a dungeon-only mob "Lurks in" them).

## Tests

Common: `Dungeons/Dungeons.test.ts` (maps parse, procedural layouts are
connected and deterministic), `Dungeons/dungeon-terrain-generator.test.ts`,
`GameState/DungeonMonsters.test.ts` (the dungeon monsters),
`GameState/Dungeons.test.ts` (roster, progress, clearing, exit rift,
unbreakable walls), `GameState/DungeonPortals.test.ts` (rifts opening,
capping, closing, `/rift`, arrival positions), `simulation/mob-sight.test.ts`
(the fixtures are in `tests/dungeon-test-world.ts`). Server:
`dungeons/DungeonController.test.ts`, `game-loop/GameTickDungeons.test.ts`,
the rifts block of `WorldSwapController.test.ts`, the dungeon handlers in
`setup-connection-handlers.test.ts`. Client: `dungeon-wiki-stats.test.ts`, `lib/CameraClearance.test.ts` (the
third-person camera never ends up inside a wall or the rock, swept over
every floor tile of every dungeon),
`world-dungeon-label.test.ts`, `chat-commands.test.ts`,
`map-dungeon-rifts.test.ts` and `map-view.test.ts` (`pinnedMapPixel`).

## Adding a dungeon

1. Add the id to `dungeonTypeIds` and a module under `Dungeons/dungeons/`:
   a fixed map (walls all round, an `S` entry, an `E` exit with floor for
   the arch — one tile west of it to two east, and the two rift tiles (E and
   east of it) on the rows either side — monster letters mapped to mobs) or a procedural spec
   (`corridor_width` 1 carves single-block tunnels; an even width carves
   one wider); give it a new `terrain_generator_id` (a base64url string, so
   its length must not be 1 more than a multiple of 4 — `barrow_v1` fails,
   `barrows_v1` passes), a `wall_height` (at least 3), a `wall_block_type`
   (a new look is a block in `DUNGEON_WALL_BLOCK_TYPES` with a colour, a
   recipe in `dungeon-face-textures.ts` and an empty drop table), a
   `floor_terrain_type` and a positive `portal_weight` (relative odds a
   random rift leads there).
   Register it in `registry.ts` and the barrel.
2. Dungeon monsters must be hostile (the registry test checks), so a
   peaceful world's dungeon stands cleared rather than half-stocked. A new
   monster is a `combat-and-mobs`
   recipe (`spawn_weight: 0` keeps a dungeon-only mob out of the ambient
   spawner).
3. Rebuild common and run `Dungeons/Dungeons.test.ts` — the registry test
   parses every map and rolls procedural layouts across seeds. The terrain
   generator, `/rift`'s choices, the wiki page and the server need nothing
   more.
