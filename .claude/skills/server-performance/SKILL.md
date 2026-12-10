---
name: server-performance
description: Lorahworld's game server profiler — the world workers' tick profiler (per-tick spans and counts, self vs. total time, tick intervals and the loop's real tick rate, movement input wait, dropped/held movement inputs, the heaviest ticks broken down), the shared perf sink the common package's simulation and terrain code reports into, slow-tick warnings, the main thread's profile (socket handlers, relaying broadcasts, event loop lag), the report windows and PERF_* settings, the admin /perf command, the walk and sprint benchmarks (`bun run perf:walk`, `bun run perf:sprint`), and the known causes of server lag. Use when the user mentions server lag, tick time, "Can't keep up!", tick rate, rubber-banding, dropped inputs, profiling the server, the /perf command, a performance report or window, or making a simulation step, chunk streaming or the collision index cheaper.
---

# Server performance (`packages/lorahworld-game-server/src/perf/`)

Every world worker profiles its game loop all the time; the main thread
profiles itself. Recording costs two `performance.now()` calls per span and
a few small objects per tick, so the evidence for a lag spike always exists.
The client has its own frame profiler — see `client-performance`.

## Reading it

- **`/perf`** (admin chat command → acked `queryServerPerformance`) prints
  the latest window of every running world and of the main thread, and logs
  the full JSON report to the browser console.
- **Slow-tick warnings**: a tick over its budget (1000 / tickrate = 25 ms)
  logs `[world] Can't keep up! Tick N took X ms (budget 25 ms): <heaviest
  spans by self time> [counters]` — at most one per world every 10 s, with
  how many were held back.
- **`PERF_LOG_REPORTS=true`** logs every window's summary (`[perf] …`);
  `PERF_REPORT_INTERVAL_SECONDS` (default 10) sets the window. Both are read
  in `utils/perf-config.ts` and stripped from the public config.
- **`bun run perf:walk`** (in `packages/lorahworld-game-server`) reproduces walking
  around in process: `--explored=<radius>` chunks generated up front (a
  long-lived world), `--seconds`, `--players` (each on its own heading),
  `--speed` (m/s, sprint 10.4), `--json=<path>`. Ticks run back to back, so
  read its tick times and spans, not its tick rate. It also measures each
  terrain payload's size on the wire and the main thread's encode time.
  `--query-radius=<chunks>` gives every player a client streaming at that
  render distance (`bench-client.ts`: its whole square queried on spawn,
  the missing column on every crossing) and reports how many ticks its
  square took to fill; `--max-render-distance` overrides the server's cap
  and `--query-budget` the per-tick query budget. GC pauses land in
  whatever span is running, so compare medians of a few runs, under the
  same Bun options (a `--smol` heap collects far more often; some shells
  export `BUN_OPTIONS=--smol` — run with `BUN_OPTIONS=` to measure).
- **`bun run perf:sprint`** (`bench/sprint-benchmark.ts`) is the walk
  benchmark's sibling with real inputs: one player *holds sprint* through
  a generated world (the sprint e2e suite's run, `src/tests/sprint-session/`:
  real sprint inputs through the real physics, stamina running dry and
  recovering, a steering bot hopping and turning round what stops it, a
  client predicting from only what it was streamed). Flags `--seconds`,
  `--explored`, `--query-radius`, `--max-render-distance`, `--preload`,
  `--query-budget`, `--json`. Besides the walk benchmark's report it prints
  how the sprint went: metres covered, borders crossed, time spent
  sprinting, the client's worst misprediction, the most chunks it lacked
  near the player. The walk benchmark moves its players by setting their
  position, so only this one exercises sprinting itself.

A world report (`WorldPerfReport`, schema in
`packages/lorahworld-common/src/Perf/perf-report.ts`):

| Field | Meaning |
| --- | --- |
| `effective_tickrate` | Ticks actually run per second. Below the target the server consumes fewer movement inputs than clients send (see "Known causes"). |
| `tick` | Tick processing time percentiles. |
| `interval` | Time between tick starts — the loop's real pace and jitter. |
| `input_latency` | How long a movement input waited between the main thread taking it off the socket (`received_at`, stamped in `WorldManager.move`) and the tick that picked it up. |
| `over_budget_ticks` | Ticks longer than the budget. |
| `spans` | Per label over the window: calls, `total_ms` (with nested spans), `self_ms` (without), `max_ms`. Sum self times to attribute without double counting; `tick`'s self time is uninstrumented tick work. |
| `counters` | Counts over the window (below). |
| `heaviest_ticks` | The window's five longest ticks, each with its spans (by self time) and counters. |
| `world` | Players, mobs, projectiles, drops, chunks, terrain pieces, blocks, growing blocks when the window closed. |

The main thread report has `event_loop_lag` (a 50 ms timer's lateness —
everything queued on the main thread waited that long), its `spans`
(`socket.<event>`: the synchronous part of each socket handler;
`relay.<event>`: emitting a worker broadcast to its room, i.e. encoding and
writing it), `sockets` and `pending_writes` (Postgres writes queued across
worlds).

### Labels

| Label | What |
| --- | --- |
| `tick` | The whole tick (scheduler). |
| `tick.processInputs`, `tick.simulate`, `tick.portalContacts`, `tick.broadcast` | The tick's phases (`game-tick.ts`). |
| `sim.*` | One per simulation step (`simulate/simulate.ts`): `playerSpawns`, `players`, `blockBreaking`, `vitals`, `mobs`, `projectiles`, `despawnMobs`, `spawnMobs`, `garrisons`, `dungeon`, `dungeonPortals`, `weather`, `farming`, `droppedItems`. |
| `broadcast.interest` | Working out who is in range of whom (`game-loop/interest/`, see `game-server`) — players × (players + mobs) a tick. |
| `broadcast.players`, `broadcast.mobs`, `broadcast.logs` | Building and posting the per-tick events (`game-loop/post-tick-broadcast/post-tick-broadcast.ts`: `broadcast-players.ts`, `broadcast-mobs.ts`, the logs' parts). Players and mobs go only to those in range of them, so the main thread's `relay.*` work falls as players spread out. |
| `terrain.stream`, `terrain.gatherChunks`, `terrain.post` | Chunk streaming (`stream-terrain.ts`): everything, gathering a payload's chunks (and generating misses), packing it and handing it to the main thread (its binaries transferred, the rest a structured clone). |
| `terrain.answerQueries` | Answering what clients' terrain queries are owed, within the tick's query budget (`game-loop/terrain-queries/`); counters `terrain.queryChunksAnswered`, `terrain.queryChunksDropped` (owed chunks the player walked out of range of). |
| `terrain.generateChunk` → `terrain.generateSurface`, `terrain.generateBlocks` | Generating a chunk (`TerrainMap`, common). |
| `terrain.preload` | Generating chunks ahead of players in spare tick time (`game-loop/preload-chunks.ts`); counter `terrain.chunksPreloaded`. |
| `persist.postChunk` | Posting a generated chunk to the main thread for Postgres. |
| `collision.rebuild` | Building a state's world collision index from scratch (`GameState/ground-sampler.ts`, common) — once per world state; more means a new block record. |
| `collision.addTerrain`, `collision.updateBlocks` | Keeping that index current: indexing newly generated chunks' terrain, re-reading chunks whose blocks changed. |
| counters `input.dropped` / `input.held` | Movement inputs trimmed from a full queue (a step the client predicted that the server never runs — a correction on that client) / steps run on the held input because the next one was late (`player-input-queue.ts`). |
| counters `terrain.*`, `collision.rebuilds`, `broadcast.messages` | Payloads, chunks / terrain pieces / blocks sent, chunks generated, players streamed, terrain queries, index rebuilds, worker → main messages. |

## Files

| File | Role |
| --- | --- |
| `packages/lorahworld-common/src/Perf/perf-sink.ts` | `measurePerfSpan(label, fn)` / `countPerfEvent(label, n)` for shared code, recorded by whatever `setPerfSink` installed on the thread (nothing in tests: a span is then a plain call). |
| `packages/lorahworld-common/src/Perf/perf-report.ts`, `format-perf-report.ts` | Report schemas (the wire type of `/perf`) and the summary lines the logs and the chat print. |
| `TickProfiler.ts` | Pure core (injected clocks): brackets ticks, per-tick and per-window span tables, intervals, input ages, heaviest ticks, window reports, `flush`. |
| `span-recorder.ts`, `span-table.ts`, `heavy-ticks.ts`, `duration-summary.ts` | Nested span timing (self vs. total), per-label tables and counters, the heaviest-tick list, percentiles. |
| `WorldLoopProfiler.ts`, `slow-tick-warnings.ts`, `world-perf-context.ts` | What a world worker attaches to its `GameLoop` (`IGameLoopProfiler`): reports → `perfReport` worker message, rate-limited slow-tick warnings, the world's size from the chunk indexes. |
| `MainThreadProfiler.ts`, `event-loop-lag.ts`, `ServerPerfMonitor.ts` | The main thread: its spans and lag, the latest report per world (stale ones dropped), logging, `report()` for `/perf`. |
| `bench/` | The walk benchmark and the sprint benchmark (`sprint-benchmark.ts`, `sprint-args.ts`; the run itself is `src/tests/sprint-session/`). |

Wiring: `world/world-worker.ts` creates the `WorldLoopProfiler`, installs it
as the worker's perf sink (a world sharing its thread — offline play's
in-process worlds — only for the length of each of its ticks) and passes it
to `GameLoop`
(`schedule-next-tick.ts` brackets each tick); `WorldHandle` forwards
`perfReport` messages and times `relay.<event>`; `SocketEventHandler.ts`
times every socket handler; `create-game-server.ts` starts the
`ServerPerfMonitor`.

## Known causes

What the profiler found behind "lag while walking around" (walk benchmark:
one player sprinting through a world explored to radius 30 — 3721 chunks,
120k blocks — plus a real world worker fed 60 inputs/s), each fixed in its
own commit:

| Cause | Symptom in the report | Fix |
| --- | --- | --- |
| The scheduler slept "period − last tick's time", so timer lateness accumulated: ~38.4 ticks/s instead of 40. | `effective_tickrate` < target, `interval` p50 26 ms, `input.dropped` every window even with no slow ticks — clients send 60 inputs/s, the server consumed ~57.6, each 4-input queue overflowed and steps the client had predicted were dropped (a correction each: rubber-banding). | `tick-pacing.ts`: fixed-rate deadlines, bounded catch-up. |
| Every growing bee hive counted flowers over 847 cells on the same once-a-second tick. | `sim.farming` 70-90 ms every 40 ticks. | Flower counts cached per hive until a nearby chunk changes (`farming`). |
| The world collision index was rebuilt from every terrain piece and block after each chunk generation / block edit, and its validity check counted all terrain keys on every call. | `collision.rebuild` 25-35 ms after each crossing into fresh terrain; `sim.players` / `sim.mobs` self time growing with the world. | Incremental index (`movement-physics`). |
| Every border crossing re-sent the whole 11 × 11 chunk square. | `terrain.gatherChunks` + `terrain.post` 10-30 ms per crossing, 100-750 KB payloads (`terrain.chunksSent` 121 per crossing). | Only chunks entering range are pushed (`terrain`). |
| Generating the column entering range on the crossing tick. | `terrain.generateBlocks` 1-26 ms on crossing ticks. | Preloading in spare tick time. |
| A client streaming past the push radius had its terrain queries answered in the tick they arrived, as JSON. | At render distance 14 (`--query-radius=14`): `terrain.gatherChunks` + `terrain.post` 150-500 ms for the 720-chunk spawn query; 30-80 ms crossings into fresh terrain generating the queried 29-chunk column in-tick; 3 MB payloads taking the main thread 20-60 ms to encode. | Owed chunks answered 4 ms a tick (`terrain-queries/`), preloading out to the client's render distance, payloads packed into binary (`terrain`). |
| Every player's movement and state, and every mob's state, went to the whole world every tick, wherever its players stood: deliveries grew with players × (players + mobs). | The main thread's `relay.playerMoved` / `relay.playerStateUpdated` / `relay.mobStateUpdated` climbing with player count (and clients' `socket.<event>.commit`). | Interest management (`game-loop/interest/`): bodies go only to players in range, a state only when it changes. Ten players 30 chunks apart with 60 mobs: 800 → 70 deliveries a tick; five pairs: 800 → 140; all ten together: 800 → 660. |

