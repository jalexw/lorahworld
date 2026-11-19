---
name: ambient-life
description: Lorahworld's cosmetic ambient life — birds (flocks of songbirds, swallows, crows and gulls wheeling by day, perched birds that hop, peck and scatter when a player comes near, songbird and crow flocks roosting at nests at dusk, bats at night and in caves), fireflies at dusk, butterflies round the flowers, falling autumn leaves and cherry petals, campfire smoke and embers, the spray of the water fountains, and cave dust motes — all client-only, seeded from the world's seed, clock and cells so players together see the same, driven by the shared atmosphere frame, drawn as instanced meshes / point clouds hidden while idle, with throttled per-chunk picks from the loaded blocks. Use when the user mentions birds, flocks, gulls, crows, songbirds, swallows, bats, perched birds, birds scattering, roosting, fireflies, butterflies, falling leaves or petals, campfire smoke or embers, fountain spray, cave dust, ambient life, critters, or making the world feel alive. The bird's nest block itself (registry, generation in trees, appearance) is the `voxel-blocks` / `terrain` skills' business; birdsong is `client-audio`.
---

# Ambient life (`apps/lorahworld-client/src/game/world/birds/`, `world/life/`)

Everything here is cosmetic and client-only: the server knows nothing of a
bird or a firefly. Every effect reads the shared **atmosphere frame**
(`world/atmosphere/atmosphere-frame-instance.ts`, see `worlds-and-admin`)
and never writes it, rolls its dice from `atmosphereFrame.world_seed`, the
smoothed `world_time_ms` and world cells (never `Math.random`), so players
standing together see the same flock wheel overhead, and is drawn as one or
a few `InstancedMesh` / `Points` objects created once, always mounted (the
shader warm-up compiles hidden objects at every pool size — see
`client-performance`) and hidden (`visible = false`) while it has nothing to
show. Per-frame work runs in a stable closure under `measurePerf` and
allocates nothing; nothing re-renders React. Anything picked from the loaded
blocks (flowers, shedding canopies, campfires, nests) is derived once per
chunk record and re-picked on a throttle — on a new block map or after the
camera moves a few units — so streaming costs what came and went, never
what is loaded (`world-session/sprint-streaming/streaming-consumers.ts`
times the ambient life's picks as `life`).

## Birds (`world/birds/`, mounted as `Birds` in `game/scene.tsx`)

`world-cell-rolls.ts` gives each (cell, time slot) its own seed and stream.

- **`bird-kinds/`** — the registry (`BIRD_KIND_IDS`: songbird, swallow,
  crow, gull, bat; one module per kind): its look (colours, body length,
  wingspan, chord, taper, sweep, tail, silhouette), flight tuning (cruise
  speed, wingbeat, amplitude, glide share, dihedral, cruise height, wander
  radius, agility), flock size, weighted `grounds` (a `TerrainType` or
  `"water"`) and the `coastal` / `perches` / `roosts` / `activity` flags;
  `pickBirdKind` chooses one for a spot. Adding a kind is a module and a
  registry entry — its model builds from its look.
- **`bird-conditions.ts`** — `day` (daylight × `WEATHER_BIRD_SHARE`: fog
  0.35, rain and storm 0), `night` (`WEATHER_BAT_SHARE`), `roost` (rising
  over phase 0.38–0.45), `cavern` (bats always, no birds), `hidden` (under
  water, or no clock yet) — read off the clock and weather only, so clients
  agree. `bird-ground.ts`: what a bird is over (open water or the ground's
  material), the height it flies at, whether water is near.
- **`flocks/`** — 5–15 birds per flock, rolled per 64-unit cell per 150 s
  slot with staggered arrivals, thinned (`isFlockOut`) as `day` falls; a
  pure wander path, fixed-step boids (20 Hz, separation / alignment /
  cohesion, the floor sampled 5×/s per bird), formation places that drift
  and turn with the heading, banking, bouts of flapping and gliding, a warm
  start 5 s back. The tracker re-rolls twice a second, keeps the 6 nearest
  flocks, eases their presence and fades them at the edge of view; at dusk
  roosting kinds blend their target into the nearest loaded `BIRD_NEST`
  within `ROOST_SEARCH_RADIUS` (48, `roost/nest-finder.ts`, filtered once per
  chunk record) and a flock settled at home stays home.
- **`perched/`** — 2–5 birds per group, rolled per 14-unit cell per 90 s
  slot, standing on the terrain, floating on water (gulls) or on a block
  column's top (`findBlockPerch`), hopping, pecking and turning (a pure
  stance off the clock); any player in the world within `SCARE_RADIUS` (6,
  `SPRINT_SCARE_RADIUS` 10 at a sprint — `bird-scarers.ts` reads
  `usePlayerMovementsStore`), rain, the slot's end or the perch block
  breaking sends them off in a take-off flight, gone for the rest of the
  slot; they never land at a player's feet.
- **`bats/`** — overworld colonies in 40-unit cells at night, cavern
  colonies in 14-unit cells round the camera, darting on Catmull-Rom paths
  with a flutter.
- **`model/`** — per-kind geometry (body, head, beak or ears, tail, wings
  hinged at the shoulder) and one flat vertex-colour material;
  `BirdShaderWarmup.tsx` draws one bird in the shader warm-up.
  **`render/bird-instances.ts`** turns a pose into body and wing matrices:
  three InstancedMeshes per kind (`MAX_BIRDS_PER_KIND` 128), only the
  written instances uploaded, a kind with none about hidden.
