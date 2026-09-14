---
name: world-structures
description: Lorahworld's generated structures — the structure registry (goblin camps around a campfire, wizard totems on a plinth), their block layouts and the CAMPFIRE / WIZARD_TOTEM blocks, where the biome_v1 generator places them and the clearing it keeps around them, the server's structure sites and the garrisons (goblins, evil wizards) it posts when a player comes near, guard home positions and the leash, and the wiki's structures page. Use when the user mentions structures, a goblin camp, a wizard totem or tower, campfires, garrisons or guards, ruins or dungeons spawning in the world, mobs spawning at a place, or adding a new kind of structure.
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
| `Structures/StructureType.ts` | `structureTypeIds` (`goblin_camp`, `wizard_totem`), `IStructureDefinition` (display name / description, `blocks` as `{ offset: [dx, dy, dz], block_type }` relative to the anchor cell resting on the surface, `clear_radius`, `garrison: { mob_type_id, count }[]`, `trigger_radius`, `garrison_spawn_radius`, `respawn_seconds`), `IStructurePlan` (`structure_id` + `anchor` cell) and `structureSiteKey(plan)` (`"<id>@x,y,z"`). |
| `Structures/structures/goblin-camp.ts`, `wizard-totem.ts`, `registry.ts` | One entry per file, assembled into `STRUCTURE_TYPES` (`getStructureDefinition`, `listStructureDefinitions`). The camp: a `CAMPFIRE` ringed by `WOOD_LOG` seats and `STONES`, with a log-and-`LEAVES` lean-to; three goblins. The totem: a 3×3 `STONE` plinth, `WIZARD_TOTEM_HEIGHT` (4) rune blocks stacked in the middle, four corner pillars each topped by a campfire brazier; two evil wizards. |
| `Structures/structure-blocks.ts` | `structureBlocks(plan)` — the layout translated to world cells — and `isCellInStructureClearing` / `isCellInAnyStructureClearing`: the `clear_radius` square around the anchor. |
| `Structures/structure-constants.ts` | `STRUCTURE_GARRISON_CHECK_INTERVAL_SECONDS` (1.5) and `STRUCTURE_GUARD_LEASH_RADIUS` (8). |
| `Structures/StructureSiteState.ts` | `structure_sites` record schema for the game state: per roused site its `structure_id`, `anchor`, `mob_ids` (the current garrison, dead or alive), `slain`, and `respawn_at_tick` once fully cleared. In memory only — a restarted world garrisons every structure afresh. |
| `Blocks/BlockType.ts` | The structure blocks: `CAMPFIRE` (shape `campfire`, non-solid, wood, hardness 1 — you can walk through the flames) and `WIZARD_TOTEM` (solid stone cube, hardness 3). Both have items (`campfire`, `wizard_totem`) and drop themselves, so players can build camps of their own. See `voxel-blocks` for the client's geometry and glow. |
| `Terrain/ChunkTerrainGenerator/biomes/structures.ts` | `BIOME_STRUCTURE_CHANCES` (per biome, the chance a chunk rolls each structure — camps in the greener lowlands, totems in bleaker places; water and shores none), `STRUCTURE_ORDER` (part of the seed, append only), `structureForRoll`, `listBiomesBuildingStructure`, and `planChunkStructures(seed, chunk_x, chunk_y, chunk_size)`: at most one structure per chunk, flat land only, never the spawn plaza, anchored `clear_radius` cells in from every chunk edge so the whole structure lies in its chunk (per-chunk generation stays independent, like trees). Hashes are salted by `STRUCTURE_SEED_OFFSET`. |
| `Terrain/ChunkTerrainGenerator/biomes/generator.ts` | `generateChunkBlocks` emits structure blocks first, then skips any tree rooted in a structure's clearing and any decoration inside it. `planChunkStructures` on the generator (optional on `IChunkTerrainGenerator`) exposes the same plans to the server. |
| `GameState/simulation/spawn-structure-garrisons.ts` | `spawnStructureGarrisonsIfDue` (builder `maybeSpawnStructureGarrisons`, run right after `maybeSpawnMobs` in the server's `simulate.ts`): on its interval, resolves the world's generator from `state.terrain_generator` (set from the `worlds` row by `world.worker.ts`; the config default when unset), gathers `listStructuresNear` every living player within the widest trigger radius, and for each triggered plan mans its site: the full garrison on the first visit, whichever guards vanished without dying (despawned while nobody was near) on later ones, nothing while the garrison stands. Guards get `home_position` (the anchor) and `structure_site_key`; `damageMob` bumps the site's `slain` when one dies. Once `slain` reaches the garrison size the site waits `respawn_seconds` and then starts over. Garrisons ignore `MAX_MOBS_PER_WORLD` but count towards it; peaceful worlds post nobody. |
| `GameState/simulation/simulate-mobs.ts` | A wandering mob with a `home_position` farther than `STRUCTURE_GUARD_LEASH_RADIUS` from it turns for home; chasing is never leashed. |

Tests: `Structures/structures.test.ts` (layouts inside their clearing,
garrisons name real mobs, triggers inside the streamed chunks),
`biomes/structures.test.ts` (determinism, in-chunk, every structure within
100 chunks of spawn, clearings honoured), `GameState/StructureGarrisons.test.ts`
(trigger radius, peaceful, replacing despawned guards, clear → respawn),
`GameState/RangedMobs.test.ts` (the wizard's fireballs and the leash), and
the client's `structure wiki stats` in `wiki-stats.test.ts`.

## Client

`CampfireLights.tsx` (`game/world/blocks/`, mounted by `WorldRenderer`)
puts a flickering point light over the `MAX_CAMPFIRE_LIGHTS` (6) campfire
blocks nearest the camera whenever the block map changes
(`campfire-lights.ts` is the pure selection and flicker). The campfire
shape and the totem's glowing rune faces are in `block-appearance.ts` /
`block-face-textures.ts` (see `voxel-blocks`); the evil wizard model is
in `combat-and-mobs`. `/docs/structures` (`structure-wiki-stats.ts`) lists
every structure with its garrison (linked to `/docs/mobs`), trigger
radius, respawn time, footprint, block counts (linked to `/docs/items`) and
the biomes that roll it; a garrison-only mob's entry says "Spawns at" the
structure instead of a spawn share.

## Adding a structure

1. Add the id to `structureTypeIds` and a definition module under
   `Structures/structures/` (layout offsets, `clear_radius` covering every
   block and under half the chunk size, garrison, trigger radius below the
   streamed chunk distance, spawn radius, respawn time); register it in
   `registry.ts` and the barrel. New block types go through the
   `voxel-blocks` recipe first.
2. Give it chances in `BIOME_STRUCTURE_CHANCES` and append it to
   `STRUCTURE_ORDER`. `biomes/structures.test.ts` requires it to appear
   within 100 chunks of spawn.
3. A new guard mob is a `combat-and-mobs` recipe (`spawn_weight: 0` for a
   garrison-only mob; the wiki then documents where it spawns).
4. Rebuild common; the wiki page and the server need nothing more.
