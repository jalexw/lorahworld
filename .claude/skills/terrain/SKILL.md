---
name: terrain
description: Lorahworld's terrain system — terrain definition schemas and geometry (flat tiles, ramps, cliff faces, and smooth heightfield tiles with water — shallow or deep, frozen in the cold), the chunk terrain generator registry (flat_v1, hills_v1, the terraced biome_v1 and the default, smooth biome_v2 with biomes — the autumn forest among them —, rolling hills and mountain crags, seas and lakes, the starting lands, levelled structure clearings, village ground that follows the land, geological cliff layers, procedural tree variants, boulders and ground decorations), TerrainMap and chunk generation/persistence, chunk streaming and the render distance setting, procedural pixel-art textures, the smooth terrain mesh and the water shader, and the deterministic TestWorlds fixtures. Use when the user mentions terrain, chunks, a terrain generator, biomes, noise, smooth or curved ground, hills or hilly terrain, heightfields, bumps or steps between chunks, water, seas, lakes, shallow or deep water, ice, the shoreline, waves, the water shader, trees or tree shapes, boulders, ramps or cliffs, ground height, render distance, chunk streaming, textures, or a test world.
---

# Terrain

All shared code is under `packages/lorahworld-common/src/Terrain/` (exported
as `@lorahworld/common/Terrain`, `/TerrainMap`, `/TerrainGeometry`,
`/ChunkTerrainGenerator`).

