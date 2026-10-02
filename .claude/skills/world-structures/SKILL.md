---
name: world-structures
description: Lorahworld's generated structures — the structure registry (goblin camps around a campfire, wizard totems on a plinth), their block layouts and the CAMPFIRE / WIZARD_TOTEM blocks, where the biome_v1 generator places them and the clearing it keeps around them, the server's structure sites and the garrisons (goblins, evil wizards) it posts when a player comes near, guard home positions and the leash, and the wiki's structures page. Use when the user mentions structures, a goblin camp, a wizard totem or tower, campfires, garrisons or guards, ruins spawning in the world (dungeons and their rifts are the `dungeons` skill), mobs spawning at a place, or adding a new kind of structure.
---

# World structures

Structures are landmarks the world generator builds into the landscape
(a goblin camp, a wizard's totem) that the server mans with a garrison of
mobs when a player comes near. They are data end to end: a registry entry
gives the layout, the garrison and the numbers; the biome generator rolls
where they stand; the simulation reads the same plans to know when to post
the guards. Shared code: `packages/lorahworld-common/src/Structures/`
(`@lorahworld/common/Structures`).

| File | Role |
| --- | --- |
| `Structures/StructureType.ts` | `structureTypeIds` (`goblin_camp`, `wizard_totem`), `IStructureDefinition` (display name / description, `blocks` as `{ offset: [dx, dy, dz], block_type }` relative to the anchor cell resting on the surface, `clear_radius`, `spawn_exclusion_chunk_radius`, `garrison: { mob_type_id, count }[]`, `trigger_radius`, `garrison_spawn_radius`, `respawn_seconds`), `IStructurePlan` (`structure_id` + `anchor` cell) and `structureSiteKey(plan)` (`"<id>@x,y,z"`). |
| `Structures/structures/goblin-camp.ts`, `wizard-totem.ts`, `registry.ts` | One entry per file, assembled into `STRUCTURE_TYPES` (`getStructureDefinition`, `listStructureDefinitions`). The camp: a `CAMPFIRE` ringed by `WOOD_LOG` seats and `STONES`, with a log-and-`LEAVES` lean-to; three goblins. The totem: a 3×3 `STONE` plinth, `WIZARD_TOTEM_HEIGHT` (4) rune blocks stacked in the middle, four corner pillars each topped by a campfire brazier; two evil wizards. |
| `Structures/structure-blocks.ts` | `structureBlocks(plan)` — the layout translated to world cells — and `isCellInStructureClearing` / `isCellInAnyStructureClearing`: the `clear_radius` square around the anchor. |
| `Structures/structure-constants.ts` | `STRUCTURE_GARRISON_CHECK_INTERVAL_SECONDS` (1.5), `STRUCTURE_GUARD_LEASH_RADIUS` (8) and `HOSTILE_STRUCTURE_SPAWN_EXCLUSION_CHUNKS` (50) — the `spawn_exclusion_chunk_radius` every garrisoned structure uses, so the starting lands are free of camps and totems. |
| `Structures/StructureSiteState.ts` | `structure_sites` record schema for the game state: per roused site its `structure_id`, `anchor`, `mob_ids` (the current garrison, dead or alive), `slain`, and `respawn_at_tick` once fully cleared. In memory only — a restarted world garrisons every structure afresh. |
| `Blocks/BlockType.ts` | The structure blocks: `CAMPFIRE` (shape `campfire`, non-solid, wood, hardness 1 — you can walk through the flames) and `WIZARD_TOTEM` (solid stone cube, hardness 3). Both have items (`campfire`, `wizard_totem`) and drop themselves, so players can build camps of their own. See `voxel-blocks` for the client's geometry and glow. |
| `Terrain/ChunkTerrainGenerator/biomes/structure-chances.ts` | `BIOME_STRUCTURE_CHANCES` (per biome, the chance a chunk *rolls* each structure — camps in the greener lowlands, totems in bleaker places; water and shores none; 1-3%, and far fewer are built than rolled), `STRUCTURE_ORDER` (part of the seed, append only), `MAX_BIOME_STRUCTURE_CHANCE` (the one-hash early-out), `structureForRoll` and `listBiomesBuildingStructure`. |
| `Terrain/ChunkTerrainGenerator/biomes/structure-spacing.ts` | The rule that keeps structures apart, as a pure function of a chunk plus a candidacy predicate: `chunkStructurePriority` (a hash rank per chunk) and `outranksNearbyStructureCandidates`, true when no candidate within `STRUCTURE_MIN_CHUNK_DISTANCE` (8, `biomes/constants.ts`) chunks ranks higher (ties to the lower chunk coordinate, so of any two exactly one wins). Ranking by hash rather than by what has been generated keeps the answer independent of generation order. |
| `Terrain/ChunkTerrainGenerator/biomes/structures.ts` | `chunkStructureCandidate(seed, cx, cy, chunk_size)` — what a chunk would build alone: the roll, its biome, `chunkDistanceFromSpawn` against the structure's `spawn_exclusion_chunk_radius`, flat land, not the spawn plaza — and `planChunkStructures(seed, cx, cy, chunk_size)`, which builds that candidate only if it also outranks every candidate nearby, anchored `clear_radius` cells in from every chunk edge so the whole structure lies in its chunk (per-chunk generation stays independent, like trees). Hashes are salted by `STRUCTURE_SEED_OFFSET` / `STRUCTURE_PRIORITY_SEED_OFFSET`. |
| `Terrain/ChunkTerrainGenerator/biomes/generator.ts` | `generateChunkBlocks` emits structure blocks first, then skips any tree rooted in a structure's clearing and any decoration inside it. `planChunkStructures` on the generator (optional on `IChunkTerrainGenerator`) exposes the same plans to the server. |
| `GameState/simulation/spawn-structure-garrisons.ts` | `spawnStructureGarrisonsIfDue` (builder `maybeSpawnStructureGarrisons`, run right after `maybeSpawnMobs` in the server's `simulate.ts`): on its interval, resolves the world's generator from `state.terrain_generator` (set from the `worlds` row by `world.worker.ts`; the config default when unset), gathers `listStructuresNear` every living player within the widest trigger radius, and for each triggered plan mans its site: the full garrison on the first visit, whichever guards vanished without dying (despawned while nobody was near) on later ones, nothing while the garrison stands. Guards get `home_position` (the anchor) and `structure_site_key`; `damageMob` bumps the site's `slain` when one dies. Once `slain` reaches the garrison size the site waits `respawn_seconds` and then starts over. Garrisons ignore `MAX_HOSTILE_MOBS_PER_WORLD` but count towards it; guards are monsters, so peaceful and no-mobs worlds post nobody. Guards (a `home_position`) are exempt from the dawn despawn that clears the night's other monsters (see `combat-and-mobs`). |
| `GameState/simulation/simulate-mobs.ts` | A wandering mob with a `home_position` farther than `STRUCTURE_GUARD_LEASH_RADIUS` from it turns for home; chasing is never leashed. |

Tests: `Structures/structures.test.ts` (layouts inside their clearing,
garrisons name real mobs, triggers inside the streamed chunks),
`biomes/structures.test.ts` (determinism, in-chunk, the spacing and spawn
exclusion held across 100 chunks of world, every structure within
100 chunks of spawn, clearings honoured), `biomes/structure-spacing.test.ts`
(the spacing rule alone, against an injected candidacy predicate),
`GameState/StructureGarrisons.test.ts`
(trigger radius, peaceful and no-mobs, replacing despawned guards, clear → respawn),
`GameState/RangedMobs.test.ts` (the wizard's fireballs and the leash), and
the client's `structure wiki stats` in `wiki-stats.test.ts`.

## Client

`CampfireLights.tsx` (`game/world/blocks/`, mounted by `WorldRenderer`)
asks for a flickering point light over the `MAX_CAMPFIRE_LIGHTS` (6)
campfire blocks nearest the camera whenever the block map changes
(`campfire-lights.ts` is the pure selection and flicker); the scene's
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
the biomes that roll it, the spacing and the distance it keeps from spawn;
a garrison-only mob's entry says "Spawns at" the structure instead of a
spawn share.

## How thick structures stand

Three rules decide it, and only the first is per biome:

1. **The roll** — `BIOME_STRUCTURE_CHANCES`, a percent or three per chunk.
2. **The spacing** — a rolled structure is only built if it outranks every
   other chunk that rolled one within `STRUCTURE_MIN_CHUNK_DISTANCE`
   chunks. This is what stops a huddle of totems in one valley, and it
   thins the rolls out several-fold: at the current numbers the default
   generator builds roughly one structure per 350 chunks, a camp or totem
   every ~18 chunks of walking.
3. **The starting lands** — nothing with a garrison is built within
   `HOSTILE_STRUCTURE_SPAWN_EXCLUSION_CHUNKS` chunks of spawn, so a new
   player meets wandering mobs but never a manned camp until they go
   looking.

Changing any of the three (or the seed offsets) moves structures in every
*ungenerated* chunk only: a world that already has camps near its spawn
keeps them until it is regenerated from Manage Worlds.

## Adding a structure

1. Add the id to `structureTypeIds` and a definition module under
   `Structures/structures/` (layout offsets, `clear_radius` covering every
   block and under half the chunk size, garrison, trigger radius below the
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