- **`bird-world.ts`** runs the flock, perch and bat trackers and hands every
  pose to one sink (reset on a world swap or a clock jump over 20 s);
  `Birds.tsx` runs it in one `useFrame` (span `birds.frame`).
  **`bird-presence.ts`**'s `birdPresence` holds the per-kind count within
  `BIRD_EARSHOT` (40) and the nearest distance, rewritten every frame, for
  anything that wants to know birds are near.

## The rest of the life (`world/life/`, mounted as `AmbientLife` in `game/scene.tsx`)

- **Shared** (`shared/`): `life-cell-field.ts` (world-fixed cells within a
  radius of the camera, each judged once, re-collected only on entering a
  new cell or when the terrain changes under an unknown one);
  `nearby-chunk-items.ts` (per-chunk-record derivation, only the chunks in
  range); `throttled-selection.ts` (re-pick on a new block map or N units
  moved); `presence-tracker.ts` (picked items fade in and out instead of
  popping); `life-points-buffer.ts` / `life-points-material.ts` /
  `life-points-layer.ts` (point sprites sized in world units, clamped by
  `uMinPixels` / `uMaxPixels`, fogged — additive ones fade by the fog,
  blended ones mix to its colour); `life-sprite-material.ts` (alpha-tested
  double-sided `MeshStandardMaterial`, instance colours attached up front);
  `resting-height.ts` (ground or water at a point, null off the terrain).
- **Fireflies** (`fireflies/`, span `life.fireflies`, cells
  `life.fireflies.cells`): dusk and night under an open sky
  (`isOpenSkyAtmosphere`: the overworld and the tutorial's `fair` skies) (fading in as daylight
  drops 0.4 → 0.12), dry (precipitation under 0.25), no snow, not under
  water; 4-unit cells within 24 judged from their ground
  (`FIREFLY_GROUND_WEIGHTS`: grass 1, autumn grass 0.9, dry grass 0.35),
  ×2.2 within 5 of water (flat ocean tiles too); seeded anchors wandering
  and blinking; at most 192, additive glows (no lights).
- **Butterflies** (`butterflies/`, `life.butterflies`,
  `life.butterflies.select`): about one flower block in five hosts one
  (`BUTTERFLY_HOST_CHANCE`); the nearest 12 within 26, re-picked on a block
  change or 3 units moved, fading over 1.2 s; orbiting and perching on the
  flower head; two wing quads, the left a π − flap turn of the right (no
  mirroring, so the lighting stays right); by day in fair weather, halved
  under heavy overcast, none in rain, snow, a gale, a cavern or under water.
- **Falling leaves** (`falling-leaves/`, `life.leaves`, `life.leaves.select`):
  `falling-foliage-looks.ts` (`FALLING_FOLIAGE_BLOCKS`: maple and aspen
  leaves shed autumn leaves, cherry leaves petals — a new shedding canopy is
  one entry); emitters are the lowest shedding leaf of each column (the
  nearest 96 within 28), 0.06 a second each, up to ×3.5 in a gust; a
  typed-array pool of 256 carried by the wind, landing on the ground or the
  water, lingering 2.5–6 s and shrinking away; cleared on a world swap.
- **Campfire smoke** (`campfire-smoke/`, `life.smoke`, `life.smoke.select`):
  the nearest 4 campfires within 48 (from `selectLoadedCampfireLights`),
  stateless puffs swelling and leaning downwind, embers popping and cooling
  from yellow to red; pale by day, dark and firelit at night, denser in rain.
- **Fountain spray** (`fountain-spray/`, `life.spray`, `life.spray.select`):
  the nearest 6 `FOUNTAIN` blocks within 40 (`fountain-sources.ts`'
  `selectLoadedFountainSources`, each chunk filtered once — the ambience's
  fountain babble picks from it too), one blended `Points` layer of
  stateless drops (`spray-plume.ts`): jet drops thrown up from the top of
  the jet on ballistic arcs (`SPRAY_GRAVITY`, a little downwind), landing in
  the bowl or carrying on to the pool (`jetDropFlight`), drops sliding down
  the eight thin streams spilling over the bowl's lip (`FOUNTAIN_SPILL_STREAMS`), and splashes hopping off the pool, each a round `renderWaterDropSprite` drop kept small on screen;
  sunlit white-blue by day, moonlit blue at night (`sprayShade`); hidden under
  water. Its geometry's heights are `fountain-block-profile.ts`' (see
  `voxel-blocks`).
- **Cave dust** (`cave-dust/`, `life.dust`): 320 world-fixed motes wrapped
  into a 12-unit box round the camera, drifting and glinting, eased in with
  the `cavern` atmosphere.
- Sprites: `textures/life-sprites/` (glows, smoke puff, butterfly wing, leaf
  and petal atlas), pale so colours tint them.

## Adding an effect

1. A pure, seeded module (conditions from the atmosphere frame, positions
   from cells / per-chunk picks and the clock) with tests beside it.
2. One instanced mesh or point layer created once, mounted from `Birds` or
   `AmbientLife`, hidden while idle, written in a `useFrame` under
   `measurePerf("life.<effect>")` without allocating.
3. A pick from the loaded blocks goes through `nearby-chunk-items.ts` /
   `throttled-selection.ts`, and into `life-streaming-consumers.ts` so the
   sprint benchmark times it.
4. A material that can first be drawn mid-game belongs in the shader
   warm-up unless the effect is always mounted.