Before → after (explored radius 30, 60 s): tick p99 64 → 3 ms, max 96 →
8 ms, 64 → 0 ticks over budget, payloads 15.8 → 1.5 MB a minute; a real
worker runs 40.0 ticks/s with no dropped inputs. Redis was considered and
not needed: a world's generated chunks are all in its worker's memory
(loaded from Postgres at boot), the costs were computing, not fetching.

Render distance 14 (`--query-radius=14`, explored radius 30, medians of 3
runs, default heap): tick max 422 → 53 ms, p99 9.0 → 6.1 ms, 9 → 3 ticks
over budget, payloads 10.9 → 3.3 MB a minute (largest 3.4 MB → 107 KB),
main-thread encode max 20 → 0.1 ms; the client's square fills over 7 ticks
instead of one. In fresh terrain (`--explored=0`, medians of 7 runs): max
442 → 43 ms, p99 17 → 10 ms, 12 → 6 ticks over budget, while p95 rises
1.1 → 4.0 ms — the work is spread over ticks by design. At render
distance 24 (`--max-render-distance=24`): p99 21 → 7 ms, 22 → 6 ticks over
budget, 19 → 6 MB a minute. What over-budget ticks remain are mostly GC
pauses landing in whatever span runs (`sim.farming`, `collision.*` with
nothing to do), and vary a lot from run to run.

