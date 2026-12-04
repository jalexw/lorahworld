---
name: dungeons
description: Lorahworld's dungeons — the dungeon registry (the hand-drawn Old Crypt and Golem Forge, the procedural Catacombs, Barrow and Spider Warren, and the rolled Demon King's Castle with its moat, railed drawbridge, walkable ramparts, courtyards and throne room, its garrison kept inside the walls), fixed ASCII maps, procedural room-and-corridor layouts and procedural castles, dungeon objectives (slay every monster, or only the boss), layout features (walls of other heights and blocks, sunken floors like a moat, furniture blocks), the dungeon terrain generators (each dungeon's floor and its own wall block, kept standing by the dungeon world's disabled building — DUNGEON_WALL, BARROW_WALL, WEBBED_WALL, FORGE_WALL, CASTLE_WALL — in columns, braziers), rifts to dungeons opening at random in the overworld (the per-world dungeon_portals setting, /dungeonportals, the admin /rift) and which dungeons they may lead to for the player they open near (the Demon King's Castle only once a player has cleared every other dungeon — each character's cleared dungeons, persisted), the rift arch (DUNGEON_GATE + DUNGEON_PORTAL), creating the dungeon world on first entry, posting its monster roster, counting the slain, the exit rift opening once the dungeon's objective is met, returning to the overworld beside the rift, the world_dungeons table, cleaning up dungeon worlds, the dungeon HUD and the /docs/dungeons wiki page. Use when the user mentions dungeons, rifts, dungeon portals, clearing a dungeon, a dungeon's objective or win condition, bosses, the crypt, catacombs, barrow, spider warren, golem forge or the Demon King's castle, castles, moats, drawbridges, throne rooms, dungeon walls, an exit portal, or adding a new dungeon.
---

# Dungeons

