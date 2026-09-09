---
name: terrain
description: Lorahworld's terrain system — terrain definition schemas and geometry (flat tiles, ramps, cliff faces), the chunk terrain generator registry (flat_v1, hills_v1, the biome generators biome_v1 and the default large-scale biome_v2 with biomes, geological cliff layers, trees and ground decorations), TerrainMap and chunk generation/persistence, chunk streaming and the render distance setting, procedural pixel-art textures, and the deterministic TestWorlds fixtures. Use when the user mentions terrain, chunks, a terrain generator, biomes, noise, ramps or cliffs, ground height, render distance, chunk streaming, textures, or a test world.
---

# Terrain

All shared code is under `packages/lorahworld-common/src/Terrain/` (exported
as `@lorahworld/common/Terrain`, `/TerrainMap`, `/TerrainGeometry`,
`/ChunkTerrainGenerator`).

| File | Role |
| --- | --- |
| `Terrain.ts` | Terrain definition schemas: geometry `flat`, `shallow_ramp`, `steep_ramp`, `cliff` (vertical trapezoid faces); terrain types `GRASS`, `OCEAN`, `STONE`, `SAND`, `DIRT`, and the climate surfaces `SNOW`, `ICE` (frozen ocean), `GRAVEL` (stony shore), `DRY_GRASS` (savanna). Every type needs a texture recipe in the client's `pixel-textures.ts` and a swatch in `terrain-colors.ts`. |
| `TerrainGeometry.ts` | Surface-height / corner math and the ground height sampler (ramps are walkable, cliffs act as walls). |
| `TerrainMap.ts` | In-memory chunk → terrain map. Lazily generates missing chunks (terrain and, when the world's block record is attached, the chunk's generated blocks) and reports them via `onChunkGenerated` for persistence. |
| `TerrainGeneratorId.ts` | Generator ids must satisfy the base64url id schema, which rejects lengths of 4n+1 — hence `biome_v1`, not `biomes_v1`. |
| `ChunkTerrainGenerator/registry.ts` | `DEFAULT_TERRAIN_GENERATOR_ID`, `listTerrainGenerators()` (the player-facing set), `resolveTerrainGenerator()` (also resolves test-world generators). |
| `ChunkTerrainGenerator/IChunkTerrainGenerator.ts` | Generator interface: `display_name` / `description` metadata (read by the wiki), `generateChunkTerrain`, optional `generateChunkBlocks`. |
| `ChunkTerrainGenerator/flat-terrain-generator.ts`, `hills-terrain-generator.ts`, `biomes-terrain-generator.ts` | `flat_v1` (legacy flat world), `hills_v1` (seeded value-noise hills), and the biome generators `biome_v1` / `biome_v2` (default) — a barrel over the `biomes/` folder: `constants.ts` tuning, `noise-tuning.ts` the per-generator noise octaves, `noise-fields.ts` / `climate.ts` the noise fields and the climate table, `biome-registry.ts`, `surface.ts`, `tree-shapes.ts`, `trees.ts`, `decorations.ts`, `generator.ts` the factory, `generators.ts` the two registered variants. |
| `ChunkTerrainGenerator/chunk-border-helpers.ts`, `noise.ts` | Shared border sealing (cliff faces between height levels) and seeded noise / `hashLatticePoint`. |
| `QueryTerrainRequest.ts`, `OnLoadTerrainEvent.ts` | The `queryTerrain` request and `terrainLoaded` payload (chunk terrain + those chunks' blocks + the covered chunk coordinates). |
| `../ChunkCoordinates/` | Chunk coordinate system (chunk y maps to world z). |
| `../LorahworldServerConfig/` | `chunk_size`, `chunk_render_distance`, `client_max_render_distance` defaults. |

The world id seeds generation, so every chunk is deterministic and only ever
generated once. Each world runs the generator stored on its `worlds` row
(falling back to `config.default_terrain_generator`), so existing worlds keep
their generator when the default changes.

## The biome generators: `biome_v1` and `biome_v2`

One biome world at two scales. Every pure function of the `biomes/` module
takes `(seed, chunk_x, chunk_y, [chunk_size,] tuning)`, where the
`IBiomeNoiseTuning` (`noise-tuning.ts`) is the octaves of the four noise
fields; `generator.ts` is `createBiomesTerrainGenerator(variant)` and
`generators.ts` registers the two variants. `BIOME_V1_NOISE_TUNING` is the
world's original octaves (`constants.ts`); `BIOME_V2_NOISE_TUNING` is the
same octaves with every period multiplied by `BIOME_V2_NOISE_SCALE` (3), so
oceans, mountain ranges and climate regions all stretch three times as far
— at the original scale the median biome region was two chunks and two
chunks in five bordered another biome, at 3× the median land region is
15-25 chunks and about one chunk in six is on a border, with every biome
still within a hundred chunks of spawn (`noise-tuning.test.ts` asserts
the fragmentation drop). Scaling a period by k is exactly evaluating the
original noise at (x / k, y / k), so v2 is v1 stretched, not a new world.
`biome_v2` ("Large Biomes") is `DEFAULT_TERRAIN_GENERATOR_ID`; `biome_v1`
stays registered because a world keeps the generator on its row, and
**a new scale is always a new generator id**: retuning the elevation
octaves in place would move the persisted heights of an existing world's
unexplored chunks against its generated ones. A long-lived server moves to
the new scale by deleting its default world (see the `worlds-and-admin`
skill and `README.md`). `biomeNoiseTuningForGenerator(id)` gives the wiki
each variant's periods. The rest of this section describes the shared
world (periods quoted at `biome_v1`'s scale; `biome_v2` triples them).

Four seeded noise fields decide each chunk (`biomes/noise-fields.ts`, cut
into bands and a biome by `biomes/climate.ts`): elevation quantizes into
height levels (-2..`MAX_LAND_HEIGHT_LEVEL` = 16; below 0 is ocean — the
contrast-stretched noise is cut into `HEIGHT_LEVEL_BAND_COUNT` = 11 fixed
bands over -2..8, the world's original range, and instead of clipping at
8 it keeps stepping up towards 16, so mountains climb gradually through
ramps and one-level cliffs rather than ending in a flat plateau; every
level below 8 keeps exactly the footprint it always had), **temperature** — cooled by
`TEMPERATURE_LAPSE_PER_LEVEL` for every level above sea level, so peaks are
colder than lowlands — bands into cold / temperate / hot climates
(`COLD_MAX_TEMPERATURE`, `HOT_MIN_TEMPERATURE`), moisture into dry /
moderate / wet (`DESERT_MAX_MOISTURE`, `FOREST_MIN_MOISTURE`), and
**spookiness** into serene / ordinary / spooky (`CHERRY_GROVE_MAX_SPOOKINESS`,
`DEAD_FOREST_MIN_SPOOKINESS`). `CLIMATE_LAND_BIOMES` is the (climate × moisture)
table of land biomes; the temperate row is the pre-climate world (desert /
plains / forest), the cold row tundra / tundra / taiga, the hot row desert /
savanna / jungle. The level-derived biomes come first and swap to their
cold variant in a cold climate: `ocean` → `frozen_ocean` (ICE), `beach`
(low land bordering ocean, SAND) → `stony_shore` (GRAVEL), `mountains`
(level ≥ 5, STONE) → `snowy_mountains` (SNOW over STONE). Tundra and taiga
are SNOW over DIRT, savanna DRY_GRASS. Spookiness then overrides the
temperate row: serene temperate land that is not dry is a `cherry_grove`
(grass meadows of cherry trees), spooky temperate land is a `dead_forest`
(bare DIRT, dead bushes and stones under leafless grey trunks), and only
ordinary land keeps plains / forest / desert.

`biomes/biome-registry.ts` is the registry: `BIOME_DEFINITIONS` gives each
biome its `display_name`, `surface`, `topsoil`, `is_water` and its tree
roll (`{ kind, chance, count: [min, max] }`); `BIOME_DECORATION_COUNTS`
(`decorations.ts`) its decoration mix. Surfaces are flat tiles or ramps
like `hills_v1`; the border-sealing cliff faces are split into geological
layers — a topsoil band one level deep under the higher surface (the
biome's `topsoil`) with STONE below. Water biomes stay flat and grow nothing.

Trees are data too (`tree-shapes.ts`): `TREE_KIND_DEFINITIONS` gives each
kind a trunk block, canopy block, trunk height range and a stack of square
canopy layers relative to the trunk top — `oak` (plains, forest, `WOOD_LOG`),
`pine` (taiga, tiered, `PINE_LOG` / `PINE_LEAVES`), `acacia` (savanna, flat
crown, `ACACIA_LOG` / `ACACIA_LEAVES`), `jungle` (tall, broad, `JUNGLE_LOG`
/ `JUNGLE_LEAVES`), `cherry` (cherry grove, a rounded cloud of `CHERRY_LEAVES`
blossom on a `CHERRY_LOG`), `dead` (dead forest: a tall bare `DEAD_LOG`
trunk, no canopy) and `cactus` (desert: a bare CACTUS column, no
canopy). Every log draws bark on its sides and growth rings at its ends
(see the `voxel-blocks` skill on per-face textures) and every canopy has
its own leaf block (`leaf-block-types.ts`). Every canopy radius is
at most `TREE_CHUNK_EDGE_MARGIN` (2), the distance trunks keep from chunk
edges, so trees stay fully inside their own chunk. `planChunkTrees` keeps
the oak hashes exactly as they were, so temperate chunks generate the same
trees as before climates existed.

Ground decorations (`TALL_GRASS`, the flowers — `FLOWER`, `ROSE`, `TULIP`,
`SUNFLOWER`, `DAISY`, `BLUEBELL` — `STONES`, `BUSH`, `BERRY_BUSH` and
`DEAD_BUSH` on flat land, planned by `planChunkDecorations` in
`DECORATION_ORDER` — each kind's hashes are salted by its index there, so
new kinds are appended to keep existing worlds' decorations in place) are
emitted as blocks by `generateChunkBlocks`, always fully inside their own
chunk so generation stays per-chunk independent. Meadows of grass and
flowers on the plains and in the jungle, sparser undergrowth with bluebells
in forests, dead bushes in deserts, savannas and tundra, loose stones on
shores and mountains; berry bushes — the first food — grow wherever bushes
do, rarer than plain ones. The spawn plaza stays flat grass with nothing on
it whatever the climate.

Changing the climate table or thresholds changes which biome an
*ungenerated* chunk of an existing world gets (heights, and so cliffs, are
untouched, so the seams are only cosmetic); generated chunks are persisted
and keep what they have. Changing any noise *octave* (a period or
amplitude, in `constants.ts` or a tuning) moves heights too — do that as a
new generator variant in `generators.ts` with its own id, never in place.

### Adding a biome

1. Add the id to `BIOME_IDS` and its definition to `BIOME_DEFINITIONS`
   (surface / topsoil terrain types, water flag, tree roll — add a tree kind
   to `TREE_KIND_DEFINITIONS` if none fits) and its row to
   `BIOME_DECORATION_COUNTS`.
2. Route to it: a cell of `CLIMATE_LAND_BIOMES`, or a new branch of the
   level- or spookiness-derived cases in `chunkBiome`; a new field is a
   function in `noise-fields.ts` (its own seed offset and octaves in
   `constants.ts`) and a band function in `climate.ts`.
3. A new surface terrain type needs `TERRAIN_TYPES`, a recipe in the
   client's `pixel-textures.ts` and a swatch in `terrain-colors.ts`.
4. `BiomesTerrainGenerator.test.ts` runs every check against both
   variants and requires every biome to appear within each variant's
   sample radius (60 chunks for v1, 100 for v2) and every wooded biome to
   grow its trees; the wiki lists the biomes and tree kinds from the
   registries.

## Streaming and render distance

Two unicast paths (server files in `apps/lorahworld-server/src/game-loop/`):

1. The server pushes the `chunk_render_distance` square around a player on join and on every chunk border cross (`gather-players-who-changed-chunks.ts`, `load-user-chunk.ts`, `broadcast-terrain-data.ts`, `post-tick-broadcast.ts`). Payloads go to the player's own room; one `TerrainMap` per tick so a chunk is generated once.
2. The client's `providers/TerrainProvider.tsx` queries (`queryTerrain`, clamped to `client_max_render_distance`; admins may query anywhere) whatever its possibly larger render distance still needs — `lib/ChunkStreaming.ts` computes the missing ranges, skipping chunks already held and the square the server is about to push.

Client state: `game/stores/useTerrainStore.ts` marks covered chunks loaded (re-streamed payloads are dropped; loaded chunks stay current through live block events) and evicts chunks beyond render distance + a buffer (un-marking them so re-approach accepts a fresh payload). The render distance is a game-menu slider persisted in `game/stores/useRenderDistanceStore.ts`, bounded by the public config's `client_max_render_distance`. `game/physics/PhysicsEngineProvider.tsx` coalesces ground-sampler rebuilds to one per animation frame.

Rendering: `game/world/terrain/TerrainRenderer.tsx` + `TerrainQuadMesh.tsx`, colours in `terrain-colors.ts`.

## Overhead map (`apps/lorahworld-client/src/game/hud/map/`)

The HUD's top-right minimap (wide viewports only — `Minimap.tsx` mounts
behind a `(min-width: 1024px)` media query, Tailwind's `lg`) and the
full-screen map dialog (`MapDialog.tsx`, toggled by M via
`controls/useMapKeyBindings.ts` and `stores/useMapOpenStore.ts`; the game
loop treats it like the inventory dialog for the Escape cooldown and
movement suppression) both draw the loaded terrain from above.
`overhead-terrain-raster.ts` is the pure part: it rasterizes the terrain
store's definitions into an RGBA buffer covering their bounding footprint,
north (-z) up, one `TERRAIN_TYPE_COLORS` swatch per surface lightened by
height (`heightShade`), ramps graded per pixel with
`terrainSurfaceHeightAt`, and cliffs as one-pixel dark seams; resolution is
`OVERHEAD_MAP_PIXELS_PER_WORLD_UNIT` (2), coarsened past
`MAX_OVERHEAD_RASTER_SIDE_PX`. `useOverheadTerrainRaster.ts` caches one
raster per terrain-map snapshot (the store replaces the map object on every
change), shared by both views. `map-view.ts` is the viewport math (where the
raster and world points land on a player-centred canvas, `fitWorldSpan` for
the full-screen fit, the camera-yaw marker rotation), and
`OverheadTerrainCanvas.tsx` blits the raster to a canvas, redrawing at most
once per animation frame as the player moves or turns. A new terrain type
needs nothing here beyond its `terrain-colors.ts` swatch.

## Textures (`apps/lorahworld-client/src/game/world/textures/`)

No texture assets: every surface is a pixel-art *recipe* in
`pixel-textures.ts` (base colour, noise contrast, flecks, cracks, bark
stripes, growth rings — the cube blocks' own recipes, per face where a
block's top differs from its sides, are in `block-face-textures.ts`) rendered deterministically into an RGBA buffer by tileable value
noise — pure, DOM-free, unit tested. `texture-factory.ts` wraps buffers in
cached three.js `DataTexture`s (nearest-neighbour magnification). Everything
is authored at `PIXELS_PER_WORLD_UNIT` (16); terrain tiles span
`TERRAIN_TEXTURE_WORLD_SPAN` (4 units) and are mapped in world space by
`TerrainRenderer` (surfaces from above, cliff faces from the side by world
height) so patterns run seamlessly across tiles; cube block faces are 1-unit
cuts of the same recipes. Cliff faces show the exposed geological layer's
texture darkened by `CLIFF_FACE_TINT`. Plant sprites and the stones icon are
palette-row sprites in the same module; `scripts/render-item-icons.ts`
writes them to `public/items` so hotbar icons match in-world sprites.

## Test worlds (`packages/lorahworld-common/src/TestWorlds/`)

Deterministic fixture worlds for e2e gameplay tests: each pairs a fixed world
id with a seed-independent generator laying out an exact scene, declared
`mob_spawning: "peaceful"`, `mob_despawning: "never"` (hand-placed mobs stay
where a test left them) and `movement_friction` (kept at
`DEFAULT_WORLD_MOVEMENT_FRICTION` so a retune of the shipped feel never shifts
a fixture's coordinates; a server booted into a test world takes it as the
world's friction). `test-flat` (endless flat grass) and
`test-bridge` (flat grass split by a north-south stone trench crossed by a
one-block-wide stone walkway — crossing dry-shod requires block collision;
`bridgeTestWorldLayout(chunk_size)` gives tests the geometry). They resolve
through the generator registry but are excluded from `listTerrainGenerators()`;
the wiki documents them separately from `listTestWorldTerrainGenerators()`.

Use one in-process (`apps/lorahworld-server/src/game-loop/TestWorldsE2E.test.ts`
runs the real loop against them with real movement inputs) or boot a server
into one with `DEFAULT_WORLD_ID=test-bridge` (with `DEFAULT_TERRAIN_GENERATOR`
unset the config loader picks up the fixture's generator). Adding a test
world is one fixture module (world + generator) plus a `registry.ts` entry.

## Adding a terrain generator

1. Implement `IChunkTerrainGenerator` in `ChunkTerrainGenerator/<name>-terrain-generator.ts` with `display_name` / `description`; seal chunk borders with `chunk-border-helpers.ts`; keep generation per-chunk independent (trees/decorations must not cross into neighbouring chunks). A retuned biome world is a new `IBiomeGeneratorVariant` in `biomes/generators.ts` instead. Import terrain schemas from `@/Terrain/Terrain`, not the `@/Terrain` barrel — the barrel re-exports the generator registry, and the cycle breaks any test file that loads a generator module first.
2. Register it in `registry.ts` (id must pass `TerrainGeneratorId.ts`'s schema).
3. Add its wiki stats in `apps/lorahworld-client/src/components/docs/terrain-generator-wiki-stats.ts` (quote the generator's own tuning constants).
4. Tests live beside the generator (`*.test.ts`); `GameTickTerrain.test.ts` covers streaming.