Sprinting (`perf:sprint`, 20 s on the default route, medians of 3 runs):
fresh terrain tick p99 15 ms / max ~35 ms, 1-4 ticks over budget, all of
them GC pauses landing in arbitrary spans (`sim.vitals`, `sim.players`,
`sim.dungeonPortals`); explored to radius 20 with a client at render
distance 14, p99 17 ms / max 28 ms (the spawn's query answers packing
60-chunk payloads). The ground ahead is always streamed in time and the
client's prediction is exact. The lag players felt sprinting was the
client's — every chunk border crossing (one a second at 10.4 m/s) made it
copy and re-scan everything loaded; see `client-performance`.

Still worth knowing: single chunks occasionally take 5-20 ms to generate
(mostly GC pauses, now on preload ticks); placing a block scans every
terrain piece for the buried-block check (`apply-block-edit.ts`
`terrainHeightAtCellCenter`, ~1 ms in a large world); joining pushes the
whole square around the spawn twice — at the join tick and again at the
spawn tick, the same 121 chunks (`stream-terrain.ts`: a joined player and
a player gaining a position both get the whole square) — which the client
drops as already held.

## Adding a measurement

Wrap the work: `measurePerfSpan("area.thing", () => doThing())` (returns
the result) — in the server or in shared code, both report into the
worker's profiler. Count cheap, frequent things with
`countPerfEvent("area.thing", n)`. Measure a loop, not each iteration of a
tight one. New labels need no registration; add them to the table above.
