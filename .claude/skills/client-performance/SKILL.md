---
name: client-performance
description: Lorahworld's client frame profiler — frame pacing and dropped-frame attribution (the R3F loop's own work, renderer draw calls and shader compiles, per-socket-event handler and React commit time, instrumented spans, browser Long Animation Frames, GPU timer queries), the F3 performance overlay, the debug handle's performance report, adding a span, and the known causes of hitches. Use when the user mentions frame drops, stutter, hitches, jank, FPS, frame time, performance, profiling, the performance overlay or F3, a performance report, shader compiles, or making something cheaper per frame.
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
| `FrameProfilerProbe.tsx` | Mounted in the game `<Canvas>`: R3F `addEffect` / `addAfterEffect` bracket each frame, `gl.render` is wrapped (CPU time, draw calls, programs compiled, GPU query), tab-hidden gaps are dropped, context providers registered. |
| `socket-event-profiling.ts` | Wraps socket.io-client's `emitEvent` (installed in `lib/GameServerConnection.ts`): times every incoming event's handlers, then — via a microtask queued after the handler, which runs after React's own flush — the commit it caused. |
| `gpu-frame-timer.ts`, `long-task-observer.ts` | Timer queries; LoAF / longtask observation. |
| `renderer-perf-context.ts`, `world-perf-context.ts` | Context providers. |
| `performance-report.ts`, `perf-context.ts` | Snapshot / JSON report builders; the context provider registry. |
| `../hud/perf/*`, `../stores/usePerfOverlayStore.ts`, `../controls/usePerfOverlayKeyBinding.ts` | The overlay, its persisted open state, F3. |
| `../shaders/ShaderWarmup.tsx`, `ShaderWarmupContent.tsx`, `ShaderProgramRetainer.tsx`, `retain-shader-programs.ts` | Load-time shader compiles and program retention (see "Shader compiles" below); the warm-up is measured as `shaders.warmup`, retention counted as `shaders.retained`. |
| `../world/lights/PointLightPool.tsx`, `PooledPointLight.tsx`, `point-light-pool.ts`, `point-light-registry.ts` | The fixed point light pool (see "Shader compiles" below); its per-frame work is `lights.pool`. |

## Adding a measurement

Wrap the work: `measurePerf("area.thing", () => doThing())` (returns the
result). Measurements nest — only the outermost counts toward a dropped
frame's attributed time, but every label is reported — so wrapping a
function that already runs inside a socket event is fine. Count things that
are cheap but frequent with `countPerfEvent(label, n)`. Name labels
`area.thing` (`blocks.writeInstances`, `physics.groundSampler`,
`map.rasterize`, `terrain.evict`, `input.movement`). Do not measure inside
tight per-instance loops; measure the loop.

## Known causes and rules of thumb

- **Per-tick React re-renders.** `playerMoved`, `playerStateUpdated`,
  `timeSync` and `mobStateUpdated` arrive every server tick (40 Hz, per
  player / mob) and their stores rebuild entries each time. Never subscribe
  to a whole store (`useStore()` with no selector) or select a per-tick
  entry object: select the action, or primitives (`useShallow` for several).
  `socket.<event>.commit` climbing with player count is the symptom — it
  was ~2 ms per tick before `PlayerInfoPanel` and the game-logic hooks were
  fixed.
- **Shader compiles.** three.js compiles a material's program the first
  frame it is drawn, on the main thread (110–170 ms each under SwiftShader;
  slow on Windows/ANGLE too), keyed by the material's settings *and the
  scene's light counts*. Three rules keep them out of play (`game/shaders/`,
  `game/world/lights/`):
  - **The point light count never changes.** Every glowing thing (campfires,
    staff embers, projectiles, impact blasts) renders a
    `<PooledPointLight>` instead of a `<pointLight>`; the game canvas's
    `<PointLightPool>` keeps `POINT_LIGHT_POOL_SIZE` (4) real lights mounted
    and lends them each frame to the sources whose lit sphere reaches
    nearest the camera (`point-light-pool.ts`: pure ranking with a handover
    margin, fade in / fade out). Unlent lights sit at intensity 0. Before
    the pool a wizard totem (4 braziers, 2 wizards' staffs, fireballs,
    blasts) swung the count between 4 and 8 and recompiled every lit
    program in view on each new count. Never mount a raw `<pointLight>` in
    the game scene; outside it (character editor, wiki previews) a
    `<PooledPointLight>` falls back to a plain light.
  - **Programs outlive their materials.** three.js destroys a program when
    its last material is disposed, so the next fireball or goblin compiled
    it again. `ShaderProgramRetainer` takes one extra use of every program
    after each render (`retain-shader-programs.ts`); the set is small and
    bounded (one per material variant).
  - **Everything that can appear mid-game is compiled while loading.**
    `ShaderWarmup` mounts one of every mob model, held item model,
    projectile model (through `ProjectilePreviewContext`), impact blast and
    block type (`ShaderWarmupContent.tsx`), hidden, waits for the scene's
    fog and lights, `compileAsync`s them against the scene and unmounts. A
    new mob, item, projectile or block shape with a new material setting
    needs nothing more than its registry entry — but anything drawn
    mid-game outside those registries should be added to the warm-up.
  Look for `programs_compiled` > 0 / `render.programsCompiled`; a count
  that rises again after the warm-up names a material the warm-up misses.
- **Chunk border crossings** trigger streaming (`socket.terrainLoaded` and
  its commit: terrain meshes, block instance rewrites, campfire selection),
  the ground-sampler rebuild, eviction and the minimap re-raster. The last
  two run at idle time (`lib/scheduleIdleTask.ts`); keep new per-crossing
  work off the socket handler's path the same way.
- **Block edits** rewrite only the edited type's instance buffer (see
  `voxel-blocks`); anything that rebuilds all blocks per edit shows up as
  `blocks.instancesWritten` far above the edit count.

## Profiling headlessly

The stack runs locally in insecure dev mode (see CLAUDE.md) and Playwright's
Chromium can drive it (the PR screenshot bot shows how to join): seed
localStorage (`server-connection-settings`, `render-distance`, and
`perf-overlay` = `{"state":{"open":true},"version":1}`), join, wait for
`getTerrainStreaming().missing_chunks === 0`, `resetPerformanceStats()`, act
(hold W to walk across chunk borders), then read `getPerformanceReport()`.
Headless Chromium renders with SwiftShader (software), so frame intervals
and GPU numbers there mean nothing for real hardware — but the CPU spans
(handlers, commits, rebuilds) are real, and `next dev` React is slower than
a production build, so compare runs with each other rather than with a
frame budget.
