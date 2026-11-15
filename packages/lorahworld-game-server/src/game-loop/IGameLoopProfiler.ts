// IGameLoopProfiler.ts
//
// What a game loop reports its ticks to, when it is given one (world
// workers attach their TickProfiler; tests and tools run without). The
// scheduler brackets each tick with beginTick / endTick and measures the
// tick itself as the "tick" span, so the tick's own uninstrumented work
// shows up as that span's self time.

import type { IPerfSink } from "@lorahworld/common/Perf";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";

export interface IGameLoopProfiler extends IPerfSink {
  beginTick(server_tick: number): void;
  /** The tick finished with `state`. */
  endTick(state: ILorahworldServerGameState): void;
}
