---
name: world-structures
description: Lorahworld's generated structures — the structure registry (goblin camps around a campfire, wizard totems on a plinth, and the multi-chunk abandoned castles rolled from the Demon King's castle plan, with their loot chests and loot tables, dressed with the castle blocks — weathered masonry, carved bands, arrow slits, a raised portcullis, banners, suits of armour, weapon racks, ivy and cobwebs), fixed and rolled (castle) layouts, the CAMPFIRE / WIZARD_TOTEM blocks, where the biome generators place them (spacing, spawn exclusion, castles judging the ground under their whole footprint and raising a plinth over it; biome_v2 levelling the smooth ground under a camp's or totem's clearing) and the clearing they keep around them, the server's structure sites and the garrisons (goblins, evil wizards) it posts when a player comes near, guard home positions and the leash, and the wiki's structures page. Villages and the spawn town are structures too, of their own layout kind — see `villages-and-quests`. Use when the user mentions structures, a goblin camp, a wizard totem or tower, campfires, garrisons or guards, ruins or abandoned castles spawning in the world, what a castle is dressed with (its character, ivy, banners, armour, arrow slits, the portcullis), loot chests or loot tables, structures spanning chunks (dungeons and their rifts are the `dungeons` skill), mobs spawning at a place, or adding a new kind of structure.
---

# World structures

