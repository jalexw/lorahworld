---
name: client-performance
description: Lorahworld's client frame profiler — frame pacing and dropped-frame attribution (the R3F loop's own work, renderer draw calls and shader compiles, per-socket-event handler and React commit time, instrumented spans, browser Long Animation Frames, GPU timer queries), the F3 performance overlay, the debug handle's performance report, adding a span, the resolution the canvas draws at (the Resolution setting, the Auto resolution that follows the frame rate, the pixel ratio cap, MSAA only below 2×, the opaque WebGL context), the screen-space bloom pass and its takeover of the frame's render, the contact (blob) shadows under characters and mobs, the terrain worker that builds and merges terrain regions off the main thread, the lobby's prefetch of the game's code, the known causes of hitches (per-tick re-renders, shader compiles, chunk border crossings), the sprint streaming benchmark and suite (`bun run perf:sprint`) and the headless sprint profile (`bun run profile:sprint`). Use when the user mentions frame drops, stutter, hitches, jank, FPS, frame time, performance, profiling, resolution, pixel ratio, devicePixelRatio, dpr, antialiasing or MSAA, bloom, glow, post-processing, a render pass, contact or blob shadows, graphics settings, web workers, the terrain worker, slow joining or load time, the performance overlay or F3, a performance report, shader compiles, lag while walking or sprinting, chunk streaming on the client, or making something cheaper per frame.
---

# Client performance (`apps/lorahworld-client/src/game/perf/`)

The client always records frame pacing and what ran during every dropped
frame, so when a hitch happens the evidence already exists. Recording costs
a few `performance.now()` calls per frame and allocates nothing per frame
(frame history lives in typed arrays).

## Reading it

- **F3** (or the game menu's "Performance Overlay") toggles the overlay
  (`game/hud/perf/PerfOverlay.tsx`): fps and frame-time percentiles, a
  frame-time graph (red = dropped), last-second averages of the R3F loop's
  CPU work, GPU time, draw calls, programs, scene / world size, the heaviest
  measured work of the last second, and the latest dropped frames with their
  blame. "Copy report" / "Save" export the full JSON report (Esc frees the
  mouse to click them). Opening the overlay also turns on GPU timer queries.
- **Debug handle** (insecure-dev or debug-mode builds, see
  `hooks/useExposeGameDebugHandle.ts`): `window.__lorahworldDebug`
  `.getPerformanceReport()`, `.resetPerformanceStats()`,
  `.setPerformanceOverlayOpen(open)`. A scripted scenario resets, plays, then
  reads the report.

A frame's **interval** runs from its rAF timestamp to the next frame's; an
interval above the threshold (1.7× the median frame, at least 20 ms) is a
dropped frame, and everything measured inside it is what delayed the next
frame. Per dropped frame the report has:

| Field | Meaning |
| --- | --- |
| `work.frame_callbacks_ms` | All `useFrame` subscribers (character controllers, animation mixers, mobs, camera...). |
| `work.render_ms` | CPU inside `gl.render`: culling, uniforms, draw submission — and shader compiles. |
| `work.programs_compiled` | Shader programs compiled during that render; each is a stall of tens to hundreds of ms. |
| `gpu_ms` | GPU time (EXT_disjoint_timer_query_webgl2 — Chromium desktop only, overlay open). |
| `spans` | Everything measured in the interval, heaviest first. `socket.<event>` is that event's handlers; `socket.<event>.commit` is the React re-render (render, commit, effects) the event's store updates triggered. |
| `unattributed_ms` | Interval time no top-level measurement covers: idle / vsync wait, GC, style/layout/paint, GPU back-pressure, uninstrumented code. Large with little else → GC or GPU; check `long_tasks`. |
| `long_tasks` | The browser's Long Animation Frame (or Long Task) entries overlapping the frame, with the scripts it blames (`FrameRequestCallback` = rAF work, `MessagePort.onmessage` = React's scheduler, `DOMWebSocket.onmessage` = socket events). |

`context` carries renderer (GPU string, programs, geometries, textures),
scene (objects, meshes, instances, lights by type, `useFrame` subscriber
count) and world (render distance, chunks, terrain pieces, blocks, players,
mobs) numbers read when the report is taken.

## Files