A dungeon is a **world of its own** built on the worlds system: a
fixed-size map of halls walled in stone that nobody can break — the
dungeon world is created with building disabled (the `building` world
setting; the wall blocks themselves are ordinary blocks anywhere else) —, a roster of monsters
posted when the first adventurer arrives, and a rift back out that only
opens once the dungeon's **objective** is met — every one of them dead,
or (the Demon King's Castle) only its boss. Rifts to dungeons open at random in
overworlds whose `dungeon_portals` setting is `enabled`; nothing about a
dungeon exists until someone steps through its rift. Shared code:
`packages/lorahworld-common/src/Dungeons/` (`@lorahworld/common/Dungeons`)
and `GameState/simulation/dungeon/`.

## The registry and layouts

| File | Role |
| --- | --- |
| `Dungeons/DungeonType.ts` | `dungeonTypeIds` (`old_crypt`, `catacombs`, `barrow`, `spider_warren`, `golem_forge`, `demon_castle`), `IDungeonTypeDefinition` (display name, description, `terrain_generator_id`, `layout`, `objective` — see Objectives below —, `wall_height`, `wall_block_type` — one of `DUNGEON_WALL_BLOCK_TYPES`, the block its walls are built of —, `floor_terrain_type` — the ground of its halls —, `portal_weight` — how often a random rift leads there —, `portal_unlock` — optional: `all_others_cleared` opens it to random rifts only near a player who has cleared every other rift dungeon (the Demon King's Castle) —, `hoard_loot` — the loot table of the hoard chest it leaves once cleared: `dungeon_hoard`, the Demon King's `demon_king_hoard`). A layout is `IFixedDungeonLayoutSpec` (`rows` of map characters + `monsters`: map letter → mob, + `bosses`: the letters that mark bosses), `IProceduralDungeonLayoutSpec` (map size, room count / size ranges, corridor width, monsters per room, a weighted `roster`, a `boss` beside the exit, braziers per room) or `ICastleDungeonLayoutSpec` (`castle/CastleLayoutSpec.ts`, see The castle below). |
| `Dungeons/dungeons/old-crypt.ts`, `catacombs.ts`, `barrow.ts`, `spider-warren.ts`, `golem-forge.ts`, `demon-castle.ts`, `registry.ts` | One entry per file, assembled into `DUNGEON_TYPES` (`getDungeonTypeDefinition`, `listDungeonTypeDefinitions`, `findDungeonTypeByTerrainGenerator`). The Old Crypt is a 32×32 hand-drawn map (`crypt_v1`, 23 monsters: slimes, imps, goblins, an evil wizard by the exit). The Catacombs (`catacombs_v1`) are rolled per dungeon world: 48×48, 6-9 rooms joined by 3-wide corridors, slimes / goblins / imps, an evil wizard boss. Both are soot-black `DUNGEON_WALL` on a `STONE` floor. The Barrow (`barrows_v1`): rolled, 44×44, 5-8 burial chambers, skeletons / slimes / wraiths with a wraith boss, mossy `BARROW_WALL` on `DIRT`. The Spider Warren (`spider_warren_v1`): rolled, 50×50, 8-12 small chambers joined by 1-wide tunnels, cave spiders and skeletons, the broodmother as boss, low (3) cobwebbed `WEBBED_WALL` on `GRAVEL`. The Golem Forge (`golem_forge_v1`): a 36×34 hand-drawn map with the tallest walls (6) of glowing `FORGE_WALL` basalt on `STONE` — imps in the bellows gallery, stone golems in the anvil hall, skeletons in the slag pits, and a warden golem (`G`, its boss letter) by the exit; 21 monsters. The Old Crypt's wizard (`w`) is its boss letter. All five are `slay_all`. The Demon King's Castle (`demon_castle_v1`): a rolled castle (below) of `CASTLE_WALL` demonstone 5 high on `STONE` — its curtain wall 4 thick with a walk on top behind a battlemented parapet, the abandoned castles' ramparts —, towers 11 and keep 10, the cavern rim `FORGE_WALL` 12 high; hellhounds / skeletons / imps / goblins in the outer courtyards, evil wizards joining them round the keep, dread knights at every gate and in the court, and the Demon King (`demon_king`) before his throne — its objective `slay_bosses`, so only he has to die. |
| `Dungeons/DungeonLayout.ts` | `IDungeonLayout` — what every kind resolves to: `width` × `depth` tiles, a `walls` bitmap, `entry` tiles (arrival and respawn), the `exit` tile, `monsters` (`spawn_id` = index, `mob_type_id`, `tile`, `boss`), `braziers`, and optional `features` (below). The map sits at `DUNGEON_ORIGIN_X/Z` (0), its floor at `DUNGEON_FLOOR_Y` (0); tile helpers (`dungeonTileFloorCell`, `dungeonTileCentre`, `worldCellToDungeonTile`, `isDungeonWallTile`, `dungeonWorldBounds`). |
| `Dungeons/parse-dungeon-map.ts` | Fixed maps → layouts. `FIXED_DUNGEON_MAP_LEGEND`: `#` wall, `.` floor, `S` entry, `E` exit, `c` brazier, plus the map's monster letters. Strict: a ragged map, an open edge, no entry / exit or no room round the exit tile for the arch and its steps (`exitGateRoomTiles` / `hasRoomForExitGate`: the arch's footprint and approaches, spanning `DUNGEON_EXIT_GATE_AXIS` — 4 tiles along the exit's row plus the 2 rift columns on the rows either side) throws, so a broken map fails the registry test. The procedural stocking keeps the same tiles free of monsters and braziers. |
| `Dungeons/procedural/` | `rooms.ts` (place non-overlapping rooms, carve L-shaped corridors between nearest neighbours), `walk-distances.ts` (BFS over floor tiles), `stocking.ts` (monsters and braziers per room), `procedural-dungeon-layout.ts` (first room = entry, the room farthest on foot = exit + boss; rerolls a salted seed up to 16 times if fewer than two rooms fit). Deterministic per seed. |
| `Dungeons/dungeon-layout-features.ts`, `dungeon-ground-terrains.ts` | **Layout features** — what a richer dungeon (the castle) lays out beyond plain walls and floor (`IDungeonLayoutFeatures`): `wall_columns` (tile index → `IDungeonWallColumn`: a wall tile of another wall block or height — towers, the cavern rim —, optionally with a `crown` block laid on its top (a battlement) and a `passage`, `[from, to)` courses left open through it (the wall walk through a tower)), `ground` (`IDungeonGroundPatch` rectangles of floor at another `level` and `terrain_type`, later over earlier, only ever reshaping floor tiles — the moat sunk 2 levels as `OCEAN`, gravel courtyards) and `blocks` (`IDungeonFeatureBlock`: a block on a tile, `up` cells above the floor, negative to sink it, with a `facing` for an orientable one — the drawbridge's planks at -1, steps in the moat, carpet, banners, the throne, the lintel over the gate, the stairs up to the walk). `dungeonTileGround` / `dungeonWallColumnAt` / `hasDungeonGroundPatches` read them (the patched ground is worked out once per layout). A chunk whose floor is patched is built by `dungeonGroundTerrains`: its cells merged into flat rectangles by level and ground, and a `STONE` cliff face on every edge where a cell stands above its neighbour (the higher side emits it, as the chunk generators' border faces are — the rock beyond the map seals its own border). |
| `Dungeons/resolve-dungeon-layout.ts` | `resolveDungeonLayout(dungeon_type_id, seed)` with a cache. The seed is `hashStringToSeed(world id)`, so the terrain generator and the simulation see the same dungeon. |
| `Dungeons/dungeon-terrain-generator.ts`, `dungeon-terrain-generators.ts` | One terrain generator per dungeon type. Chunks overlapping the map are a flat floor of the dungeon's `floor_terrain_type` at y=0 (or, for a layout with ground patches, `dungeonGroundTerrains`) with `wall_height` blocks of its `wall_block_type` per wall tile (or the tile's own wall column), `CAMPFIRE` braziers and the layout's feature blocks; every other chunk is solid `STONE` rock at the wall height, its cliff face sealing the map's edge. There is no ceiling: the halls are open to the cavern's dark sky (the third-person camera keeps out of the walls by its own collision — see `character-and-camera`). Registered lazily in `Terrain/ChunkTerrainGenerator/registry.ts` (unlisted: not offered when creating a world). |
| `Dungeons/dungeon-gate.ts` | The rift arch: a rift `DUNGEON_GATE_RIFT_WIDTH` (2) wide and `DUNGEON_GATE_RIFT_HEIGHT` (4) tall of `DUNGEON_PORTAL` cells, framed by a pillar of `DUNGEON_GATE` either side and a lintel over the top (4×5 in all), spanning `x` or `z`; `anchor` is the rift's bottom cell at one end, the rift running from it along the axis. The rift stone is solid, so the rift must clear the tallest character of every rig style standing (the gate test checks it against `getPlayerCollisionBody` at the maximum height scale). Every helper derives from those two constants: `dungeonGateLayout` / `Blocks` / `Footprint` / `Approaches` / `ArrivalColumns`, `dungeonGateRiftMiddle` and `dungeonGateArrivalPosition` (two blocks in front of the rift's middle, where returners are set down). |
| `Dungeons/DungeonState.ts`, `dungeon-progress.ts` | Schemas: `WorldDungeon` (the `world_dungeons` row: type, return world, return position, `slain_spawn_ids`, `cleared`), `DungeonState` (that plus in-memory `posted_spawn_ids`, on `state.dungeon`), `DungeonPortalSite` (an open rift: type, anchor, axis, return position, `closes_at_tick`). `summarizeDungeonProgress` (`summarizeDungeonLayoutProgress` for a resolved layout) is the HUD / greeting / worlds-page count: `objective_id`, `monsters_total` / `monsters_slain`, `targets_total` / `targets_slain` (the objective's targets) and `targets_remaining` (the mob type of each target still standing). |
| `Dungeons/objectives/` | **Objectives** — what has to die before the way out opens, as a registry (`DungeonObjective.ts`: `dungeonObjectiveIds`, `IDungeonObjectiveDefinition`; one file per objective; `registry.ts`): `slay_all` (every roster monster — the classic dungeon) and `slay_bosses` (only the roster's `boss` monsters; the rest can be fought or slipped past, and they stay in the world once it is met). Each names its `targets(layout)` and words its goal (`describeGoal`, from the targets still standing: "Slay the Demon King to open the way out.") and its end (`describeCompletion`: "The Demon King has fallen! … is conquered — a rift back to the surface has opened."); `nameDungeonTargets` ("the 2 Stone Golems and the Wraith"). `dungeonObjectiveTargets`, `isDungeonObjectiveMet(objective, layout, slain)`. A dungeon type sets one (`objective`); the registry test holds every dungeon's every roll to having a target. |
| `Dungeons/cleared-dungeons.ts`, `dungeon-unlocks.ts` | **Cleared dungeons and unlocks.** A character's cleared dungeon types (`createClearedDungeonsSchema`: registry order, once each, unknown ids dropped; `withClearedDungeon`) ride `PersistedCharacterState.dungeons_cleared` (the `character_states.dungeons_cleared` column, migration `00026`) into `state.player_dungeons_cleared` on join and out in the leave's snapshot. `dungeonsToClearForRift` (for `all_others_cleared`: every other dungeon with a positive weight and no unlock of its own), `isRiftDungeonUnlocked`, `listRiftDungeonTypesUnlockedFor`, `rollRiftDungeonType`, `describeRiftUnlockProgress`. Nothing was kept before the column: older characters start with none cleared. |
| `Dungeons/dungeon-constants.ts`, `dungeon-world-id.ts` | Rift tuning (every 60 s, 40% chance, at most 2 open, 20 min lifetime, 12-28 blocks from a player) and `createDungeonWorldId` (`dungeon-` + 12 base-36 chars). |
| `Blocks/dungeon-block-types.ts` | The walls (`DUNGEON_WALL_BLOCK_TYPES`: `DUNGEON_WALL` soot-black masonry, `BARROW_WALL` "Barrow Stone", `WEBBED_WALL` "Webbed Rock", `FORGE_WALL` "Forge Basalt" — all solid stone), `DUNGEON_GATE` ("Rift Stone"), `DUNGEON_PORTAL` (non-solid, carries `portal_destination`). The walls are ordinary blocks that drop their items (`Inventory/dungeon-item-types.ts`: `dungeon_wall`, `barrow_stone`, `webbed_rock`, `forge_basalt`, `demonstone`, and the castle's furnishings); only the rift and its rift stone are `unbreakable`. See `voxel-blocks`. |

## The castle (`Dungeons/castle/`)

`generateCastleDungeonLayout(spec, seed, wall)` rolls a castle from the
dungeon world's seed (the `wall` is the definition's own: the curtain
wall's block and height). The architecture alone is `ICastleShapeSpec`
(`CastleLayoutSpec.ts`; the dungeon spec extends it with the monsters and
a cavern `rim_wall`): `planCastle` and `buildCastleWalls` take only that, so
the overworld's abandoned castles (`world-structures`) roll from the same
code — with no moat, no rim (`rim_wall: null`) and their own masonry. Small
pure modules, run in order:

- `castle-plan.ts` — `planCastle`: every rectangle, from the outside in
  (north up, the gate facing south): the cavern's rim → a bank
  (`bank_width`) → the moat (`moat_width`, sunk `moat_depth` levels, at
  least 2 — deeper than a jump) → the curtain wall (`castle_width` odd ×
  `castle_depth`, `curtain_wall_thickness` thick — the Demon King's 4,
  `CASTLE_WALL_THICKNESS` 2 by default) → 2-3 courtyards (`wards`,
  each at least `MIN_CASTLE_WARD_DEPTH` deep; fewer when the castle is too
  shallow) from the gatehouse inward, each walled off from the next by a
  cross wall with a gate of its own (`CASTLE_GATE_WIDTH` 3, alternating
  sides), the innermost wrapping round the keep → the keep against the
  north wall, centred on the gate's column, its throne room inside
  (`throne_room_width` odd × `throne_room_depth`, keeping
  `MIN_CASTLE_KEEP_FLANK` of courtyard either side). The throne stands at
  the head of the hall, the exit three rows before it and the boss two rows
  before that; arrivals land on the shore (`approach_depth`) in front of
  the drawbridge, on the gate's column.
- `castle-geometry.ts` — tile rectangles and the grid (`walls` +
  `wall_columns`); `buildCastleWall` crenellates a rectangle's rim (every
  other tile a merlon one block taller), marking every rim tile `parapet`
  and every merlon `merlon` on its column (the dungeon generator ignores
  the flags; an abandoned castle crowns its parapets with battlement
  blocks). A wall column's `block_type` is any block — a dungeon's are
  always its wall blocks.
- `castle-walls.ts` — the rim (`rim_wall`), the curtain wall, corner
  towers and flank towers jutting a tile into the courtyards
  (`corner_tower_size` / `flank_tower_size`, 4 and 3 by default, the Demon
  King's 5 and 5; `tower_height`), the gatehouse's twin towers, the cross
  walls (a block lower), the keep (`keep_height`, turrets at its corners),
  the doors, and two rows of pillars down the throne room
  (`throneRoomPillars`).
- `castle-ramparts.ts` — `raiseCastleRamparts` (the spec's `ramparts`:
  `wall_walk_headroom` 4, `gate_height` 4, `CASTLE_BATTLEMENT` and
  `CASTLE_STAIRS`) reshapes the grid's columns into the abandoned castles'
  walls in demonstone: the curtain wall's band inside its outer row is the
  walk (`wall_height` tall), the outer row a parapet a course higher
  crowned with a battlement (two blocks over the walk: no jumping off),
  every tower tile on the walk's line pierced by a `passage` from the walk
  up `wall_walk_headroom` courses, and every other parapet (towers, keep,
  cross walls) crowned with a battlement in place of its merlons. Feature
  blocks carry the walk over the gate on a lintel (`gate_height` open
  below, a parapet on its outer edge) and lay a flight of stairs up each
  side of the curtain wall's inner face (on stacks of the wall's stone, the
  top step level with the walk); their tiles and those before and past
  them are `reserved` (no furniture, braziers or monsters there). Where
  the walk runs (`castleEdgeDistance`, `isCastleWallWalkTile`), what a
  column's courses are (`wallCourses`) and where a flight fits
  (`planWallWalkFlights`) live in `castle-wall-walk.ts`, shared with the
  abandoned castles (`world-structures`). Monsters walk under the lintel
  and up the stairs: mobs, projectiles and drops read the blocks as they
  stand (see `combat-and-mobs`).
- `castle-ground.ts` — the ground patches: the banks `DIRT`, the moat
  `OCEAN` at `-moat_depth`, the courtyards `GRAVEL`, the keep `STONE`.
- `castle-furnishings.ts` — feature blocks: `DRAWBRIDGE` planks across the
  moat at `up` -1 (flush with the banks), `CASTLE_DRAWBRIDGE_WIDTH` (the
  gate's width and a tile either side) wide, with a `DRAWBRIDGE_RAILING`
  (solid, a block high, facing out) along both edges — so the
  way across is the gate's width and nobody, monsters chasing at a slant
  included, steps off into the water —, `CASTLE_WALL` steps up out of the
  moat every `CASTLE_MOAT_STEP_SPACING` tiles along its outer bank (a
  block a level below the bank: two jumps out), the `ROYAL_CARPET` runner
  from the keep's door to the throne (broken round the exit's arch), the
  `DEMON_THRONE`, `DEMON_BANNER`s along the carpet, beside the throne and
  either side of the drawbridge, and braziers (the shore, the courtyards'
  corners, the keep's door, the throne room's corners). Nothing is laid on
  the exit arch's tiles (`exitGateRoomTiles`).
- `castle-stocking.ts` — the boss (`boss: true`) first, so it is spawn 0;
  a pair of `gate_guard`s inside the gatehouse, inside every inner gate and
  before the keep's door; the court (`court_size` from `court_roster`) in
  the hall south of the exit; and `ward_monsters` per courtyard
  (`outer_ward_roster`, the innermost `inner_ward_roster`). Monsters may
  stand on the carpet, never on other furniture or a brazier.

`castle/castle-dungeon-layout.test.ts` holds every roll to: the same castle
per seed; the king the only target, before his throne; the moat all round,
water too deep to jump out of, everything that stands at floor level; the
whole castle reached on foot from the shore over the drawbridge without a
jump or a drop; every side of the moat climbable by its steps (and not
without them); nothing laid on the exit's tiles or in a wall.
`castle/castle-ramparts.test.ts` walks the generated dungeon world with the
shared movement physics: the walk one ring all the way round (through
every tower and over the gate) with headroom, behind a parapet two blocks
high; both flights walked up onto it and the walk walked through the
towers; players in through the gate under the lintel, and a dread knight
out through it. `castle/castle-garrison.test.ts` holds the garrison in:
every post reached from the shore round the walls (never over the moat, a
railing or a stair), monsters lured onto the shore back inside within a
minute once after nobody, wandering monsters never stepping out over
ninety seconds, and a dread knight charging slantwise over the drawbridge
kept on it by the railing.

## Keeping monsters home (`Dungeons/dungeon-navigation.ts`)

A dungeon's monsters are posted with a `home_position` (their roster tile)
and wander within `STRUCTURE_GUARD_LEASH_RADIUS` of it while after nobody
(`GameState/simulation/mob-homing.ts`, called from `mob-wander.ts`). A
layout may name a `monster_area` (`IDungeonTileArea`; the castle's is its
curtain wall's footprint): a monster outside it — lured out by a player who
then got away or died — turns for home as soon as it is after nobody, and a
wandering one turns back rather than step out of it. Their way home is the
layout's navigation field, not a straight line: `isDungeonTileWalkable`
(not a wall, not sunk — the moat —, nothing solid standing on the floor —
a stair, a railing —; the drawbridge's planks count, a lintel overhead is
no obstacle), `dungeonHomeField(layout, home)` (`walkDistancesFrom` over the
walkable tiles, cached per layout and home) and `nextStepHome` (the
neighbour nearest home, diagonals only where neither corner tile is
blocked), so a monster on the shore goes over the drawbridge and in
through the gate. Where no way leads home (on the wall walk, in the moat)
it heads straight for it. Chasing a player is never held back.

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
  `dungeonProgress`. Once the dungeon's objective is met
  (`isDungeonObjectiveMet`: the whole roster slain for `slay_all`, its
  bosses for `slay_bosses` — the rest of the roster stays in the world and
  goes on being counted) the dungeon is `cleared`, the objective's
  `describeCompletion` goes to the world as a `worldMessage`, and the exit arch
  (`dungeonExitGatePlan`: on the exit tile, spanning x) rises once its chunk
  is streamed, its rift leading to `return_world_id`, and the dungeon's
  **hoard chest** appears beside it (`dungeon-hoard-chest.ts`: on
  `Dungeons/dungeon-hoard.ts`' `dungeonHoardTile` — the walkable tile
  nearest the exit, at least `DUNGEON_HOARD_MIN_STEPS` from it, clear of
  the arch's room, arrivals, braziers, monster posts and feature blocks —
  facing the rift, filled from the type's `hoard_loot` table seeded by the
  world id, an ephemeral edit by nobody, placed once; always holding a
  grimoire — see the `magic` skill). A cleared dungeon booted again puts
  the arch straight back. As it falls, everyone in the world taking part
  (not a spectator or map editor) is **credited with clearing it**
  (`dungeon-clears.ts`: `creditDungeonClear`) and, the first time, told
  how far that takes them towards a locked dungeon
  (`describeRiftUnlockProgress`: "Strongholds conquered: 3 of 5…").
- **`dungeon-portal-sites.ts`** (worlds with `dungeon_portals: "enabled"`,
  never a dungeon). Every interval, with room under the cap and a lucky
  roll, picks a player and a spot near them (`findDungeonPortalSpot` →
  `{ plan, near_uid }`), then the dungeon by `portal_weight` among those
  open to that player (`openDungeonPortalSite(…, { near_uid })` →
  `rollRiftDungeonType`; `{ dungeon_type_id }` names one instead). The spot
  (`find-dungeon-portal-spot.ts`) is level, dry, integer-height ground under
  the arch — on smooth ground, dry, level columns resting things within a
  block of each other, the arch set in the lowest (`terrainRestingCellY`) —, its approaches and the arrival columns, clear of blocks — the
  approaches and arrival as high as the rift — and of water, of players
  (measured to the rift's middle), of the other rifts — and never in or
  beside a village (the caller's `TRiftGroundNear`,
  `simulation/villages/village-rift-exclusion.ts`; see
  `villages-and-quests`). It places the arch with its rift naming a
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
  the player, refused `in_dungeon`, `in_village` or `no_room`). A dungeon
  cleared also tells the opts' `onDungeonCleared` who took part — their
  quests count it (`villages-and-quests`).

## Server

| File | Role |
| --- | --- |
| `db/migrations/00020-world-dungeon-portals.ts` | `worlds.dungeon_portals` (default `disabled`; existing worlds not on a `test_*` generator are switched on). |
| `db/migrations/00021-world-dungeons.ts`, `db/tables/world-dungeons.ts` | `world_dungeons` (`world_id` PK → `worlds` ON DELETE CASCADE, type, return world / position, `slain_spawn_ids` jsonb, `cleared_at`). Queries in `db/queries/world-dungeons/`: `createDungeonWorld` (both rows in one transaction; a taken name falls back to the id, a taken id returns null), `getWorldDungeon`, `listWorldDungeons`, `saveWorldDungeonProgress` (`cleared_at` stamped once). |
| the world runtimes (the server app's `world/world-runtime.ts`, `local/in-process-world-runtime.ts`), `world/world-worker.ts` | A world loads its `dungeon` row with its terrain; the worker posts `persistDungeonProgress` (through the persistence queue) and `dungeonPortals { opened, closed }` (every open rift counts as closed when the worker stops). |
| `dungeons/DungeonController.ts`, `describe-dungeon-world.ts` | `ensureDungeonWorld` on the first step through a rift (a cavern world named "<display name> <id suffix>", monsters never despawn, no rifts of its own, the origin's inventory-on-death rule, PvP setting and friction); deletes a cleared dungeon once it empties (closing the overworld rift to it), a dungeon whose rift closed once it is empty, and every dungeon at boot (`purgeDungeonsAtBoot`). |
| `world/WorldSwapController.ts` | A contact with `dungeon_entrance` and no world yet → `ensureDungeonWorld`, then the usual pending swap; `arrival_position` rides the pending swap into `WorldJoinRequest.arrival_position`. |
| `game-loop/post-tick-broadcast/broadcast-dungeon.ts` | `dungeonStatus` to the world on progress and privately on arrival, the arrival greeting, and `worldMessage` entries as `serverMessage`s. |
| `admin/WorldDungeonPortalsController.ts`, `socket-handlers/admin/setDungeonPortals.ts`, `openDungeonPortal.ts` | `/dungeonportals <enabled\|disabled> [world]` (persisted for every non-dungeon world + pushed live; disabling closes open rifts) and `/rift [old_crypt\|catacombs] [player]` (through `AdminPlayerCommandController`; a named dungeon always opens — the Demon King's Castle included —, an unnamed one is rolled among those open to the player, like a random rift). |

`DEFAULT_DUNGEON_PORTALS` (`utils/config.ts`) sets the setting for newly
created worlds; the PR screenshot bot runs with it `disabled`.

## Client

Block colours and textures (`block-colors.ts`, `textures/dungeon-face-textures.ts` —
every dungeon wall's, the castle's drawbridge planks' and carpet's, and the
rift stone's pixel-art recipe —,
`block-appearance.ts`: the crimson rift, glowing rune stone, the forge
basalt's glowing seams and the demonstone's glowing mortar;
`castle-block-appearance.ts`: the `carpet`, `banner` and `throne` shapes —
the banner and the throne always face south, drawn at their display
scale, see `block-instance-placement.ts`);
`block-mining-controller.ts` never starts on an unbreakable block, nor in a world with building disabled. The HUD's
`DungeonStatusPanel` (`game/hud/dungeon/`, top centre; `dungeon-status.ts`
words it: a `slay_all` dungeon counts its slain, a `slay_bosses` one names
who must die — "Slay the Demon King" — and fills its bar as the bosses
fall) reads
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
dungeon with its layout stats (`dungeon-layout-wiki-stats.ts`, per kind —
a castle's walls, moat, courtyards and throne room), objective, map,
monsters (`dungeon-monster-entries.ts`: bosses first; a castle's by where
they stand), walls and rift odds; the map marks a castle's moat `~`,
drawbridge `=` and throne `T`, and each kind
of monster with a letter of its own (`assignDungeonMonsterLetters`: the
first free initial, then letters of its last word — never `c`, the
brazier's), and `listDungeonsHolding` tells the mob page which dungeons
hold a mob (a dungeon-only mob "Lurks in" them).

## Tests

Common: `Dungeons/Dungeons.test.ts` (maps parse, procedural layouts are
connected and deterministic, objectives), `Dungeons/castle/castle-dungeon-layout.test.ts`,
`Dungeons/dungeon-terrain-generator.test.ts` (the castle's moat and walls
too), `GameState/DungeonMonsters.test.ts` (the dungeon monsters),
`GameState/CastleMonsters.test.ts` (the hellhound, the dread knight and
the Demon King's meteors and cleaver),
`Dungeons/DungeonUnlocks.test.ts` (who a rift opens to, cleared lists),
`GameState/DungeonClears.test.ts` (crediting a clear, carrying it between
worlds, the castle's rift only near a player who has cleared the rest, `/rift`),
`GameState/Dungeons.test.ts` (roster, progress, clearing, exit rift, the
boss objective, walls that stand because the dungeon disallows building), `GameState/DungeonPortals.test.ts` (rifts opening,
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
   east of it) on the rows either side — monster letters mapped to mobs,
   `bosses` naming the boss letters), a procedural spec
   (`corridor_width` 1 carves single-block tunnels; an even width carves
   one wider) or a castle spec; pick its `objective` (`slay_all`, or
   `slay_bosses` — it must have a boss; a new kind of win condition is an
   entry in `objectives/`); give it a new `terrain_generator_id` (a base64url string, so
   its length must not be 1 more than a multiple of 4 — `barrow_v1` fails,
   `barrows_v1` passes), a `wall_height` (at least 3), a `wall_block_type`
   (a new look is a block in `DUNGEON_WALL_BLOCK_TYPES` with a colour, a
   recipe in `dungeon-face-textures.ts` and an empty drop table), a
   `floor_terrain_type`, a positive `portal_weight` (relative odds a
   random rift leads there; a `portal_unlock` to hold it back until a
   player has cleared the others — note a new open dungeon raises the bar
   for the Demon King's Castle, which asks for every one) and a `hoard_loot` table (the registry test
   rolls that every layout has a tile for the hoard).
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
