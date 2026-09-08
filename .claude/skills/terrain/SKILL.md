---
name: terrain
description: Lorahworld's terrain system — terrain definition schemas and geometry (flat tiles, ramps, cliff faces), the chunk terrain generator registry (flat_v1, hills_v1, the default biome_v1 with biomes, geological cliff layers, trees and ground decorations), TerrainMap and chunk generation/persistence, chunk streaming and the render distance setting, procedural pixel-art textures, and the deterministic TestWorlds fixtures. Use when the user mentions terrain, chunks, a terrain generator, biomes, noise, ramps or cliffs, ground height, render distance, chunk streaming, textures, or a test world.
---

# Terrain

All shared code is under `packages/lorahworld-common/src/Terrain/` (exported
as `@lorahworld/common/Terrain`, `/TerrainMap`, `/TerrainGeometry`,
`/ChunkTerrainGenerator`).

| File | Role |
| --- | --- |
| `Terrain.ts` | Terrain definition schemas: geometry `flat`, `shallow_ramp`, `steep_ramp`, `cliff` (vertical trapezoid faces); terrain types `GRASS`, `OCEAN`, `STONE`, `SAND`, `DIRT`. |
| `TerrainGeometry.ts` | Surface-height / corner math and the ground height sampler (ramps are walkable, cliffs act as walls). |
| `TerrainMap.ts` | In-memory chunk → terrain map. Lazily generates missing chunks (terrain and, when the world's block record is attached, the chunk's generated blocks) and reports them via `onChunkGenerated` for persistence. |
| `TerrainGeneratorId.ts` | Generator ids must satisfy the base64url id schema, which rejects lengths of 4n+1 — hence `biome_v1`, not `biomes_v1`. |
| `ChunkTerrainGenerator/registry.ts` | `DEFAULT_TERRAIN_GENERATOR_ID`, `listTerrainGenerators()` (the player-facing set), `resolveTerrainGenerator()` (also resolves test-world generators). |
| `ChunkTerrainGenerator/IChunkTerrainGenerator.ts` | Generator interface: `display_name` / `description` metadata (read by the wiki), `generateChunkTerrain`, optional `generateChunkBlocks`. |
| `ChunkTerrainGenerator/flat-terrain-generator.ts`, `hills-terrain-generator.ts`, `biomes-terrain-generator.ts` | `flat_v1` (legacy flat world), `hills_v1` (seeded value-noise hills), `biome_v1` (default). |
| `ChunkTerrainGenerator/chunk-border-helpers.ts`, `noise.ts` | Shared border sealing (cliff faces between height levels) and seeded noise / `hashLatticePoint`. |
| `QueryTerrainRequest.ts`, `OnLoadTerrainEvent.ts` | The `queryTerrain` request and `terrainLoaded` payload (chunk terrain + those chunks' blocks + the covered chunk coordinates). |
| `../ChunkCoordinates/` | Chunk coordinate system (chunk y maps to world z). |
| `../LorahworldServerConfig/` | `chunk_size`, `chunk_render_distance`, `client_max_render_distance` defaults. |

The world id seeds generation, so every chunk is deterministic and only ever
generated once. Each world runs the generator stored on its `worlds` row
(falling back to `config.default_terrain_generator`), so existing worlds keep
their generator when the default changes.

## `biome_v1`

Two seeded noise fields decide each chunk: elevation quantizes into height
levels (-2..8; below 0 is ocean) and moisture splits land into desert /
plains / forest. Derived biomes: `ocean`, `beach` (low land bordering ocean,
sand), `desert`, `plains` (grass, rare lone trees), `forest` (grass, 1-2
voxel trees per chunk), `mountains` (level ≥ 5, bare stone). Surfaces are
flat tiles or ramps like `hills_v1`; the border-sealing cliff faces are
split into geological layers — a topsoil band one level deep under the
higher surface (DIRT under grass, SAND under sand, STONE under stone) with
STONE below. Trees and ground decorations (`TALL_GRASS`, the flowers —
`FLOWER`, `ROSE`, `TULIP`, `SUNFLOWER`, `DAISY`, `BLUEBELL` — `STONES`,
`BUSH` and `BERRY_BUSH` on flat land, counts per biome in
`BIOME_DECORATION_COUNTS`, planned by `planChunkDecorations` in
`DECORATION_ORDER` — each kind's hashes are salted by its index there, so new
kinds are appended to keep existing worlds' decorations in place; wildflowers,
daisies, tulips and the odd rose or sunflower grow on the plains, bluebells
in forests, bushes grow on
the plains and in forests, berry bushes — the first food — rarer than plain
ones wherever bushes grow) are emitted as blocks by `generateChunkBlocks`,
always fully inside their own chunk so generation stays per-chunk
independent. The spawn plaza stays flat grass with nothing on it.

## Streaming and render distance

Two unicast paths (server files in `apps/lorahworld-server/src/game-loop/`):

1. The server pushes the `chunk_render_distance` square around a player on join and on every chunk border cross (`gather-players-who-changed-chunks.ts`, `load-user-chunk.ts`, `broadcast-terrain-data.ts`, `post-tick-broadcast.ts`). Payloads go to the player's own room; one `TerrainMap` per tick so a chunk is generated once.
2. The client's `providers/TerrainProvider.tsx` queries (`queryTerrain`, clamped to `client_max_render_distance`; admins may query anywhere) whatever its possibly larger render distance still needs — `lib/ChunkStreaming.ts` computes the missing ranges, skipping chunks already held and the square the server is about to push.

Client state: `game/stores/useTerrainStore.ts` marks covered chunks loaded (re-streamed payloads are dropped; loaded chunks stay current through live block events) and evicts chunks beyond render distance + a buffer (un-marking them so re-approach accepts a fresh payload). The render distance is a game-menu slider persisted in `game/stores/useRenderDistanceStore.ts`, bounded by the public config's `client_max_render_distance`. `game/physics/PhysicsEngineProvider.tsx` coalesces ground-sampler rebuilds to one per animation frame.

Rendering: `game/world/terrain/TerrainRenderer.tsx` + `TerrainQuadMesh.tsx`, colours in `terrain-colors.ts`.

## Textures (`apps/lorahworld-client/src/game/world/textures/`)

No texture assets: every surface is a pixel-art *recipe* in
`pixel-textures.ts` (base colour, noise contrast, flecks, cracks, bark
stripes) rendered deterministically into an RGBA buffer by tileable value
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

1. Implement `IChunkTerrainGenerator` in `ChunkTerrainGenerator/<name>-terrain-generator.ts` with `display_name` / `description`; seal chunk borders with `chunk-border-helpers.ts`; keep generation per-chunk independent (trees/decorations must not cross into neighbouring chunks).
2. Register it in `registry.ts` (id must pass `TerrainGeneratorId.ts`'s schema).
3. Add its wiki stats in `apps/lorahworld-client/src/components/docs/terrain-generator-wiki-stats.ts` (quote the generator's own tuning constants).
4. Tests live beside the generator (`*.test.ts`); `GameTickTerrain.test.ts` covers streaming.
