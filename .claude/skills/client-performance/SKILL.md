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
- **Shader compiles on light count changes.** three.js compiles the number
  of lights into every lit material's program, so the first frame with a
  new point-light count (a fireball or explosion mounting, a staff
  equipped, a campfire streaming into `CampfireLights`' selection)
  recompiles every lit program in view: measured at 110–170 ms under
  SwiftShader, five programs each. Counts already seen are cheap (2–8 ms).
  A fixed pool of always-mounted lights removes the compiles but costs
  every lit fragment every light, always (3× slower frames under software
  rendering with 10); pre-warming counts at load is the other option.
  The first appearance of any new material variant compiles too (a biome's
  block and terrain textures streaming in for the first time, the first mob
  of a type): 40–60 ms, three programs, seen mid-walk. Look for
  `programs_compiled` > 0 / `render.programsCompiled`.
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