| File | Role |
| --- | --- |
| `FrameProfiler.ts` | Pure core (injected clock): frame intervals, span nesting, per-interval / per-second / since-reset tables, long-frame log. |
| `frame-ring.ts`, `frame-stats.ts`, `long-frame-threshold.ts`, `span-stat-table.ts`, `profiler-window.ts`, `long-frame-log.ts` | Its pieces: typed-array frame history, percentiles, the adaptive threshold (warm-up included), stat tables, the one-second window, dropped-frame records and long-task matching. |
| `frame-profiler-instance.ts` | The singleton and the helpers the game calls: `measurePerf`, `countPerfEvent`, `registerPerfContext`, snapshot / report / reset. |
| `FrameProfilerProbe.tsx` | Mounted in the game `<Canvas>`: R3F `addEffect` / `addAfterEffect` bracket each frame, `gl.render` is wrapped (CPU time, draw calls and programs compiled summed over the frame's renders — the scene's, then the bloom's passes — and one GPU query from the first render to the end of the frame's work), tab-hidden gaps are dropped, context providers registered. |
| `socket-event-profiling.ts` | Wraps socket.io-client's `emitEvent` (installed in `lib/game-server-connection/GameServerConnectionCore.ts`): times every incoming event's handlers, then — via a microtask queued after the handler, which runs after React's own flush — the commit it caused. |
| `gpu-frame-timer.ts`, `long-task-observer.ts` | Timer queries; LoAF / longtask observation. |
| `renderer-perf-context.ts`, `world-perf-context.ts` | Context providers. |
| `performance-report.ts`, `perf-context.ts` | Snapshot / JSON report builders; the context provider registry. |
| `../hud/perf/*`, `../stores/usePerfOverlayStore.ts`, `../controls/usePerfOverlayKeyBinding.ts` | The overlay, its persisted open state, F3. |
| `../shaders/ShaderWarmup.tsx`, `ShaderWarmupContent.tsx`, `compile-scene-programs.ts`, `ShaderProgramRetainer.tsx`, `retain-shader-programs.ts` | Load-time shader warm-up and program retention (see "Shader compiles" below): spans `shaders.warmup` / `shaders.warmupFirstUse`, counts `shaders.warmupPrograms` / `shaders.retained`. |
| `../shaders/ShaderWarmupController.tsx`, `../world/atmosphere/lights/scene-shadows.ts` | Runs the warm-up, and runs it again for a new shadow setting before switching (see "Shadows" below). |
| `../world/atmosphere/SceneLights.tsx`, `../world/atmosphere/lights/` | The sky light and its shadow camera (`shadow-frustum.ts`, `sky-shadow-config.ts`), the characters' and mobs' shadow flags (`shadow-casters.ts`); no span — a few vector ops a frame, nothing allocated. |
| `../world/contact-shadows/` | The blob shadow under every character, NPC and mob (see "Shadows" below): one instanced draw, span `shadows.contact`. |
| `../bloom/` | Bloom (see "Bloom" below): `BloomEffect.tsx` takes over the frame's render at `RENDER_FRAME_PRIORITY`, `BloomPipeline.ts` runs the passes (`bloom-shaders.ts`) over a copy of the finished frame, `bloom-look.ts` / `bloom-chain.ts` are the pure parts; span `render.bloom`. |
| `../world/lights/PointLightPool.tsx`, `PooledPointLight.tsx`, `point-light-pool.ts`, `point-light-pool-activity.ts`, `point-light-registry.ts` | The point light pool (see "Shader compiles" below): per-frame work `lights.pool`, resizes `lights.poolSize<n>`. |
| `../resolution/adaptive-resolution.ts`, `resolution-sample.ts`, `AdaptiveResolutionDriver.tsx`, `useCanvasPixelRatio.ts`, `../stores/useAutoPixelRatioStore.ts`, `lib/ResolutionScale.ts`, `hooks/useDevicePixelRatio.ts` | The canvas resolution (see "Resolution" below): the setting's pixel ratios, the Auto controller (pure, tested) fed by this profiler's one-second windows, the canvas's `dpr`; counts `resolution.changed`. |
| `../game-canvas-renderer.ts` | The game canvas's renderer on an opaque WebGL2 context of our own settings (see "Resolution"). |
| `../world/terrain/regions/region-geometry*.ts`, `region-piece-sync.ts`, `bounding-sphere.ts` | The terrain worker (see "Chunk border crossings"): span `worker.terrain.buildRegion` (off the main thread), `terrain.applyRegion` on it, count `terrain.regionsOffThread`. |

## Adding a measurement