Structures are landmarks the world generator builds into the landscape
(a goblin camp, a wizard's totem, an abandoned castle) that the server mans
with a garrison of mobs when a player comes near — or, abandoned, leaves
empty with its loot chests full. They are data end to end: a registry
entry gives the layout, the garrison and the numbers; the biome generator
rolls where they stand; the simulation reads the same plans to know when
to post the guards. Shared code:
`packages/lorahworld-common/src/Structures/` (`@lorahworld/common/Structures`).

A layout is one of three kinds (`IStructureDefinition` is a union on
`layout`) — the third, **`village`** (the rolled `village`s and the spawn
`town`, laid out from a seed on ground that follows the land), is the
`villages-and-quests` skill's; **`fixed`** — the same blocks wherever it stands, inside one
chunk (`blocks` as offsets from the anchor, `clear_radius`); **`castle`** —
rolled afresh for every site from the site's seed, spanning several chunks
(`castle: IAbandonedCastleSpec`; the plan carries an `IStructureSite`:
seed, rotation, footprint, floor level and the ground under it, so its
blocks are a pure function of the plan).

| File | Role |
| --- | --- |
| `Structures/StructureType.ts` | `structureTypeIds` (`goblin_camp`, `wizard_totem`, `abandoned_castle`, `village`, `town` — append only), `IStructureDefinition` = `IFixedStructureDefinition` (`layout: "fixed"`, `blocks` as `{ offset: [dx, dy, dz], block_type }` relative to the anchor cell resting on the surface, `clear_radius`) \| `ICastleStructureDefinition` (`layout: "castle"`, `castle` spec) \| `IVillageStructureDefinition` (`layout: "village"`, `village` spec), all with display name / description, `spawn_exclusion_chunk_radius`, `garrison: { mob_type_id, count }[]` (empty for an abandoned structure), `trigger_radius`, `garrison_spawn_radius`, `respawn_seconds`; `IStructurePlan` (`structure_id` + `anchor` cell, + `site` for a castle, `village` for a village) and `structureSiteKey(plan)` (`"<id>@x,y,z"`). |
| `Structures/structures/goblin-camp.ts`, `wizard-totem.ts`, `abandoned-castle.ts`, `registry.ts` | One entry per file, assembled into `STRUCTURE_TYPES` (`getStructureDefinition`, `listStructureDefinitions`). The camp: a `CAMPFIRE` ringed by `WOOD_LOG` seats and `STONES`, with a log-and-`LEAVES` lean-to; three goblins. The totem: a 3×3 `STONE` plinth, `WIZARD_TOTEM_HEIGHT` (4) rune blocks stacked in the middle, four corner pillars each topped by a campfire brazier; two evil wizards. The abandoned castle: no garrison, see "Abandoned castles" below. |
| `Structures/structure-blocks.ts` | `structureBlocks(plan)` — the layout translated to world cells (a castle's built by `castle/castle-blocks.ts`) —, `structureBlocksInChunk` (a chunk's share), `structureFootprint` (the cells a plan owns) and `isCellInStructureClearing` / `isCellInAnyStructureClearing`: the `clear_radius` square around the anchor, a castle's whole footprint, or the ground a village built on (less than its footprint, the whole square it could sprawl over). `isCellKeptBareByStructure` (no undergrowth either: a village only on the cells it uses) and `isMultiChunkStructure`. |
| `Structures/structure-constants.ts` | `STRUCTURE_GARRISON_CHECK_INTERVAL_SECONDS` (1.5), `STRUCTURE_GUARD_LEASH_RADIUS` (8), `HOSTILE_STRUCTURE_SPAWN_EXCLUSION_CHUNKS` (50) — the `spawn_exclusion_chunk_radius` every garrisoned structure uses, so the starting lands are free of camps and totems — and `ABANDONED_CASTLE_SPAWN_EXCLUSION_CHUNKS` (16: no castle within sight of spawn, but within a journey). |
| `Structures/loot/` | Loot tables (`LootTable.ts`: `lootTableIds` — `castle_treasure`, `castle_storeroom`, and the dungeons' hoards `dungeon_hoard` and `demon_king_hoard` —, `ILootTableDefinition`: display name, description, `entries` in the drop-table shape `IItemDropEntry`, and `picks` (`ILootPick`: one item picked at random from a list on its chance — castle treasure's wand and grimoire, `magic-loot.ts`, and its "princess's finery" (a crown, a tiara or a gown); a storeroom's potion, "pretty frock" and "ribbon or bow"); one file per table; `registry.ts`: `LOOT_TABLES`, `getLootTableDefinition`) and `roll-loot.ts`: `rollLootContents(table, capacity, random)` fills a chest's slots from a seeded stream (never empty, stacks split at their size, scattered through the slots, ids from `Inventory/seeded-inventory-item.ts` so a regenerated chunk's chests are identical). |
| `Structures/StructureSiteState.ts` | `structure_sites` record schema for the game state: per roused site its `structure_id`, `anchor`, `mob_ids` (the current garrison, dead or alive), `slain`, and `respawn_at_tick` once fully cleared. In memory only — a restarted world garrisons every structure afresh. |
| `Blocks/BlockType.ts` | The structure blocks: `CAMPFIRE` (shape `campfire`, non-solid, wood, hardness 1 — you can walk through the flames) and `WIZARD_TOTEM` (solid stone cube, hardness 3). Both have items (`campfire`, `wizard_totem`) and drop themselves, so players can build camps of their own. See `voxel-blocks` for the client's geometry and glow. |
| `Terrain/ChunkTerrainGenerator/biomes/structure-chances.ts` | `BIOME_STRUCTURE_CHANCES` (per biome, the chance a chunk *rolls* each structure — camps in the greener lowlands, totems in bleaker places, castles on most land (0.15-0.45%), villages on the kinder land (0.8-3.2%: few of those rolled find ground); water and shores none; 1-7% in all, and far fewer are built than rolled; the town is never rolled), `STRUCTURE_ORDER` (`structureTypeIds`' own order: part of the seed, append only), `MAX_BIOME_STRUCTURE_CHANCE` (the one-hash early-out), `structureForRoll` and `listBiomesBuildingStructure`. |
| `Terrain/ChunkTerrainGenerator/biomes/structure-spacing.ts` | The rule that keeps structures apart, as a pure function of a chunk plus a candidacy predicate: `chunkStructurePriority` (a hash rank per chunk) and `outranksNearbyStructureCandidates`, true when no candidate within `STRUCTURE_MIN_CHUNK_DISTANCE` (8, `biomes/constants.ts`) chunks ranks higher (ties to the lower chunk coordinate, so of any two exactly one wins). Ranking by hash rather than by what has been generated keeps the answer independent of generation order. |
| `Terrain/ChunkTerrainGenerator/biomes/structures.ts` | `chunkStructureCandidate(seed, cx, cy, chunk_size)` — what a chunk would build alone: the roll, its biome, `chunkDistanceFromSpawn` against the structure's `spawn_exclusion_chunk_radius`, not the spawn plaza, and ground that will hold it — judged by the `IBiomeStructureGround` passed in (`chunk-ground.ts`; see `terrain`): on `biome_v1`'s terraces flat land, on `biome_v2`'s smooth ground dry land falling at most `FIXED_STRUCTURE_MAX_RISE` across the chunk, whose clearing is then levelled flat to the whole block at its anchor (`biomes/smooth/levelled-clearings.ts`) — for a fixed structure, or a castle or village site the ground will take (`castle-sites.ts`, `village-sites.ts`) — and `planChunkStructures(seed, cx, cy, chunk_size)`, which builds that candidate only if it also outranks every candidate nearby: a fixed structure anchored `clear_radius` cells in from every chunk edge so the whole structure lies in its chunk, a castle or a village with its footprint starting in it; chunk (0, 0) plans the spawn town and nothing else. `planStructuresOverlappingChunk` gathers every plan reaching into a chunk — its own, the spawn town, and the castles and villages of the `structureSpanChunks` chunks behind it (west / north) — so per-chunk generation stays independent of order, like trees. Hashes are salted by `STRUCTURE_SEED_OFFSET` / `STRUCTURE_PRIORITY_SEED_OFFSET`. |
| `Terrain/ChunkTerrainGenerator/biomes/castle-sites.ts` | The biome side of a castle site: `biomeCastleSiteGround` (per chunk, from the structure ground: buildable — land, off the plaza, outside the spawn exclusion, and on smooth ground dry — and the cell y at its ground's lowest and highest point) and `planBiomeCastleSite`. |
| `Terrain/ChunkTerrainGenerator/biomes/chunk-blocks.ts` | `generateBiomeChunkBlocks` (both biome generators' `generateChunkBlocks`) emits the blocks of every structure overlapping the chunk first (`structureBlocksInChunk`), then skips any tree rooted in a structure's clearing (or, for a castle or a village, reaching into it at all — no canopy hangs over its walls or roofs), any boulder inside it and any decoration on ground kept bare. `planChunkStructures` on the generator (optional on `IChunkTerrainGenerator`) exposes the plans by their origin chunk to the server. |
| `GameState/simulation/spawn-structure-garrisons.ts` | (Structures with no garrison — the castles — are skipped.) `spawnStructureGarrisonsIfDue` (builder `maybeSpawnStructureGarrisons`, run right after `maybeSpawnMobs` in the server's `simulate.ts`): on its interval, resolves the world's generator from `state.terrain_generator` (set from the `worlds` row by `world.worker.ts`; the config default when unset), gathers `listStructuresNear` every living player within the widest trigger radius, and for each triggered plan mans its site: the full garrison on the first visit, whichever guards vanished without dying (despawned while nobody was near) on later ones, nothing while the garrison stands. Guards get `home_position` (the anchor) and `structure_site_key`; `damageMob` bumps the site's `slain` when one dies. Once `slain` reaches the garrison size the site waits `respawn_seconds` and then starts over. Garrisons ignore `MAX_HOSTILE_MOBS_PER_WORLD` but count towards it; guards are monsters, so peaceful and no-mobs worlds post nobody. Guards (a `home_position`) are exempt from the dawn despawn that clears the night's other monsters (see `combat-and-mobs`). |
| `GameState/simulation/mob-homing.ts` | A wandering mob with a `home_position` farther than `STRUCTURE_GUARD_LEASH_RADIUS` from it turns for home (`mustHeadHome`, `homeHeading` — straight at it in the open; round the walls in a dungeon); chasing is never leashed. |

Tests: `Structures/structures.test.ts` (fixed layouts inside their clearing,
garrisons name real mobs, triggers inside the streamed chunks),
`Structures/castle/abandoned-castle.test.ts` (sites refuse rough or
unbuildable ground; blocks deterministic, schema-valid, inside the
footprint, never buried, nothing floating — what hangs on a wall has the
wall behind it, the portcullis the lintel over it; exactly the hidden
masonry left out; the treasure chest at the head of the hall and the
storeroom chests, full; the gate stairs down to the ground; the wall walk
one ring with nothing solid overhead all round, through the towers and
over the gate; both flights coming out on it; the courtyard grass with its
path to the keep),
`Structures/castle/castle-character.test.ts` (the portcullis across the
gate a row in, the gate's and the keep door's openings clear under their
chiseled lintels, the towers' and keep's bands, arrow slits only in towers
and the keep and always on open air, banners on plain masonry at the head
of the hall and by the keep's door, the armour facing the aisle, racks in
pairs, every hung block with a wall at its back, ivy unbroken from its
foot and never in the hall, cobwebs only in the hall's corners and the
passages, moss creeping up from the walls' foot),
`Structures/castle/castle-stairs-walk.test.ts` (a player body walking —
never jumping — up the gate stairs into the courtyard and up each flight
onto the walk; stairs collide as their tread and step, see
`movement-physics`), `biomes/castles.test.ts` (castles in
the real generator: kept from spawn, on land, plinth within its reach, no
footprint overlapping another structure, every covered chunk laying
exactly its share and nothing else growing inside),
`biomes/structures.test.ts` (determinism, in-chunk, the spacing and spawn
exclusion held across 100 chunks of world, every structure within
100 chunks of spawn, clearings honoured), `biomes/structure-spacing.test.ts`
(the spacing rule alone, against an injected candidacy predicate),
`GameState/StructureGarrisons.test.ts`
(trigger radius, peaceful and no-mobs, replacing despawned guards, clear → respawn),
`GameState/RangedMobs.test.ts` (the wizard's fireballs and the leash), and
the client's `structure wiki stats` in `wiki-stats.test.ts`.

## Abandoned castles (`Structures/castle/`)

The Demon King's castle plan (`@/Dungeons/castle`: `planCastle` and
`buildCastleWalls`, from the shared `ICastleShapeSpec` — no moat, no rim,
and its own `curtain_wall_thickness` (4), `corner_tower_size` and
`flank_tower_size` (5)) built in quarriable stone on open ground: a thick
curtain wall whose walk runs all the way round, enclosing one grassy
courtyard (`wards: [1, 1]`) and the keep. Small pure modules:

- `AbandonedCastleSpec.ts` — the shape, `wall_height` (5: the walk's
  height), `gate_height` (4: the gate's opening, the walk crossing over
  it), `wall_walk_headroom` (4: the walk's passage through each tower —
  towers stand at least a course above it), how many levels of ground the
  plinth makes up (`max_foundation_levels`, 2), the treasure and storeroom
  loot tables and how many storeroom chests (2-3).
- `castle-layout.ts` — `rollAbandonedCastleLayout(spec, seed)` (cached): the
  plan and the wall grid; the grid lends the builder each wall tile's
  height and its `parapet` / `merlon` flags (`buildCastleWall` marks them),
  never its block. `abandonedCastleMaxExtent` / `FootprintRange`.
- `castle-zones.ts` — which part a layout tile is in: the curtain band
  (`castleEdgeDistance` under the wall's thickness — its outer row the
  battlements, the rest the walk, `isCastleWallWalkTile`), the keep or the
  courtyard.
- `castle-site.ts` — `planCastleSite(definition, world_seed, cx, cy,
  chunk_size, ground)`: the site's seed (`castleSiteSeed`), rotation (0-3
  quarter turns), footprint starting anywhere in the chunk; null unless
  every chunk it covers is buildable and the ground falls at most
  `max_foundation_levels` below its highest point, where the floor
  (`floor_y`, the paving's cell) is laid. `castleSiteSpanChunks` (≤ 6 at
  chunk size 10 — under the structure spacing, so footprints never meet),
  `castleSiteGroundCellY`, `isCellInCastleSite`, `sampleCastleSite` (on
  level ground, for the wiki).
- `castle-transform.ts` — layout tile → world cell, and facings, turned with
  the site.
- `castle-masonry.ts` — mostly `STONE_BRICKS`, patched with `COBBLESTONE`,
  the lower courses furred with `MOSSY_STONE_BRICKS`, and
  `CRACKED_STONE_BRICKS` where the wall took a battering (patches of value
  noise along the wall and up it, `CASTLE_CRACK_PATCH_TILES`) — the castle
  blocks, see `voxel-blocks`; `CASTLE_MASONRY_CUBES` / `isCastleMasonry`
  (every cube the walls, plinth and paving are laid in, the arrow slit and
  the chiseled stone among them); `castleRuinDecay` (0-3 courses, in
  patches of value noise) and the floor rolls.
- `castle-furniture.ts` (first, so the floor under it is whole) — the
  treasure `CHEST` where the Demon King's throne stands, storeroom chests in
  the hall's and the courtyard's corners (stepping inward past a tower's
  jut) facing in, and a flight of `STONE_STAIRS` up each side of the
  curtain wall's inner face, the top step coming out on the walk (with two
  open tiles before its foot, and never a one-tile pocket at either end:
  the player body snags in a pocket one tile wide when pressing diagonally
  into it). Then the arms (`castle-arms.ts`): a `SUIT_OF_ARMOR` before
  each of the hall's pillars facing its aisle (`CASTLE_ARMOR_STANDING_CHANCE`
  — a few have toppled) and up to `CASTLE_WEAPON_RACK_PAIRS` pairs of
  `WEAPON_RACK`s against the curtain wall's inner faces, facing in.
  `castle-floor.ts` — the cobblestone plinth from the ground up under the
  walled area; the courtyard turfed with `GRASS_BLOCK` (tall grass and
  wildflowers on some), a cobbled (and gravelled) path from the gate to the
  keep's door, the gate passage cobbled and the keep paved in stone bricks;
  the stairs down from the gate to the ground. `castle-walls.ts` — the
  curtain wall whole (no courses lost, so the walk is unbroken) with an
  unbroken parapet along its outer edge — a course of masonry crowned with
  battlements, two blocks over the walk, so nobody jumps or slips off the
  outside (the inner edge is open to the courtyard); towers tunnelled where
  the walk runs through them, crumbling only above the passage's roof and
  their battlements gapped; the keep and
  its pillars crumbling 0-3 courses with `STONES` rubble below; a band of
  `CHISELED_STONE_BRICKS` round every tower at the course roofing the
  walk's passage (`castleTowerBandCourse`) and round the keep and its
  pillars at the course over its door (`castleKeepBandCourse`);
  `castleWallKind` (curtain / tower / keep). `castle-gateways.ts` — the
  lintel over the gate carrying the walk across (its lowest course
  chiseled), the `IRON_PORTCULLIS` hung raised in the gate's top course a
  row in from its face (`CASTLE_PORTCULLIS_EDGE_DISTANCE`; `gate_height` −
  1 courses of headroom under its spikes), and a lintel over the keep's
  door up to the lower of the walls beside it (`castleKeepDoorRect`).
  `castle-arrow-slits.ts` — once the walls stand, an `ARROW_SLIT` in the
  middle of every open face of a tower, and along the keep's outer faces
  every `CASTLE_ARROW_SLIT_SPACING`, at `CASTLE_ARROW_SLIT_COURSES` (low,
  and up where the walk's passage runs, so they look out of it); a face is
  a run of plain masonry at one course with air before it, its corners
  never pierced (`arrowSlitPositions`). `castle-dressing.ts` — last:
  `HERALDIC_BANNER`s at `CASTLE_BANNER_HEIGHT`, either side of the treasure
  chest, down the hall's sides by the pillars and either side of the keep's
  door, only on plain masonry (never a slit); `COBWEB`s in the hall's
  corners and up in the corners of the walk's passages through the towers;
  and the ivy (`castle-ivy.ts`: `IVY` climbing the walls in patches of value
  noise — outside from the ground over the plinth, inside from the
  courtyard's turf — up to `CASTLE_IVY_MAX_HEIGHT`, facing away from the
  masonry it clings to, stopping at an arrow slit or anything in the way,
  never in the hall). Rolls there are hashes of the tile, so nothing
  depends on the order things were laid in.
- `castle-blocks.ts` — assembles them in layout space (integer cell keys:
  furniture, floor, gate stairs, walls, gateways, arrow slits, dressing),
  leaves out every opaque cube hidden on all six sides by others or the
  ground (the cores of the thick walls and towers, the plinth under the
  floor — about half the blocks; `keep_hidden` builds the whole for tests),
  turns the rest onto the site, caches the built castle grouped per chunk
  and hands out copies. A castle costs ~6-16 ms to build (the dressing
  about 1 ms of it), once per world process.

Mobs, projectiles and drops read the blocks as they stand, so they go
through the gate under its lintel and portcullis and along the walk's
passages (see
`combat-and-mobs`). The walk's zones (`castleEdgeDistance`,
`isCastleWallWalkTile`), `wallCourses` and where the flights of stairs fit
(`planWallWalkFlights`) are shared with the Demon King's castle's
ramparts, in `Dungeons/castle/castle-wall-walk.ts` (see `dungeons`).

A castle spans several chunks and the world may already have generated
some of them, so a castle added to (or moved in) an existing world can
stand cut off at the edge of what had been explored — regenerate the
world for whole ones.

## Client

`BlockLights.tsx` (`game/world/blocks/`, mounted by `WorldRenderer`)
asks for a flickering point light over the `MAX_BLOCK_LIGHTS` (8)
glowing blocks — campfires and lanterns — nearest the camera whenever the
block map changes (`block-lights.ts` is the pure selection, each glowing
block's light profile and the flicker; see `voxel-blocks`); the scene's
point light pool (`game/world/lights/`) lends its few lights to the
nearest of those and of the other glowing things — the evil wizards'
staffs, their fireballs and the blasts. Approaching a garrison used to
stall the client for seconds on shader compiles (the totem's braziers,
the wizards' first appearance, every new light count); the light pool and
the load-time shader warm-up keep it compile-free — see
`client-performance`, "Shader compiles", before adding anything that
glows or a structure with new materials. The campfire
shape and the totem's glowing rune faces are in `block-appearance.ts` /
`block-face-textures.ts` (see `voxel-blocks`); the evil wizard model is
in `combat-and-mobs`. `/docs/structures` (`structure-wiki-stats.ts`) lists
every structure with its garrison (linked to `/docs/mobs`), trigger
radius, respawn time, footprint, block counts (linked to `/docs/items`),
the biomes that roll it, the spacing and the distance it keeps from spawn —
an abandoned one its loot chests instead of a garrison, a castle the range
of its rolled footprint and a typical one's block counts
(`sampleCastleSite`), and each loot table's items and odds
(`loot-wiki-stats.ts`);
a garrison-only mob's entry says "Spawns at" the structure instead of a
spawn share.

The map editor's prefabs (`Prefabs/`, see `map-editor`) reuse these
layouts: `structure-prefabs.ts` wraps the camp's and the totem's fixed
blocks, `abandoned-castle.ts` rolls a castle from a seed through
`rollAbandonedCastleLayout` and `abandonedCastleBlocks(…, { uncached: true })`
with a per-column ground. A placed copy is blocks only — the garrisons
here come from the generator's structure sites, so none is ever posted at
one.

## How thick structures stand

Three rules decide it, and only the first is per biome:

1. **The roll** — `BIOME_STRUCTURE_CHANCES`, one to seven percent per chunk
   (a castle must also find ground its plinth can level, a village dry,
   gentle ground under the whole square it may sprawl over).
2. **The spacing** — a rolled structure is only built if it outranks every
   other chunk that rolled one within `STRUCTURE_MIN_CHUNK_DISTANCE`
   chunks. This is what stops a huddle of totems in one valley, and it
   thins the rolls out several-fold. It also bounds how wide a structure may
   be: footprints start in their chunk and must end short of the next one's
   (`castleSiteSpanChunks`, `villageSiteSpan`).
3. **The starting lands** — nothing with a garrison is built within
   `HOSTILE_STRUCTURE_SPAWN_EXCLUSION_CHUNKS` chunks of spawn, so a new
   player meets wandering mobs but never a manned camp until they go
   looking; no castle within `ABANDONED_CASTLE_SPAWN_EXCLUSION_CHUNKS`
   (every chunk of its footprint).

Changing any of the three (or the seed offsets) moves structures in every
*ungenerated* chunk only: a world that already has camps near its spawn
keeps them until it is regenerated from Manage Worlds.

## Adding a structure

1. Add the id to `structureTypeIds` and a definition module under
   `Structures/structures/` (`layout: "fixed"` with layout offsets and a
   `clear_radius` covering every block and under half the chunk size — or
   another `castle` spec —, garrison (empty for an abandoned place), trigger radius below the
   streamed chunk distance, spawn radius, respawn time, and
   `spawn_exclusion_chunk_radius`: `HOSTILE_STRUCTURE_SPAWN_EXCLUSION_CHUNKS`
   if anything there would attack a player, `0` for a harmless one);
   register it in `registry.ts` and the barrel. New block types go through
   the `voxel-blocks` recipe first.
2. Give it chances in `BIOME_STRUCTURE_CHANCES` and append it to
   `STRUCTURE_ORDER`. Remember the spacing rule thins candidates out
   several-fold, so these are roll odds, not the density you will see;
   `biomes/structures.test.ts` requires it to appear within 100 chunks of
   spawn.
3. A new guard mob is a `combat-and-mobs` recipe (`spawn_weight: 0` for a
   garrison-only mob; the wiki then documents where it spawns).
4. Rebuild common; the wiki page and the server need nothing more. (Dungeons — whole worlds of halls and monsters behind a rift — are a different feature: see `dungeons`.)