| File | Role |
| --- | --- |
| `Terrain.ts` | Terrain definition schemas: geometry `flat`, `shallow_ramp`, `steep_ramp`, `cliff` (vertical trapezoid faces), `heightfield` (smooth ground with its `water` — see "Smooth ground and water" below); terrain types `GRASS`, `OCEAN`, `STONE`, `SAND`, `DIRT`, and the climate surfaces `SNOW`, `ICE` (frozen ocean), `GRAVEL` (stony shore), `DRY_GRASS` (savanna), `AUTUMN_GRASS` (the autumn forest's tawny grass strewn with fallen leaves), and `COBBLESTONE` (paving — ground, not the block of the same name: the villages' decor lays it, the town's square and inner roads above all). `TERRAIN_TYPES` is append only: a heightfield's columns store indices into it. Every type needs a texture recipe in the client's `pixel-textures.ts` and a swatch in `terrain-colors.ts`. |
| `TerrainGeometry.ts` | Surface-height / corner math, `terrainSurfaceTypeAt` (per column on a heightfield), `terrainWaterLevelAt`, and the ground height sampler — `TerrainHeightIndex.sample`, and `sampleWater` for the open water over a point (ramps are walkable, cliffs act as walls). |
| `heightfield/` | The smooth tile: its vertex grid and bilinear ground (`heightfield-grid.ts`), its water and ice (`heightfield-water.ts`), what each block column shows and whether things rest on it (`heightfield-cells.ts`), the per-column surface patches and ice exceptions where biomes meet (`heightfield-column-mix.ts`), and `createHeightfieldTerrain` (`heightfield-build.ts`). Re-exported by the `Terrain` barrel. |
| `resting-cell.ts` | `terrainRestingCellY`: the lattice cell something set down on a block column rests in (flat ground at a whole block, or a dry, level heightfield column) — tilling, the Flower Field spell and rift placement read it. |
| `TerrainMap.ts` | In-memory chunk → terrain map. Lazily generates missing chunks (terrain and, when the world's block record is attached, the chunk's generated blocks) and reports them via `onChunkGenerated` for persistence. Each generated chunk is journalled (`terrain-generation-journal.ts`: the chunk's pieces `added`) for the server's collision cache; the map editor's terrain brush journals a reshaped tile as its old piece `removed` and its new one `added` (`noteChunkTerrainReplaced`). |
| `TerrainGeneratorId.ts` | Generator ids must satisfy the base64url id schema, which rejects lengths of 4n+1 — hence `biome_v1`, not `biomes_v1`. |
| `ChunkTerrainGenerator/registry.ts` | `DEFAULT_TERRAIN_GENERATOR_ID`, `listTerrainGenerators()` (the player-facing set), `resolveTerrainGenerator()` (also resolves test-world generators). |
| `ChunkTerrainGenerator/IChunkTerrainGenerator.ts` | Generator interface: `display_name` / `description` metadata (read by the wiki), `generateChunkTerrain`, optional `generateChunkBlocks`, optional `planChunkStructures` (the structures the chunk's blocks were built from, so the server can garrison them — see `world-structures`). |
| `ChunkTerrainGenerator/flat-terrain-generator.ts`, `hills-terrain-generator.ts`, `biomes-terrain-generator.ts` | `flat_v1` (legacy flat world), `hills_v1` (seeded value-noise hills), `biome_v2` (the default: smooth ground with seas and lakes, in `biomes/smooth/` — see below) and `biome_v1` (the terraced biome world, kept for the worlds made with it — a barrel over the `biomes/` folder: `constants.ts` tuning, `climate.ts` noise fields and the climate table, `biome-registry.ts`, `surface.ts`, `tree-shapes.ts` (barrel over `tree-shapes/`), `trees.ts`, `boulder-kinds.ts` / `boulder-shape.ts` / `boulders.ts`, `decoration-counts.ts` / `decorations.ts`, `structures.ts` (+ `structure-chances.ts` / `structure-spacing.ts`), `bee-hives.ts`, `bird-nests.ts`, `chunk-ground.ts` (the ground the planners stand things on — see below), `chunk-blocks.ts` (the block pass both biome generators share), `generator.ts`). |
| `ChunkTerrainGenerator/chunk-border-helpers.ts`, `noise.ts`, `seeded-random.ts` | Shared border sealing (cliff faces between height levels), seeded noise / `hashLatticePoint`, and the deterministic random stream (`createSeededRandom`, mulberry32) plus `hashLatticeSeed`, `integerInRange` and `pickWeighted` that the procedural trees and boulders roll from. |
| `QueryTerrainRequest.ts`, `OnLoadTerrainEvent.ts` | The `queryTerrain` request and `terrainLoaded` payload (chunk terrain + those chunks' blocks + the covered chunk coordinates). |
| `packed-terrain-payload/` | `terrainLoaded` as it travels: `packTerrainPayload` moves the bulk — block types (a palette + Uint16 indices) and cells (Int32), heightfield heights (whole hundredths, Int16 or Int32), the chunk list — into typed arrays (Socket.IO binary attachments, ~14 bytes a block instead of ~65); `unpackTerrainPayload` gives back the exact event, reading the binaries however they arrive (`binary-views.ts`: browser ArrayBuffers, unaligned Node Buffers, typed arrays). A tile whose heights are not all whole hundredths travels as it is; a block's other fields ride in `block_extras`. |
| `../ChunkCoordinates/` | Chunk coordinate system (chunk y maps to world z). |
| `../LorahworldServerConfig/` | `chunk_size`, `chunk_render_distance`, `client_max_render_distance` defaults. |

The world id seeds generation, so every chunk is deterministic and only ever
generated once. Each world runs the generator stored on its `worlds` row
(falling back to `config.default_terrain_generator`), so existing worlds keep
their generator when the default changes (migration `00024` pinned the
oldest rows, stored without one, to `biome_v1` when `biome_v2` became the
default).

## `biome_v1`

The terraced biome world (`biome_v2`, below, is the same world on smooth
ground): one flat tile or ramp per chunk at its height level, cliffs
sealing every step between them. Noise periods are in chunks and every field is the world's original tuning
stretched `BIOME_NOISE_SCALE` (3) times (`constants.ts`): elevation
36 / 12, moisture 42 / 15, temperature 54 / 18, spookiness 48 / 15. At the
original scale the median biome region was two chunks and two chunks in
five bordered a different biome — a patchwork; at 3× the median land
region is 15-25 chunks, about one chunk in six sits on a border, and every
biome still appears within a hundred chunks of spawn
(`biomes/biome-scale.test.ts` guards the fragmentation,
`BiomesTerrainGenerator.test.ts` the coverage). Scaling a period by k is
exactly evaluating the original noise at (x / k, y / k), so the world is
the old one stretched rather than a new design.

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
ordinary land keeps plains / forest / desert. Last comes the **autumnal
fringe** of the cold climate: cold land at or above
`AUTUMN_FOREST_MIN_TEMPERATURE` (0.36, just under `COLD_MAX_TEMPERATURE`;
`isAutumnalTemperature`) that is not dry turns to `autumn_forest` —
`AUTUMN_GRASS` over DIRT, scarlet maples, golden aspens and the odd pine,
pumpkins on the floor and wild turkeys (the turkey's `spawn_terrain`, see
`combat-and-mobs`) — rather than taiga or tundra, so autumn forests wander
along the border between the temperate lands and the cold ones and climb
the hillsides of a mild region (the lapse rate) on the way up to its
snow. Dry land there stays tundra, and the sea, shores and peaks keep
their cold variants (a frozen sea can border an autumn forest).
A biome's surface also decides which ground-bound animals graze it (each
type's `spawn_terrain`, see `combat-and-mobs`): turkeys on `AUTUMN_GRASS`,
sheep on `GRASS`, mountain goats on `STONE` and `SNOW`, penguins on `ICE`,
`GRAVEL` and `SNOW`, camels on `SAND` and `DRY_GRASS` — so a new biome
surface (or a changed one) changes its animals, and the wiki's "Spawns in"
lists follow.

`biomes/biome-registry.ts` is the registry: `BIOME_DEFINITIONS` gives each
biome its `display_name`, `surface`, `topsoil`, `is_water` and its tree
roll (`{ kinds: [{ kind, weight }], chance, count: [min, max] }` — a forest
mixes oaks and birches, a taiga pines with the odd birch);
`BIOME_DECORATION_COUNTS` (`decoration-counts.ts`) its decoration mix and
`BIOME_BOULDER_ROLLS` (`boulder-kinds.ts`) its boulders. Surfaces are flat tiles or ramps
like `hills_v1`; the border-sealing cliff faces are split into geological
layers — a topsoil band one level deep under the higher surface (the
biome's `topsoil`) with STONE below. Water biomes stay flat and grow nothing.

Trees are data too (`tree-shapes/`, behind the `tree-shapes.ts` barrel).
`TREE_KIND_DEFINITIONS` (`tree-shapes/registry.ts`, one module per kind in
`tree-shapes/kinds/`) gives each kind a trunk block, a canopy block and a
weighted list of **variants**; each variant (`ITreeVariant`: unique `id`,
`display_name`, `weight`, `trunk_height` range) has a **shape** — one of
the forms in `tree-shapes/TreeShape.ts`, each drawn by a pure builder in
`tree-shapes/shapes/`:

- `layered` — the classic fixed stack of square canopy layers relative to
  the trunk top. Every kind's first variant is its classic shape, kept
  exactly as before (`oak`, `pine`, `acacia`, `jungle`, `cherry`, the bare
  `dead` trunk, the plain `cactus` column).
- `round` — a trunk up into a ragged ellipsoid crown (`bushy_oak`,
  `birch`, `tall_birch`).
- `spreading` — a tall trunk (1×1, or 2×2 for `jungle_giant`), optional
  buttress roots, a broad crown with satellite leaf clusters bulging out
  round the compass at different heights (`great_oak`, `great_cherry`,
  `jungle_giant`).
- `conifer` — a spire of alternating tiers widening towards the ground
  (`spruce`).
- `forked` — the trunk splits at the ground into 1–2 shorter stems, each
  with its own crown: flat discs (`forked_acacia`), little balls
  (`birch_clump`) or none (`gnarled_snag`, with roots).
- `saguaro` — a cactus column with arms turning out from its first
  segment (`saguaro`).

The kinds: `oak` (plains, forest, `WOOD_LOG`), `birch` (forest, plains,
taiga, `BIRCH_LOG` / `BIRCH_LEAVES`), `pine` (taiga and the autumn forest,
`PINE_LOG` / `PINE_LEAVES`), `acacia` (savanna), `jungle`, `cherry` (cherry
grove), `dead` (dead forest, no canopy), `cactus` (desert, no canopy), and
the autumn forest's `maple` (`MAPLE_LOG` / scarlet `MAPLE_LEAVES`: a round
`maple` and a spreading `great_maple`) and `aspen` (`ASPEN_LOG` / golden
`ASPEN_LEAVES`: a slim round `aspen` and a forked `aspen_stand`). Every
log draws bark on its sides and growth rings at its ends (see the
`voxel-blocks` skill on per-face textures) and every canopy has its own
leaf block (`leaf-block-types.ts`).

`planChunkTrees` rolls each tree's kind (by the biome's weights) and
variant (by the kind's weights) from their own hashes, and carries a
per-tree `seed` in the plan (`ITreePlan: kind, variant, trunk_x/z, base_y,
trunk_height, seed`); `treeCells(plan)` / `treeBlocks(plan)` draw the
shape from that seed on the relative sketchpad of `tree-builder.ts`
(`tree-parts.ts` holds the trunk, root, leaf blob and leaf disc helpers),
so a chunk's trees are identical every time it is generated. The position
and height hashes are the ones trees always used, so a classic variant
stands exactly where its tree always stood. Rules the tests
(`tree-shapes.test.ts`) hold every variant to:

- **Reach.** Each form reports how far (Chebyshev) it can reach from its
  trunk (`treeShapeReach`), at most `TREE_MAX_REACH` (3); a trunk keeps
  `max(TREE_CHUNK_EDGE_MARGIN (2), reach)` from every chunk edge
  (`treeVariantEdgeMargin`) and the builder clips anything beyond the
  reach, so trees stay fully inside their own chunk.
- **Grounded wood.** Mob spawning sees the world as a heightfield — a
  column's ground is the top of its highest solid block — so a log
  floating over open air would have monsters spawning up on it (players,
  mobs and projectiles, reading blocks as they stand, would go under it:
  see `movement-physics`). Wood only stands
  in grounded columns (trunks, stems, roots; a saguaro arm's one-cell gap
  is too low to walk through); spread comes from foliage, never limbs.
- Leaves never sit on the ground (dy ≥ 1) and never overwrite wood; the
  classic `layered` shapes are fixed, the procedural ones vary per seed.
- Two trees in a chunk never share a column of wood (the planner drops a
  tree whose trunk, stems or roots land on an earlier one's), and where
  crowns overlap the generator lets wood win over another tree's leaves.

Wild bee hives (`bee-hives.ts`, `planTreeBeeHive`): a tree kind's
`bee_hive_chance` (oak, birch, cherry, acacia, jungle) rolls, from the
tree's own seed salted with `BEE_HIVE_SEED_OFFSET`, a `BEE_HIVE` hanging
beside the trunk under the canopy (open air beneath it, in a free cell or
in place of one of the tree's own underside leaves, the lowest first) at a
rolled growth stage. The generator places hives after everything else, so
they moved nothing (see `farming`).

Wild birds' nests (`bird-nests.ts`, `planTreeBirdNest`): a tree kind's
`bird_nest_chance` (oak, birch, cherry, maple 0.12; aspen, acacia, pine
0.1; jungle 0.08; the dead forest's bare trunks 0.15, where the crows
build; never the cactus) rolls, from the tree's own seed salted with
`BIRD_NEST_SEED_OFFSET`, a `BIRD_NEST` (see `voxel-blocks`) in a cell of
open air resting on one of the tree's own blocks as the chunk holds them —
a leaf of its crown, or the top of its trunk — with open air above it too,
at least `BIRD_NEST_MIN_HEIGHT` up. Cells beside another of the tree's
blocks (nestled against the crown or a stem) win over exposed ones, then
the lowest, then the rolled pick. `generateBiomeChunkBlocks` places nests
after the hives (so a nest never takes a hive's cell, sits on one, or
blocks the open air beneath one) and only where the chunk holds nothing —
a nest never displaces a block — and drops one wholly sunk in a hillside;
so adding nests moved no other block, and every pre-existing generation
test held unchanged (`biomes/bird-nests.test.ts` holds the rules). The
client's songbirds and crows come home to the nests at dusk.

Boulders (`boulder-kinds.ts`, `boulder-shape.ts`, `boulders.ts`) are
lumpy domes of solid blocks: `BOULDER_KIND_DEFINITIONS` gives each kind a
body block and an optional accent that grows over its exposed cells
(`stone`; `mossy` — STONE with MOSSY_STONE on top and flanks; `sandstone`;
`snowy` — STONE capped with SNOW), `BIOME_BOULDER_ROLLS` each biome's kind,
chance and count. `planChunkBoulders` rolls the centre (at least
`BOULDER_MAX_RADIUS` from the chunk edges), the x/z radii (1–2), the height
(`BOULDER_MIN_HEIGHT`..min radius + 1) and a shape seed; `boulderCells`
draws each layer as a ragged ellipse inside the layer beneath it (no
overhangs, so collision matches what you see). Boulders rest only on flat
land away from the spawn plaza, and the planner drops any that would run
into one of the chunk's trees or an earlier boulder; the generator also
drops those touching a structure's clearing.

Ground decorations on flat land are planned by `planChunkDecorations`
(`decorations.ts`) in two passes and emitted as blocks by
`generateChunkBlocks`, always fully inside their own chunk so generation
stays per-chunk independent. A cell a tree stands in (trunk, stem or root)
or a boulder rests on is skipped, and two decorations rolling one cell keep
the first.

1. **Scattered kinds** (`TALL_GRASS`, `STONES`, `BUSH`, `BERRY_BUSH`,
   `DEAD_BUSH`, the woodland undergrowth `FERN` and `MUSHROOM`, and the
   autumn forest's `PUMPKIN`s), one at
   a time in `DECORATION_ORDER` with per-biome `[min, max]` counts in
   `BIOME_DECORATION_COUNTS` (`decoration-counts.ts`). Each kind's hashes
   are salted by its `DECORATION_SALT_INDEX` — its place in the order
   from when the flowers were scattered among them (indices 1 and 5–9 are
   retired) — so every tuft, stone and bush stays where it always was; a
   new scattered kind takes the next unused index (`PUMPKIN` took 13, so
   the next is 14) and goes at the end of `DECORATION_ORDER`.
2. **Flower patches** (`flower-patches.ts`, `flower-patch-plan.ts`): each
   biome's `BIOME_FLOWER_PATCHES` roll (or `null` — water, beaches,
   deserts) gives how many patches a chunk grows, how many flowers make a
   patch and which flowers a patch may be, by weight. `planFlowerPatches`
   (pure, from its own `FLOWER_PATCH_SEED_OFFSET` stream) makes each patch
   *one species*, centred `FLOWER_PATCH_RADIUS` (2) in from the chunk edges
   with its flowers clumped towards the centre (a triangular offset), so a
   meadow is drifts of daisies beside a bed of poppies rather than every
   colour at once. The client keeps a patch one colour too: a many-looked
   flower's look is picked per *region*, not per cell (see `voxel-blocks`,
   `look-regions.ts`). `listBiomesGrowingFlower` feeds the wiki's Flowers
   row.

Meadows of grass and flowers — wildflowers, daisies, dandelions, tulips,
poppies, cornflowers and the odd rose, sunflower or lavender — on the
plains, tulips, lavender and lilies in the cherry groves, sparser
undergrowth with bluebells, lilies, ferns and mushrooms in forests, orchids
and ferns carpeting the jungle, sunflowers and poppies on the savanna,
nightshade and toadstools in the dead forest, pumpkins, mushrooms and the
last asters (cornflowers), goldenrod (dandelions) and sunflowers of the
year in the autumn forest, edelweiss in the tundra,
taiga and on the mountain tops, dead bushes in deserts, savannas and
tundra, loose stones on shores and mountains; berry bushes — the first
food — grow wherever bushes do, rarer than plain ones. The spawn plaza
stays flat grass with nothing on it whatever the climate.

Structures (goblin camps, wizard totems — `biomes/structures.ts`,
`structure-chances.ts`, `structure-spacing.ts`, `planChunkStructures`) are
rolled at most one per flat chunk, anchored their `clear_radius` in from
the chunk edges, and emitted first by `generateChunkBlocks` (then trees,
boulders and decorations); trees with any ground cell in a structure's
clearing, boulders touching it and decorations inside it are dropped, while
their planners keep rolling exactly as before so nothing else moves. A
rolled structure is only built if it stands
`STRUCTURE_MIN_CHUNK_DISTANCE` chunks clear of every other candidate and
outside the structure's `spawn_exclusion_chunk_radius` around spawn. See
`world-structures`.

Changing the climate table or thresholds changes which biome an
*ungenerated* chunk of an existing world gets (heights, and so cliffs, are
untouched, so the seams are only cosmetic); generated chunks are persisted
and keep what they have. Changing a noise octave (a period, an amplitude
or `BIOME_NOISE_SCALE`) moves heights too, so an existing world's
unexplored chunks would no longer meet its generated ones: regenerate the
world (delete it from Manage Worlds, see the `worlds-and-admin` skill)
after such a change.

### Adding a biome

1. Add the id to `BIOME_IDS` and its definition to `BIOME_DEFINITIONS`
   (surface / topsoil terrain types, water flag, tree roll — weighted
   kinds; add a tree kind module under `tree-shapes/kinds/` if none fits)
   and its rows to `BIOME_DECORATION_COUNTS` and `BIOME_BOULDER_ROLLS`.
2. Route to it: a cell of `CLIMATE_LAND_BIOMES`, or a new branch of the
   level- or spookiness-derived cases in `chunkBiome`; a new field is a
   function in `noise-fields.ts` (its own seed offset and octaves in
   `constants.ts`) and a band function in `climate.ts`.
3. A new surface terrain type needs `TERRAIN_TYPES`, a recipe in the
   client's `pixel-textures.ts` and a swatch in `terrain-colors.ts` —
   appended last — and its place in the client's other per-type tables: how
   it wets (`terrain-weather-shading.ts`), the light it throws back
   (`hemisphere-light.ts`), its footsteps (`footstep-surfaces.ts`) and the
   birds that land on it (`bird-kinds/`).
4. `BiomesTerrainGenerator.test.ts` requires every biome to appear within
   a hundred chunks of spawn, every wooded biome to grow its trees, every
   tree kind and variant to grow somewhere, and every boulder kind to be
   laid; the wiki lists the biomes, tree kinds, tree shapes and boulders
   from the registries.

### Adding a tree variant

Add an entry (unique `id`, `display_name`, `weight`, `trunk_height`,
`shape`) to its kind's module in `tree-shapes/kinds/`. A new *form* is a
member of the `TreeShape` union, a builder in `tree-shapes/shapes/` (draw
through the builder, keep wood in grounded columns, report an honest
`reach` of at most `TREE_MAX_REACH`) and an entry in `tree-blocks.ts`'s
`TREE_SHAPE_BUILDERS`. A new *kind* is a module plus a `TREE_KINDS` entry,
a log and a leaf block, and a place in some biome's `kinds`.

## Smooth ground and water (`heightfield`, `biome_v2`)

### The heightfield tile

A `heightfield` definition (`Terrain.ts`, helpers in `heightfield/`) is a
chunk's ground as a height at every block-lattice vertex of its footprint,
bilinear in between, stored row-major (rows along z) with a one-vertex
**apron** beyond each edge — `(width + 3) × (length + 3)` heights, rounded to
`HEIGHTFIELD_HEIGHT_DECIMALS` (2) — so the renderer can shade border
vertices from both sides. `origin[1]` is the lowest footprint height.
Neighbouring tiles sample one height function, so they share their border
vertices exactly: no seams, no steps, no cliff faces to seal. Because the
vertices sit on the lattice, the ground over any block column is one
bilinear patch, which peaks at the corners of any rectangle inside it — so
`maxTerrainHeightUnderFootprint`'s lattice-line sampling stays exact (see
`movement-physics`).

`water: { level, frozen } | null` is the water standing over the tile:
wherever the ground dips under `level` there is open water
(`heightfieldWaterLevelAt`, `TerrainHeightIndex.sampleWater`), shallow
where it barely dips, deep where it falls away; frozen water is instead
ice at `level` that bodies stand on (`heightfieldSurfaceHeightAt` returns
the higher of ground and ice). Where tiles meet, the highest ground wins,
so the edge of an ice sheet holds a body up. `water.frozen_exceptions`
(optional) lists the footprint columns (`j × width + i`) whose water is
the other way from `frozen` — floes of ice on open water, open leads
through an ice sheet (`heightfieldCellWaterFrozen`; at a point,
`heightfieldWaterFrozenAt`, which counts a point on the edge between
columns as ice if either side is, so a floe's edge holds a body up like a
frozen tile's and the footprint's lattice-line sampling stays exact).

Each block column has a material (`heightfieldCellTerrainType`): within
`HEIGHTFIELD_SHORE_BAND` (0.3) of the water — and on the bed — the shore's
(`SAND`, or `GRAVEL` in the cold), bare `STONE` where it rises more than
`HEIGHTFIELD_ROCK_CELL_MIN_RISE` across, else the column's surface
(`heightfieldCellSurface`): the tile's own `terrain_type`, or a
`surface_patches` entry's (`{ terrain_type, cells }`, optional — a
neighbouring biome's ground straggling over the border), whose shore is
its own (gravel under a snow patch on a sandy tile). `terrainSurfaceTypeAt`
reports it per point (and `ICE` over frozen water), so mobs'
`spawn_terrain`, tilling and the map see what the player sees. Both lists
are read through masks cached per list (`WeakMap`), and a tile without
them costs nothing extra; old rows without them parse unchanged. `heightfieldRestingCellY` is where something set down on a
column rests: the cell holding its lowest ground, if the column rises no
more than `HEIGHTFIELD_LEVEL_CELL_MAX_RISE` (0.5) and is not under water.

### `biome_v2` (`biomes/smooth/`)

The same climates, biomes, trees, boulders, decorations and structures as
`biome_v1`, on smooth ground — a pure function of the seed and a world
point (`natural-height.ts`, `unbuilt-ground.ts`):

- **Broad shape**: `biome_v1`'s elevation field read continuously
  (`continuousElevationLevel`) rather than cut into levels, sampled half a
  chunk off so each chunk's centre stands at its `biome_v1` level — its
  biome (chosen per chunk, `climate.ts`) fits its ground. Below level 0 the
  sea bed falls away (`OCEAN_FLOOR_SLOPE`, `OCEAN_FLOOR_CURVE`): a band of
  wading shallows along every coast, then water ~6 blocks deep.
- **Hills** (`hills.ts`): `HILL_OCTAVES` (52 / 23 blocks, crests up to
  ~10 blocks high), each octave on its own rotated axes and pushed towards
  its extremes (`HILL_CONTRAST`, a smoothstep) so crests round off and
  valleys flatten; the valleys dip only `HILL_VALLEY_DEPTH` as deep as the
  crests rise (`valleyShallowed`, a smooth quadratic — no crease), so a
  lowland valley can hold a lake but the mountains don't fill with them.
  A slow `hilliness` field (`HILLINESS_OCTAVES`, 230 / 90 blocks) cuts the
  land into hill country and gentler lowland, which keeps `HILLINESS_MIN`
  of the height; the hills fade out over the lowest land (up to
  `HILLS_FULL_LEVEL`) so coasts stay gentle, and over the mountains rise to
  `MOUNTAIN_HILL_SCALE` whatever the hilliness. `naturalGroundHeight`'s
  `hill_scale` (0 lays them flat) is how castles stand on level ground.
- **Detail**: fine rolling `GROUND_DETAIL_OCTAVES` (19 / 7 blocks) on
  rotated axes, fading to `SHORE_DETAIL_FRACTION` at the shore, and crags
  over the mountains (`MOUNTAIN_RIDGE_*`): ridged fractal noise, two
  octaves summed then folded softly (`softAbs`) so a crest is a rounded
  ridge that branches into ranges.
- **Water**: every tile carries `{ level: SEA_LEVEL (-0.3), frozen }`, so
  any hollow below the sea level — the seas, and lakes inland — fills;
  `isSmoothBiomeWaterFrozen` freezes it in the cold climate (the frozen sea
  and stony shores always, land everywhere but the autumnal fringe).
- **Spawn plaza and starting lands** (the plaza — `SPAWN_PLAZA_CHUNK_RADIUS`
  4, shared with biome_v1 and hills_v1 — is the spawn town's ground, see
  `villages-and-quests`, which on this generator sprawls on past it over the
  starting lands): the plaza is level ground at the
  natural height of the land around it, to a whole block and never below
  `SPAWN_PLAZA_MIN_HEIGHT` (`spawnPlazaHeight`, memoized per seed) — a
  terrace among the hills, not a pit — blending out over
  `SPAWN_PLAZA_BLEND`; within
  `STARTING_LAND_RADIUS` of it the ground is raised out of any sea (rolling
  gently, `STARTING_LAND_ROLL`) and sloped back down over
  `STARTING_LAND_FADE`, and the sea and shore chunks there take their
  climate's inland biome (`smoothChunkBiome`, via `chunkLandBiome`) — no
  world starts its players on a speck of an island.
- **Structures**: a camp or totem is raised on a chunk whose unbuilt ground
  is dry and falls at most `FIXED_STRUCTURE_MAX_RISE` (`structure-ground.ts`,
  memoized extents); its whole clearing is then levelled to the whole block
  at its anchor, sloping back over `STRUCTURE_LEVEL_BLEND`
  (`levelled-clearings.ts`) — every tile levels its vertices, apron too, by
  the structures of its 3 × 3 chunk neighbourhood, so borders still agree.
  A castle sees each chunk from its lowest ground to its highest and its
  plinth makes up the difference — judged on the ground without its hills
  (`chunkUnbuiltGroundExtent(..., hills = false)`), and the hills give way
  to it in turn (`castle-hills.ts`: flat across its footprint and
  `CASTLE_HILL_MARGIN` beyond, rising back over `CASTLE_HILL_FADE`; every
  tile asks `castlesAround` for its 3 × 3 neighbourhood's castles), so hill
  country doesn't leave a castle unbuildable or its walls buried.
- **Village ground**: a village (and the town) is not levelled but follows
  its land — a flat pad under each building, slopes of at most half a block
  a cell between; how it is worked out is the `villages-and-quests` skill's
  "Elevation". Here, the hills under it only partly give way
  (`village-hills.ts`, `VILLAGE_HILL_SCALE`, back to all of themselves
  `VILLAGE_HILL_FADE` past its footprint), every vertex on its footprint
  takes the village's own height, blending into the land over
  `VILLAGE_LEVEL_BLEND` beyond (`village-levelling.ts`, `villagesAround` the
  tile's 3 × 3 neighbourhood), its cobbles, gravel and dirt are laid over the
  surface patches (`village-surfaces.ts`), and `village-land.ts` says which land may
  hold one. No wild tree grows on the ground it built on: the trees there are
  its own decor, built from the same `tree-shapes` variants. On the town's part of the plaza only the square is sure to be
  dead level.
- **Tile** (`chunk-tile.ts`, `describeSmoothBiomeChunkTile`, memoized): the
  heights, the water and the biome's surface (`smoothBiomeSurfaceType` in
  `biome.ts`: the sea bed is sand, land rising from a frozen sea snow),
  with its border mix.
- **Soft biome borders** (`biome-blend.ts`, `smoothBiomeColumnMix`): a
  biome is still chosen per chunk, but each block column takes its surface
  from the chunk of its 3 × 3 neighbourhood that a warped copy of its
  centre lands in — value noise on axes turned off the lattice
  (`BIOME_BLEND_WARP_OCTAVES`, each amplitude the most it moves a column)
  plus per-column jitter (`BIOME_BLEND_JITTER`) — so neighbouring biomes
  interleave in tongues, islands and speckles: about 40 % of the columns
  beside a border take the other side's surface, fading to under 10 %
  four blocks in (the reach stays under a chunk, 10 blocks). The water's ice follows its own wilder warp
  (`ICE_FLOE_WARP_OCTAVES`, `ICE_FLOE_JITTER`), so a frozen sea breaks up
  into floes and leads where it meets open water; exceptions are listed
  only for wet columns. A chunk whose whole neighbourhood agrees carries
  neither list, and the spawn plaza's chunks keep their grass (it may
  straggle out of them). Blocks are untouched — trees, decorations and
  structures still follow the chunk's biome. `biome-blend.test.ts` holds
  the reach, the fade, the floes and leads; the wiki quotes the reach.

**The ground abstraction** (`biomes/chunk-ground.ts`). The planners roll
the same hashes whatever the ground; an `IBiomeChunkGround` only gives the
chunk's `biome`, the cell something rests in on each column
(`restingCellY`, null where nothing may stand) and which cells are wholly
sunk in a slope (`isCellBuried` — a canopy brushing a hillside is dropped).
`biome_v1` passes `terracedBiomeChunkGround` (flat chunks only, all at the
level; its output is byte-for-byte what it always was) and
`terracedBiomeStructureGround`; `biome_v2` passes `smoothBiomeChunkGround` /
`smoothBiomeStructureGround`, and `generateBiomeChunkBlocks`
(`chunk-blocks.ts`) lays both worlds' blocks. A tree or boulder rests in the
cell of its lowest foot (skipped where its feet differ by more than a cell),
each decoration in its own column's cell.

Changing any of this tuning moves the ground of every ungenerated chunk:
regenerate a world (Manage Worlds) rather than extend it, as for
`biome_v1`. `SmoothBiomesTerrainGenerator.test.ts` holds the seamless
borders, the dry plaza and starting lands, shallow, deep and frozen water,
levelled clearings, and that nothing grown floats or stands in the water.
The border blend's tuning is the exception: it moves no height, so a
retune only changes the materials and ice of chunks not yet generated —
their borders with already-generated chunks stay cosmetic, never a seam.

### Rendering (`apps/lorahworld-client/src/game/world/`)

- `terrain/heightfield/`: `buildHeightfieldGeometry` (pure) draws each
  column as a quad of its own four vertices, grouped by material, with
  normals by central differences over the whole grid (apron included), so
  the light runs on across borders. Tiles are drawn merged by region (see
  "Rendering" under "Streaming and render distance").
- `water/`: `buildWaterGeometries` (pure) lays a flat grid at the water level
  over every wet column, each vertex carrying its depth (negative up the
  beach), as up to two sheets sharing the grid — the open water and the
  ice, split column by column (floes and leads). `water-shader.ts` is the WebGL material, one shared by every
  water mesh: turquoise shallows to dark blue depths (more opaque the
  deeper), the swell of `water-waves.ts` (whose GLSL is written from the
  same constants the splashes read) dying down in the shallows, a sun sheen
  with twinkling sparkles and a fresnel sky reflection, surf breaking along
  the waterline and ripple rings (`water-ripples.ts`), all snapped to the
  16-texel pixel grid, lit from `atmosphere/scene-lighting.ts` (which
  `WorldAtmosphere` writes each frame) and fogged like the scene. Frozen
  water is a glossy ice sheet. `WaterEffects` (mounted once in the scene)
  steps the shader's clock and lighting, tracks every body's splashes
  (`splashes.ts`: a plunge, or a wade every few steps), throws up spray
  (`splash-particles.ts`, an instanced pool of foam cubes), pushes ripples,
  plays `splash` / `wade` for the player's own (see `client-audio`) and sets
  `useUnderwaterStore` for the HUD's `UnderwaterOverlay`.
- Rain on the water and the ground (`water/`): while it rains the water
  shader rings with raindrops (`rain-rings.ts`): the surface is cut into
  `RAIN_RING_CELL` squares on two grids offset by half a cell, each rolling
  once every `RAIN_RING_PERIOD` on its own beat whether a drop lands and
  where — a thin pixel ring of foam spreads from there and fades, always
  inside its cell — at the chance `rainRingDensity(precipitation, snow)`
  that `WaterEffects` writes into the `uRain` uniform (0 when dry or
  snowing, more in a storm; the GLSL early-outs at 0), fading out toward
  `RAIN_RING_FADE_DISTANCE` from the camera. Procedural and deterministic,
  so it costs nothing per drop; `rainRingFoam` is the same pattern in
  TypeScript for the tests. Ground splashes (`rain-splashes.ts`, pure, and
  `RainSplashes.tsx`, mounted by `WaterEffects`, span
  `weather.rainSplashes`): a pool of `RAIN_SPLASH_SLOTS` slots, each on its
  own beat, rolls (from the world seed, slot and cycle — no allocation) a
  drop within `RAIN_SPLASH_RADIUS` of the camera and lands it on the top of
  the column's highest solid block or the terrain (`rainLandingHeight`,
  through `atmosphere/shelter/`'s column lookup and `terrainOnlySampler()`;
  none where it falls into open water, which rings instead), then shows a
  little crown of spray for `RAIN_SPLASH_LIFE`. One instanced mesh with the
  droplets' material settings (so their program), hidden while dry,
  snowing, `sheltered` or under water (`rainSplashChance`).
- `blocks/block-ground-lift.ts`: ground cover (plants, crops, tilled soil,
  carpets) is drawn lifted to the terrain's height at its cell's centre
  when the ground runs through its cell — drawing only, the cell is
  unchanged.
- The overhead map paints each column's material by height and the water
  from shallow to deep (`hud/map/overhead-terrain-painters.ts`).

For wading, sinking and drowning see `movement-physics` and
`combat-and-mobs`.

## Streaming and render distance

Two unicast paths (server files in `packages/lorahworld-game-server/src/game-loop/`):

1. The server pushes the `chunk_render_distance` square around a player when they join or gain a position (spawn, respawn), and on every chunk border cross only the chunks entering that square — the square around the new chunk minus the one around the chunk they stood in before the tick (`gatherChunksAroundPlayer`'s `previous_chunk`; `gather-players-who-changed-chunks.ts`, `load-user-chunk.ts`, `broadcast-terrain-data.ts`, `stream-terrain.ts`). Re-sending the whole 11 × 11 square on every crossing cost 10-30 ms of the tick and a 100-750 KB payload the client mostly dropped (see `server-performance`). Payloads go to the player's own room; one `TerrainMap` per tick so a chunk is generated once. Generation itself happens ahead of time where it can: with spare tick time (a tick under `PRELOAD_TICK_DEADLINE_MS`, at most `DEFAULT_CHUNK_PRELOAD_BUDGET_MS` = 3 ms of it) `game-loop/preload-chunks.ts` generates the missing chunks out to each player's view + 1 — the push radius, or their client's render distance when its queries reach further (`TerrainQueryQueue.queryRadius`) — nearest ring first, a chunk at a time, resuming next tick in the ring it ran out of budget in. So the column a crossing brings into range usually exists already and the crossing tick only gathers and posts it. Preloaded chunks are ordinary generated chunks (persisted through `onChunkGenerated`). On in the game loop (`GameLoop`'s `chunkPreloadBudgetMs`), off in `gameTick` unless `chunk_preload_budget_ms` is passed, so tests count generated chunks exactly.
2. The client's `providers/TerrainProvider.tsx` queries (`queryTerrain`, clamped to `client_max_render_distance`; admins may query anywhere) whatever its possibly larger render distance still needs — `lib/ChunkStreaming.ts` computes the missing ranges, skipping chunks already held and the ones the server is about to push for this crossing (the push square minus the square around the previous chunk, so a chunk missing anywhere else — a push that never arrived — is queried). Eviction keeps at least the push radius + 2, so chunks pushed earlier stay held. The server does not answer a query in the tick it arrives (a whole square at render distance 14 was 720 chunks and a 150-370 ms tick): `game-loop/terrain-queries/` keeps what each player is owed (`TerrainQueryQueue` — merged with later queries, each chunk owed once, nearest first, at most `maxChunksPerTerrainQuery`, which grows with the cap) and `answerTerrainQueries` sends `DEFAULT_TERRAIN_QUERY_BUDGET_MS` (4 ms) of it per tick in payloads of at most `MAX_CHUNKS_PER_TERRAIN_PAYLOAD`, generating misses one at a time inside the budget and always sending at least one chunk a tick; players take turns. A non-admin's owed chunk that has fallen out of the cap around where they now stand is dropped (as is everything owed to one with no position), and leaving the world forgets them. The queue lives in `GameLoop` (`terrainQueryBudgetMs`); a lone `gameTick` makes a fresh one and answers everything at once, as tests expect.

Payloads are packed in the world worker (`PostMessageGameTickStateBroadcaster.terrainLoaded`, see `packed-terrain-payload/` above), their buffers transferred to the main thread rather than copied, and wrapped as Buffers over the same memory before `WorldHandle` emits them (`world/socket-binary.ts`): the server's Socket.IO engine (`@socket.io/bun-engine`) sends only Buffers as binary and stringifies any other typed array into a text frame, which the browser's decoder rejects as a parse error. The client unpacks in `useHandleTerrainLoadedEvent` (and still accepts an older server's plain `onLoadTerrain` event).

Client state: `game/stores/useTerrainStore.ts` marks covered chunks loaded (re-streamed payloads are dropped — and mark nothing, so the server's push past a larger render distance, all chunks already held, leaves the store as it was; loaded chunks stay current through live block events) and evicts chunks beyond render distance + a buffer (un-marking them so re-approach accepts a fresh payload). `game/world-session/evict-loaded-chunks.ts` is that eviction (`EVICTION_BUFFER_CHUNKS`): blocks go a chunk record at a time (see `voxel-blocks`), terrain pieces a renderer *region* at a time — a piece stays while its region (by origin) touches the keep square, so the trailing edge of a walk or sprint drops whole regions rather than shaving a column off each and re-merging it four times. `providers/TerrainProvider.tsx` runs it at the next idle moment (`lib/scheduleIdleTask.ts`'s coalescer, around wherever the player is by then) rather than in the border crossing's own beat. The render distance is a game-menu slider persisted in `game/stores/useRenderDistanceStore.ts`, bounded by the public config's `client_max_render_distance`. `game/physics/PhysicsEngineProvider.tsx` keeps the prediction's world collision up to date incrementally (`game/physics/client-world-collision.ts`, see `movement-physics`), at most once per animation frame; the terrain-only sampler (`world/terrain/terrain-only-sampler.ts`) syncs its height index the same way (`synced-terrain-index.ts`: pieces that came are added, pieces that went removed). What a crossing costs the client is the sprint streaming suite's (see `client-performance`).

Rendering (`game/world/terrain/`): terrain is drawn by region — `TERRAIN_REGION_CHUNKS` (4) chunks a side, a piece belonging to the region its origin lies in (`regions/terrain-regions.ts`) — not by piece, so a render distance's draw calls grow with its regions rather than its chunks (404 → 130 draw calls for the same view at render distance 14). `regions/piece-geometry.ts` (pure) gives every kind of piece one geometry shape — a heightfield tile's columns, or one planar quad for a flat tile, ramp or cliff face, with world-space UVs — built once per definition (a `WeakMap`; definitions are immutable in the store); `regions/merge-geometry.ts` concatenates a region's pieces with one index group per material, and its tiles' water into one open-water geometry and one ice sheet; `regions/region-geometry.ts` puts a region together (its ground, open water and ice, each with its bounding sphere) as plain typed arrays. All of it is pure and free of three.js, because it runs in the terrain worker (`regions/region-geometry.worker.ts`, driven by `regions/region-geometry-builder.ts`; the worker keeps each region's built pieces by handle, `regions/region-piece-sync.ts`, so a rebuild sends only the new pieces' definitions) — inline only where there is no worker (span `terrain.mergeRegion`). `regions/TerrainRegionMesh.tsx` mounts the meshes (`regions/region-meshes.ts` wraps the arrays without copying, span `terrain.applyRegion`), rebuilding only when its piece list changes — and not in the commit that changed it: the region asks `regions/region-rebuild-queue.ts` and keeps drawing its last meshes until `TerrainRenderer`'s frame loop gets to it, nearest the camera first (with the worker every waiting region is posted at once, nearest first, and the queue counts it until its meshes are back; inline, `REGION_REBUILD_BUDGET_MS` (4) of merging a frame, at least one region; `REGION_REBUILD_LOADING_BUDGET_MS` (16) while the loading screen still covers the view, which waits for the queue to drain — see `client-performance`), so a crossing's column of regions — and the several payloads it arrives in — is merged once each. `TerrainRenderer.tsx` groups the store's pieces by region (plus the debug grid over flat tiles). Materials are shared, one per terrain type and kind (`terrain-materials.ts`: sunlit surfaces, the darker double-sided cliff faces, the ice); colours in `terrain-colors.ts`. Every terrain material is patched for the weather when it is created (`terrain-weather-shading.ts`, GLSL in `terrain-weather-glsl.ts`): `onBeforeCompile` with identical code and one `customProgramCacheKey` (`terrain-weather-v1`), so the materials keep sharing programs and the warm-up's terrain quads compile them. The patch reads one uniform object shared by every terrain material (`terrainWeatherUniforms`, written each frame by `atmosphere/weather/TerrainWeatherDriver.tsx`); only `uWeatherWetResponse` is per material (`TERRAIN_WET_RESPONSE`: 0 for snow and ice). Cloud shadows sample the cloud field (linear, `textures/cloud-field-texture.ts`) straight under the clouds overhead and dim only the directional light, inside three's light loop (`shadedLightsFragmentBegin`: three's own `lights_fragment_begin` with one line added after `getDirectionalLightInfo`, so shadow maps still compose with it); wetness darkens the albedo, lowers the roughness and, on level ground, pools into puddles on the 16-texel grid that mix toward the sky at glancing angles. `terrain-weather-shading.test.ts` checks every anchor still exists in three's standard shader.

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
`MAX_OVERHEAD_RASTER_SIDE_PX`. Each surface piece's pixels depend only on
the piece, so `overhead-terrain-tiles.ts` paints them once per definition and
blits them into the raster (through 32-bit views) — re-rasterizing a render
distance 14 square on every crossing went from ~100 ms of painting to the new
column's tiles and a copy; a piece off the raster's pixel grid (a coarsened
map) is painted directly, and the output is the same byte for byte.
`useOverheadTerrainRaster.ts` caches one
raster per terrain-map snapshot (the store replaces the map object on every
change), shared by both views, and rebuilds it at the next idle moment
(`scheduleIdleTask`) — the old raster stays up meanwhile, and the burst of
map changes a chunk border crossing makes costs one rebuild, not one per
change inside the streaming commit. `map-view.ts` is the viewport math (where the
raster and world points land on a player-centred canvas, `fitWorldSpan` for
the full-screen fit, the camera-yaw marker rotation), and
`OverheadTerrainCanvas.tsx` blits the raster to a canvas, redrawing at most
once per animation frame as the player moves or turns or the blocks change.
On top it marks every open dungeon rift among the loaded blocks
(`map-dungeon-rifts.ts`, pure: one marker per rift, its `DUNGEON_PORTAL`
cells grouped by destination; `draw-map-dungeon-rifts.ts` caches the list
per block-map snapshot under the `map.rifts` span and draws a crimson rift
in a rift-stone rim, a rift beyond the canvas pinned fainter to its rim by
`pinnedMapPixel` — see `dungeons`). A new terrain type needs nothing here
beyond its `terrain-colors.ts` swatch.

## Textures (`apps/lorahworld-client/src/game/world/textures/`)

No texture assets: every surface is a pixel-art *recipe*
(`ISurfaceTextureRecipe`: base colour, noise contrast, flecks, cracks, bark
stripes, horizontal strata, growth rings, masonry, scattered motifs and a
softness — the cube blocks' own recipes, per face where a block's top
differs from its sides, are in `block-face-textures.ts`, which spreads in
every tree's log from `log-face-textures.ts` and canopy from
`leaf-face-textures.ts`) rendered deterministically into an RGBA buffer by
tileable value noise — pure, DOM-free, unit tested. `pixel-textures.ts` is
a barrel over `pixel-textures/`: the image and its colour helpers
(`pixel-image.ts`), the noise (`surface-noise.ts`), the recipe
(`surface-recipe.ts`), its renderer (`render-surface-texture.ts`), the
ground's recipes (`terrain-texture-recipes.ts`) and the plant and
decoration sprites (`ground-decoration-sprites.ts`, `stone-axe-sprite.ts`).

**The look is soft and warm** (a spring meadow's yellow-green, honeyed
earth, cream sand, lavender-grey rock — Stardew rather than speckle).
Three things keep it that way, and a new recipe should lean on them rather
than on high contrast: flecks are blended only `FLECK_BLEND` (0.55) of the
way to their colour; little hand-drawn **motifs** (`surface-motifs.ts`:
`GRASS_TUFT`, `GRASS_BLADES`, `MEADOW_FLOWER`, `PEBBLE`, `FALLEN_LEAF`,
`DRIFT` — rows of keys, `c` the motif's colour, `a` its accent) are
scattered on a jittered grid, one candidate per `cell` kept with the
layer's `chance`, so tufts, pebbles and fallen leaves spread evenly without
clumping and tile at the edge; and every texture ends with a
**softening pass** (`surface-softening.ts`): each pixel drawn
`softness` (default `DEFAULT_SURFACE_SOFTNESS`, 0.5) of the way towards a
wrapping 3×3 Gaussian blur of its neighbours. The `fieldstones` layer's optional
`relief` is how rounded its stones stand: 1 by default, less for the
cobblestone paving, worn flat. The texels stay crisp squares
on screen; the colours between them soften. `pixel-textures.test.ts`
measures the ground's harshness (the mean colour step between neighbouring
pixels) and holds every terrain type under a bound and below its own
recipe drawn crisp — the old speckled ground stepped 6–15 levels, the
softened one under 6.5.

`texture-factory.ts` wraps buffers in cached three.js `DataTexture`s
(nearest-neighbour magnification). Everything is authored at
`PIXELS_PER_WORLD_UNIT` (16); terrain tiles span `TERRAIN_TEXTURE_WORLD_SPAN`
(8 units — at 4 the motifs, a meadow flower above all, lined up in rows
down a slope) and are mapped in world space by `TerrainRenderer` (surfaces
from above, cliff faces from the side by world height) so patterns run
seamlessly across tiles; cube block faces are 1-unit cuts of the same
recipes. Cliff faces show the exposed geological layer's texture darkened
by `CLIFF_FACE_TINT`. A recipe's base colour is its terrain type's swatch
in `terrain-colors.ts` (the overhead map paints with it) and a block's in
`block-colors.ts` — change both together. Plant sprites and the stones icon
are palette-row sprites; `scripts/render-item-icons.ts` writes them to
`public/items` so hotbar icons match in-world sprites (it re-encodes every
icon: keep only the files whose pixels changed).

## Test worlds (`packages/lorahworld-common/src/TestWorlds/`)

Deterministic fixture worlds for e2e gameplay tests: each pairs a fixed world
id with a seed-independent generator laying out an exact scene, declared
`mob_spawning: "no-mobs"` (not even an animal wanders in), `mob_despawning: "never"` (hand-placed mobs stay
where a test left them) and `movement_friction` (kept at
`DEFAULT_WORLD_MOVEMENT_FRICTION` so a retune of the shipped feel never shifts
a fixture's coordinates; a server booted into a test world takes it as the
world's friction). `test-flat` (endless flat grass) and
`test-bridge` (flat grass split by a north-south stone trench crossed by a
one-block-wide stone walkway — crossing dry-shod requires block collision;
`bridgeTestWorldLayout(chunk_size)` gives tests the geometry) and
`test-parkour` (flat grass with a block parkour course — ledge, wall,
stairs, one-block hallway, tunnel, gap, corner, beam — laid out by
`parkourCourseLayout()`; see `movement-physics`) and `test-farm` (flat
grass with wheat at every growth stage beside bare tilled soil, bee hives at
every fill stage beside a flower bed, and a lone full hive — laid out by
`farmTestWorldLayout()`; see `farming`) and `test-lake` (grassland at
height 1 round spawn, a sandy beach shelving into a lake of open water at 0
that turns six blocks deep, and a stone pier out over the deep water with
its deck a block above the surface — laid out by `lakeTestWorldLayout()`
and `lakeTestWorldGroundHeight`; heightfield tiles, so the water is real
open water; see `movement-physics` and `fishing`). They resolve
through the generator registry but are excluded from `listTerrainGenerators()`;
the wiki documents them separately from `listTestWorldTerrainGenerators()`.

Use one in-process (`packages/lorahworld-game-server/src/tests/test-world-harness.ts`
runs the real loop against them with real movement inputs, as
`TestWorldsE2E.test.ts`, `ParkourE2E.test.ts`, `FarmingE2E.test.ts`, `SwimmingE2E.test.ts` and `GameTickFishing.test.ts` do) or boot a server
into one with `DEFAULT_WORLD_ID=test-bridge` (with `DEFAULT_TERRAIN_GENERATOR`
unset the config loader picks up the fixture's generator). Adding a test
world is one fixture module (world + generator) plus a `registry.ts` entry.

## Adding a terrain generator

1. Implement `IChunkTerrainGenerator` in `ChunkTerrainGenerator/<name>-terrain-generator.ts` with `display_name` / `description`; seal chunk borders with `chunk-border-helpers.ts` (or emit `heightfield` tiles sampled from one height function, which need no sealing — `createHeightfieldTerrain`); keep generation per-chunk independent (trees/decorations must not cross into neighbouring chunks).
2. Register it in `registry.ts` (id must pass `TerrainGeneratorId.ts`'s schema).
3. Add its wiki stats in `apps/lorahworld-client/src/components/docs/terrain-generator-wiki-stats.ts` (quote the generator's own tuning constants).
4. Tests live beside the generator (`*.test.ts`); `GameTickTerrain.test.ts` covers streaming.