Wrap the work: `measurePerf("area.thing", () => doThing())` (returns the
result). Measurements nest — only the outermost counts toward a dropped
frame's attributed time, but every label is reported — so wrapping a
function that already runs inside a socket event is fine. Count things that
are cheap but frequent with `countPerfEvent(label, n)`. Work a worker
timed goes in with `recordOffThreadPerf(label, ms)` (prefix the label
`worker.`): it is listed, but never counted toward a dropped frame's
attributed time — the frame did not wait for it. Name labels
`area.thing` (`blocks.writeInstances` — applying a block group's
instance layout, counted in `blocks.instancesWritten` —,
`physics.worldCollision` — syncing the prediction's world collision,
counted in `physics.chunksIndexed` —, `map.rasterize`, `terrain.evict`,
`terrain.unpack` — unpacking a binary `terrainLoaded` payload —,
`terrain.mergeRegion` — re-merging a terrain region's mesh as chunks
stream in or out, one per region the rebuild queue gets to, where there
is no terrain worker —, `terrain.applyRegion` — wrapping a region the
worker merged as buffer geometries —,
`input.movement`, `bees.frame` — the bee swarms' per-frame matrices — and
`bees.select`, their throttled re-pick of hives and flowers; the
atmosphere's: `atmosphere.shelter` — the roof probe —, `sky.shootingStars`,
`weather.clouds`, `weather.lightning`, `weather.rain`, `weather.snow`,
`weather.rainSplashes`, `blocks.weather` — the block sway / wetness
uniforms —, `audio.ambience` — the soundscape's step —, and the ambient
life's `life.fireflies`, `life.butterflies`, `life.leaves`, `life.smoke`,
`life.dust` with their throttled re-picks `life.fireflies.cells`,
`life.butterflies.select`, `life.leaves.select`, `life.smoke.select`, and
`birds.frame`, the birds' flocks, perched groups and bats; and
`effects.particles`, the spells' particles — trails, impact sprays, spell
effects' streams — see the `magic` skill). Do not measure inside tight per-instance loops; measure
the loop.

## Known causes and rules of thumb

- **Per-tick React re-renders.** `playerMoved`, `timeSync` and
  `mobStateUpdated` arrive every server tick (40 Hz, per player / mob in
  range — the server sends only what is near; see `socket-events`), and
  `playerStateUpdated` whenever a player's state changes (every tick while
  stamina, health or mana is moving); their stores rebuild entries each
  time. Never subscribe
  to a whole store (`useStore()` with no selector) or select a per-tick
  entry object: select the action, or primitives (`useShallow` for several).
  `socket.<event>.commit` climbing with player count is the symptom — it
  was ~2 ms per tick before `PlayerInfoPanel` and the game-logic hooks were
  fixed. Primitives that change a little on every tick are just as bad:
  stamina drains on every `playerMoved` while sprinting, health while
  mending, mana while refilling, breath under water. Select what is drawn,
  rounded to what can be seen (`PlayerInfoPanel`, `BreathBar`'s bubbles),
  or write a bar straight to the DOM from a store subscription
  (`StaminaBar`: sprinting made `socket.playerMoved.commit` 45× its walking
  cost). A closed dialog must not follow a store that updates during play
  either — sprinting trains the stamina tree, so a whole `skillsUpdated`
  snapshot arrives every couple of seconds (`useSkillsWhileOpen`).
- **Shader compiles.** three.js compiles a material's program the first
  frame it is drawn, on the main thread (hundreds of ms each under
  SwiftShader; slow on Windows/ANGLE too), keyed by the material's settings
  *and the scene's light counts* (every program's key, lit or not, carries
  the point light count). Walking up to a wizard totem used to compile
  40–60 programs — 5–8 s of stalls headless, frames up to 2 s — and each
  fireball after a quiet spell compiled its programs again. Three rules keep
  compiles out of play (`game/world/lights/`, `game/shaders/`):
  - **The point light count only takes a few precompiled values.** Every
    glowing thing (campfires, staff embers, projectiles, impact blasts)
    renders a `<PooledPointLight>`, never a raw `<pointLight>`; the game
    canvas's `<PointLightPool>` owns `POINT_LIGHT_POOL_SIZE` (4) real lights
    and lends them each frame to the sources whose lit sphere reaches
    nearest the camera (`point-light-pool.ts`: pure ranking with a handover
    margin, fade in / fade out; unlent lights sit at intensity 0). Only as
    many lights as the nearby glow needs are in the scene, rounded up to
    `POINT_LIGHT_POOL_SIZES` (0, 1, 4 — none in the open world, one for a
    lone campfire or a staff in hand, all four at a wizard totem;
    `point-light-pool-activity.ts`): every light in the scene costs every
    lit pixel whether lit or not (4 idle lights measured +50% frame time
    under SwiftShader). The pool grows at once and shrinks after
    `POINT_LIGHT_POOL_IDLE_SECONDS` of lower demand; resizes count as
    `lights.poolSize<n>` and each re-picks every lit material's precompiled
    program. Adding a size costs another full set of programs in the
    warm-up. Outside the game canvas (character editor, wiki previews) a
    `<PooledPointLight>` is a plain light.
  - **Programs outlive their materials.** three.js destroys a program when
    its last material is disposed, so the next fireball or goblin compiled
    it again. `ShaderProgramRetainer` takes one extra use of every program
    after each render (`retain-shader-programs.ts`); the set is small and
    bounded (one per material variant and pool size).
  - **Everything that can appear mid-game is prepared while loading.**
    `ShaderWarmup` (inside the pool) mounts one of every mob model, held
    item model, projectile model (through `ProjectilePreviewContext`),
    impact blast, block type and both terrain materials — sunlit surface
    and double-sided cliff face (`ShaderWarmupContent.tsx`),
    hidden; compiles the whole scene at every pool size
    (`compile-scene-programs.ts`, span `shaders.warmup`); waits for the
    driver's parallel link, then uses each program once, a few per frame
    (`shaders.warmupFirstUse` — `renderer.compile` alone only *requests* a
    link, and without `KHR_parallel_shader_compile` the link blocked the
    first draw instead); then draws the content shrunk to nothing in front
    of the camera for a few frames at each pool size
    (`registry.forced_size`), and unmounts — calling `onDone` only at
    the next idle moment after (`scheduleIdleTask`, capped at
    `DISPOSAL_WAIT_MS`): react-three-fiber disposes an unmounted subtree's
    geometries and materials in idle-priority scheduler tasks, and told at
    the unmount, the loading screen lifted with them still queued (~35 ms
    of disposals through the arrival's first second). A new mob, item,
    projectile or block needs nothing more than its registry entry, but
    anything else drawn mid-game with a new material setting belongs in
    the warm-up content.
  - **The loading screen covers the first frames.** The game view mounts
    under the loading screen (`app/(authenticated)/game/play/game-ready-gate.tsx`)
    once every loading flag but `worldView` is set (`isWorldLoaded`), and
    `game/world-view/WorldViewProbe.tsx` sets `worldView` once every terrain
    region it mounted with is merged (the region rebuild queue's `rebuilt`
    count and `size`), the warm-up has called `onDone`, and both have held
    for `WORLD_VIEW_SETTLE_FRAMES` (`world-view-readiness.ts`, pure, tested;
    `WORLD_VIEW_TIMEOUT_MS` of rendering time shows the view regardless).
    The loading screen then fades out over the world
    (`LOADING_SCREEN_FADE_MS`). Before, it lifted the moment terrain *data*
    arrived: the voxel blocks (written in the mounting commit) showed over
    no ground while the regions merged, and the warm-up's compiles hitched
    the first seconds of play. Region merging runs at
    `REGION_REBUILD_LOADING_BUDGET_MS` while the loading screen is up.
  Look for `programs_compiled` > 0 / `render.programsCompiled`; after the
  warm-up a totem approach headless compiles nothing, and a count that
  rises names a material the warm-up misses.
- **Shadows** (the game menu's Graphics rows, `stores/useGraphicsSettingsStore.ts`,
  off by default; Low / Medium / High = a 1024 / 2048 / 4096 map over a
  40 / 50 / 60 unit square, `lib/GraphicsSettings.ts`). Every lit program's
  key carries `shadowMapEnabled` (the renderer's shadow map on *and* a
  casting light) and `numDirLightShadows`, so shadows on and off are two
  whole sets of programs — and so is the hemisphere light (`numHemiLights`),
  which the warm-up simply compiles with. The rules:
  - **The two flags switch together, never a frame apart**
    (`scene-shadows.ts`: `applySceneShadows` sets `gl.shadowMap.enabled`
    and the tagged sky light's `castShadow` at once); a frame with one and
    not the other compiles a third set. `<Canvas shadows>` follows
    `useAppliedShadowsStore` only so react-three-fiber's `configure` (run on
    every Canvas render) never switches them back; the shadow map type is
    always PCF soft (a `false` prop sets it too), so it never changes a key.
  - **Compile before switching.** `ShaderWarmupController` mounts the
    warm-up with the game's starting choice already applied (the loading
    screen covers it). When the setting flips mid-game it remounts
    `ShaderWarmup` (keyed) with `shadows` = the new choice: the compile runs
    with the scene switched to it for the compile only (`withSceneShadows`),
    waits for the links, uses each program, and only then `onCompiled`
    applies it — the frames after the switch draw with ready programs. The
    draw phase that follows still forces the pool through its sizes (a
    campfire or torch light can blink for a few frames at the toggle).
    Flipping back mid-warm-up starts another run. The old set stays retained
    (one more set of programs, bounded).
  - **The shadow pass's own depth programs** (MeshDepthMaterial, instanced
    or not, per side and alpha test) compile on the first shadow render:
    the warm-up content is flagged `castShadow` and the sky light is asked to
    redraw its map through the draw frames (`requestSkyShadowRedraw`, even
    when too dim to update), so they compile while loading too.
  - **Cost.** Every lit pixel samples the map; the map redraws the casters
    in the shadow camera's square every frame: blocks (`doesBlockShapeCastShadow`),
    the terrain regions in reach, and from Medium the characters and mobs —
    their meshes are flagged by `shadow-casters.ts` from registered roots
    (`useShadowCasterRoot` in `PlayerRenderer`, `MultiPlayerRenderer`,
    `Mob`), swept every 0.5 s, skipping unlit (basic), see-through and
    tiny (< 0.05 radius) meshes, so a face's features never reach the map.
    While the light is too dim for shadows (night without a moon, a
    cavern) `shadow.autoUpdate` is off and the map is not redrawn at all.
    The shadow camera moves in whole texels and the light turns in 0.15°
    steps (`shadow-frustum.ts`), so a still map is never re-rendered
    differently for nothing — and edges do not shimmer.
  - **Contact shadows are not shadow maps** (`world/contact-shadows/`):
    the soft dark patch under every character, NPC and mob is what stands
    them on the ground with the setting off (the default) or on Low, and
    it costs one instanced draw call however many bodies there are. A body
    registers its root (`useContactShadow` beside `useShadowCasterRoot` in
    `PlayerRenderer`, `MultiPlayerRenderer`, `NpcCharacter`, `Mob`); each
    frame `ContactShadows` (mounted in `scene.tsx`) places every registered
    body's patch with a few lookups (`contact-shadow-placement.ts`, pure:
    the terrain under the feet or the nearest solid block below them,
    tilted to smooth ground, wider and fainter with height, gone
    `CONTACT_SHADOW_FADE_HEIGHT` up) and writes it as an instance — no
    React state, nothing allocated; bodies past the fog's far edge are
    skipped, at most `MAX_CONTACT_SHADOWS` drawn. Under a real shadow
    (shadows on, a quality at which characters cast, a light strong enough
    — `sceneLighting.shadow_strength`) the patch is held back to a faint
    occlusion (`contact-shadow-strength.ts`) so the two never add up to a
    black puddle. Its shader (`contact-shadow-material.ts`) fades with the
    fog rather than being fogged, writes no depth, and is one program
    whatever the shadow setting (the warm-up compiles it: the mesh is
    always mounted, hidden while it has no instances).
- **Bloom** (`game/bloom/`, the game menu's Graphics → Bloom; on by
  default with a mouse, off on touch-first devices —
  `defaultBloomEnabled`). There is no HDR render target and no effect
  composer: the scene is drawn to the canvas exactly as before (same
  framebuffer, MSAA and programs — toggling bloom compiles only the four
  small pass programs, the first time), then `BloomPipeline.render` copies
  the finished frame into a texture (`copyFramebufferToTexture`, the one
  full-size step; an `RGBFormat` target, the canvas being opaque), keeps
  its bright parts at half size (the brightest channel over a soft-knee
  threshold), blurs them down and back up a chain of at most
  `BLOOM_MAX_LEVELS` halving 8-bit targets (the dual-filter blur: five
  taps down, eight up, blended so the levels' shares sum to 1 and nothing
  clips) and adds the result onto the canvas. Since the frame is display
  colour — nothing brighter than white — brightness alone cannot tell a
  lantern from a sunlit wall: `bloom-look.ts` picks the threshold and the
  strength from the atmosphere frame's `daylight` instead (highlights
  only, faintly, by day; every light source, freely, in the dark).
  The rules:
  - **One subscriber renders.** `BloomRenderer`'s `useFrame` has
    `RENDER_FRAME_PRIORITY` (1), the only priority above 0
    (`frameLoopPriorities.ts`): react-three-fiber stops rendering by
    itself while it is mounted, and it calls `gl.render(scene, camera)`
    first. Anything else that wants a pass over the frame goes into that
    subscriber, never a second positive priority (two would draw the scene
    twice). With the setting off it is unmounted and R3F renders as ever.
  - **The profiler sees one frame.** The passes go through the wrapped
    `gl.render`, so `work.render_ms` and the draw calls include them, the
    GPU query spans them, and `render.bloom` is the passes' CPU share.
  - **Cost** is the copy plus roughly a third of a frame's pixels shaded
    with a few texture reads. On a software renderer that is CPU time:
    `profile:sprint` seeds `bloom: false`.
- **Terrain draw calls.** Every terrain piece used to be its own mesh (and
  each tile's water another), so draw calls grew with the render distance
  squared: 404 for one view at render distance 14. Terrain is drawn merged
  by region instead (see `terrain`, "Rendering"): 130 for the same view.
  Anything drawn per chunk should merge the same way rather than mount a
  mesh per chunk.
- **Chunk border crossings** — one a second at a sprint (10.4 m/s across
  10-unit chunks), every 1.5 s walking — trigger streaming
  (`socket.terrainLoaded` and its commit), the world collision sync,
  terrain region rebuilds, block instance writes, campfire / rift / bee
  re-selection, eviction and the minimap re-raster. **Everything that
  reacts to streaming must cost what came and went, never what is
  loaded**: when the client copied and re-scanned everything on each
  change, a crossing at render distance 14 (36k blocks, 841 chunks) was
  ~300 ms of main-thread work plus a ~220 ms eviction and a ~100 ms
  minimap raster (V8), and 15-30 ms at render distance 5 — the lag of
  sprinting, and each hitch also starves the input stream, so the
  server's held steps come back as corrections. Now: blocks are held per
  chunk (`stores/block-chunks/`) and anything derived from them is
  cached per chunk record; the world collision is indexed incrementally
  (`physics/client-world-collision.ts`); a block group's mesh writes only
  its new segments (`block-instance-layout.ts`); terrain is evicted a
  region at a time and regions are rebuilt from a budgeted queue
  (`regions/region-rebuild-queue.ts`); the minimap blits cached per-piece
  tiles (`hud/map/overhead-terrain-tiles.ts`); the pending-edit sweep
  returns at once with nothing expired. A steady crossing costs ~5 ms at
  render distance 5 and ~25 ms at 14 in all (V8 medians on a quiet
  machine; GC pauses landing in whichever part runs make the tail noisy),
  the region merges spread over frames and the minimap at idle. Headless,
  same machine, a 30 s sprint at render distance 10 before → after:
  `map.rasterize` 2875 → 614 ms (most of it the cold first raster),
  `physics.worldCollision` 2242 → <42, `terrain.mergeRegion` 5545 → 831
  (464 → 67 merges), `terrain.evict` 1199 → 174, `blocks.save` 1624 → 72,
  `blocks.group` 1537 → 103, `socket.playerMoved.commit` 4373 → 62. Eviction and the minimap
  run at idle time (`lib/scheduleIdleTask.ts`); keep new per-crossing
  work off the socket handler's path the same way.
  - **The terrain worker.** Building a region's new pieces (heightfield
    columns, quads, water sheets) and merging the region runs in a Web
    Worker (`world/terrain/regions/region-geometry.worker.ts`), not on the
    main thread. The geometry code is pure and free of three.js
    (`region-geometry.ts`, `merge-geometry.ts`, `piece-geometry.ts`, the
    material keys in `terrain-material-keys.ts` — keep three.js and the
    texture barrel out of their imports, or the worker bundles them). A
    rebuild posts the region's pieces by handle, with a definition only
    for the pieces the worker has not had for that region
    (`region-piece-sync.ts`: the main thread's `RegionPieceMirror`, the
    worker's `RegionPieceCache` — posted messages keep their order, so the
    two stay in step), and the worker posts back the merged arrays and
    their bounding spheres (`bounding-sphere.ts`, as three.js computes
    them) as transfers; `region-meshes.ts`'s `regionMeshesFrom` only wraps
    them. The rebuild queue takes rebuilds that finish later (a promise):
    the waiting regions are all posted at once, nearest first, a region
    counts in `size` until its meshes are back (so the loading screen
    waits for them) and is never rebuilt twice at a time. Where there is
    no worker — bun test, the sprint streaming suite, a browser that
    refuses one — or the worker fails, `region-geometry-builder.ts` runs
    the same code inline (`terrain.mergeRegion`, as before). Turbopack
    bundles the worker from the literal `new Worker(new URL("./….worker.ts",
    import.meta.url))`; keep it written out in full. Headless, a 30 s
    sprint at render distance 8: 98 merges, 102 ms of `terrain.mergeRegion`
    on the main thread before; 74 merges in the worker (95 ms of
    `worker.terrain.buildRegion`) and 18 ms of `terrain.applyRegion` on it
    after. The terrain payload's unpacking stays on the main thread: its
    output feeds the main thread's stores, and cloning it back from a
    worker would cost what unpacking does.
  - **Measure it without a browser:** `bun run perf:sprint` (in
    `apps/lorahworld-client`; `perf:sprint:node` runs it under V8, as
    Chrome does — Bun's JavaScriptCore differs) sprints through a
    generated `biome_v2` world streamed into the real stores
    (`game/world-session/sprint-streaming/`: `simulate-sprint-streaming.ts`
    drives the crossings, `streaming-consumers.ts` re-runs every consumer
    the game runs on a store change) and prints each part's cost per
    crossing; flags `--render-distance`, `--crossings`, `--json`. Rendering
    and uploads are not in it. `SprintStreaming.test.ts` asserts the same
    run's work stays proportional (chunks indexed, instances written,
    regions rebuilt per crossing) — a reader that walks every loaded
    block on a change fails it. A new consumer of streaming belongs in
    `StreamingConsumers` (the ambient life's picks run there as `life`).
- **Resolution** (`lib/ResolutionScale.ts`, `game/resolution/`, the game
  menu's Graphics "Resolution" row). The GPU's work grows with the pixels
  drawn: lighting, fog, the shadow lookup and every pooled point light
  are paid per pixel, and a 2× screen has four times the pixels of 1×.
  The canvas's `dpr` is the screen's device pixel ratio capped at
  `MAX_PIXEL_RATIO` (2), times the setting: Full, 75%, 50%, or Auto (the
  default). Auto (`adaptive-resolution.ts`, pure, tested) reads each of
  this profiler's one-second windows (`resolution-sample.ts`: fps, the
  frame loop's own CPU work, and a window with a shader compile or a gap
  skipped) and steps down `autoPixelRatioSteps` (scales 1 → 0.5 of the
  capped ratio, never under `AUTO_MIN_PIXEL_RATIO`) after a few seconds
  under 80% of 60 fps while the frame loop's CPU work leaves most of the
  frame idle — the GPU's fault. It keeps a step only if the next seconds
  really run faster: a browser's frame cap (an iPhone in Low Power Mode
  runs at 30) or a busy main thread does not care about pixels, so a drop
  that did not help is undone and not retried for a while (doubling). After
  a long comfortable stretch it tries a step finer, backing off the same
  way if that turns slow. The pick lives in `useAutoPixelRatioStore` and
  the canvas's `dpr` prop follows it (`useCanvasPixelRatio.ts`), so
  react-three-fiber applies it and never resets it on a later render;
  each change resizes the drawing buffer once (`resolution.changed`), and
  the menu shows what Auto draws at. The game canvas's WebGL2 context is
  made by `game-canvas-renderer.ts`, not three.js: three.js always asks
  for an alpha channel, so the browser blended the whole canvas over the
  page every frame; ours is opaque (the sky and fog cover every pixel),
  without a stencil buffer, and asks for MSAA only below 2×, where the
  pixels are small enough without it. Antialiasing is fixed when the
  context is made, so it follows the screen, not the Auto step. A
  software renderer (headless Chromium) runs a few frames a second, so
  scripted runs seed `graphics-settings` = `{"state":{"resolutionScale":"100"},"version":1}`
  — the PR screenshot bot and `profile:sprint` do (the profile with
  `bloom: false` beside it, see "Bloom").
- **Arriving in a world** (`game/world-arrival/`, see `character-and-camera`).
  The loading screen fades off the world and the camera swoops down in the
  same frames, so anything that runs once "when the world is shown" lands
  in the swoop. Profiled from the fade (a CDP CPU profile and a Chrome
  trace of `/play-offline`, headless), the arrival's first frames held a
  whole-game re-render, the audio graph's creation and the warm-up's
  disposals — 376 ms of main-thread work in its first 3 s on `next dev`,
  bursts of 80 ms; ~200 ms after, the rest the frames' own drawing and
  mobs coming into range. The rules:
  - **Nothing above the game follows the loading flags.** `worldView` is
    the last flag to flip, and it flips as the arrival begins: a component
    that reads `useGameLoadingState()` re-renders then, and everything it
    renders with it. The play view (`GamePlayView`) did (the game menu's
    `useCloseGameMenuOnLoadGame`, now the leaf `<CloseGameMenuOnLoadGame />`),
    re-creating `<Game />` — the canvas, every character, NPC and mob, the
    HUD and every dialog — and so did the scene (`useGameLoop` →
    `useMovementControls`). Code that only needs a flag when it runs (a
    frame callback, a handler) reads `useGameLoadingStateRef().current`,
    which never re-renders (`TerrainRenderer`, `AdaptiveResolutionDriver`,
    `useMovementControls`); a component that must follow one is a leaf.
    The scene, the camera, the HUD and the game menu are `memo`ed in
    `game.tsx`, so the game re-rendering (the Auto resolution stepping the
    canvas's `dpr`, shadows switched) does not re-render them, and the
    scene never subscribes to a whole store (`useGameLoop` reads the game
    menu with `getState()` each frame — a re-render of the scene is a
    re-render of the world).
  - **One-time setup happens under the loading screen.** The audio graph
    was made by the arrival's chime — `new AudioContext()`, the noise
    buffers, then the soundscape's bed and the music director as the
    buffers filled (~70 ms); the game view now makes it as it mounts
    (`prepareGameAudio`, see `client-audio`). The warm-up's disposals
    (above) are waited for too.
  - **The loading screen stops moving as it fades.** Every animated element
    (the title sky's twinkling star fields and breathing glows, the
    spinners) is a composited layer of its own, blended again every frame
    while the screen fades over the game; `game-loading-page.tsx` freezes
    them where they are (`lib/freeze-animations.ts`: `commitStyles` then
    `cancel`, so nothing jumps; pausing them keeps the layers), so the fade
    is one layer. Headless, the compositor's share of the fade fell from
    ~90 to ~55 ms per 100 ms; the HUD's fade-in (`ArrivalHudReveal`, an
    opacity group over backdrop-blurred panels) costs about the same for
    its `ARRIVAL_HUD_FADE_MS`. The iris's per-frame gradient is cheap.
  A headless software renderer runs a few frames a second, so read the CPU
  profile and the trace's per-thread work around the fade, not the frame
  intervals.
- **Joining** — the play page imports the game (`@/game`) and the
  prediction's physics lazily; `app/(authenticated)/game/GameCodePrefetcher.tsx`
  fetches both at an idle moment once connected to a server
  (`lib/prefetchGameCode.ts`: once per page load, retried after a failed
  fetch), so the lobby, the welcome flow and the characters page download
  them before the player presses Play. The socket opens its WebSocket
  first (`transports: ["websocket", "polling"]` with `tryAllTransports`
  in `lib/game-server-connection/open-game-server-socket.ts`) instead of long-polling and
  upgrading, falling back to polling where the WebSocket cannot open.
- **Block edits** rewrite only the edited type's instance buffer (see
  `voxel-blocks`); anything that rebuilds all blocks per edit shows up as
  `blocks.instancesWritten` far above the edit count.

## Profiling headlessly

The stack runs locally in insecure dev mode (see CLAUDE.md) and Playwright's
Chromium can drive it (the PR screenshot bot shows how to join): seed
localStorage (`server-connection-settings`, `render-distance`,
`graphics-settings` with a fixed `resolutionScale` and `bloom: false` (see "Resolution" and "Bloom"), and
`perf-overlay` = `{"state":{"open":true},"version":1}`), join, wait for
`getTerrainStreaming().missing_chunks === 0`, `resetPerformanceStats()`, act
(hold W to walk across chunk borders), then read `getPerformanceReport()`.
`bun run profile:sprint` in `apps/lorahworld-pr-screenshot-bot`
(`src/sprint-profile.ts`) does exactly that for a sprint (or a walk:
`SPRINT_PROFILE_MODE=walk`) against a running stack, waiting out the shader
warm-up first, and prints the heaviest spans; `SPRINT_PROFILE_RENDER_DISTANCE`,
`SPRINT_PROFILE_SECONDS`, `SPRINT_PROFILE_VIEWPORT` (1024 px wide by default,
so the minimap is mounted as on a desktop) and, since character names are
unique, a fresh `SPRINT_PROFILE_UID` + `SPRINT_PROFILE_CHARACTER` per run to
start each one at the plaza. A software-rendered page at render distance 14
runs at 1-3 fps and can starve the socket past its ping timeout (a dropped
connection shows as the terrain never finishing streaming); retry.
Headless Chromium renders with SwiftShader (software), so frame intervals
and GPU numbers there mean nothing for real hardware — but the CPU spans
(handlers, commits, rebuilds) are real, and `next dev` React is slower than
a production build, so compare runs with each other rather than with a
frame budget.
