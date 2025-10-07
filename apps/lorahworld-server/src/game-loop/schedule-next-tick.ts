import ServerConfigLoader, { type LorahworldServerConfig } from "@/utils/config";
import { warn, verbose, log, error } from "@/utils/logger";
import type { TGameTickEvaluator, TGameTickInput } from "./TGameTickEvaluator";
import type LorahworldServerGameState from "./game-state";
import { ILorahworldServerGameState } from "./game-state";
import type LorahworldServer from "@/lorahworld-server";

const { tickrate, ticks_per_game_day, debug }: LorahworldServerConfig =
  ServerConfigLoader.load();



export interface IScheduleNextTick {
  server_time: number;
  server_config: LorahworldServerConfig;
  process_tick: TGameTickEvaluator;
  server: LorahworldServer;
  lastTickProcessingTime: number;
  state: () => LorahworldServerGameState;
  setState: (state: ILorahworldServerGameState) => void
  getInputs: () => readonly TGameTickInput[]
}

export function scheduleNextTick({ server, server_time, process_tick, server_config, lastTickProcessingTime, state, setState, getInputs }: IScheduleNextTick): void {
  const { tickrate, ticks_per_game_day, debug }: LorahworldServerConfig = server_config;
  const milliseconds_per_tick: number = 1000 / tickrate;
  
  function tick() {
    const inputs = getInputs();

    const tickResult = process_tick({
      inputs,
      server_time,
      server_config,
      server,
      debug,
      state,
      setState
    })

    if (tickResult.stop) {
      verbose("Received stop signal from game tick processing result!")
      return;
    }
    
    scheduleNextTick({
      getInputs,
      server_time: server_time + 1,
      process_tick,
      server,
      server_config,
      lastTickProcessingTime: tickResult.processing_duration,
      state,
      setState
    });
    return;
  }
  
  if (server_time === 0) {
    setTimeout(tick, 0);
    verbose("Scheduled first tick for immediate execution!")
    return;
  }
  if (lastTickProcessingTime >= milliseconds_per_tick) {
    warn(`Can't keep up! Last tick took ${lastTickProcessingTime}ms to process! (desired time per tick: ${milliseconds_per_tick}ms)`)
    setTimeout(tick, 0);
  } else {
    const sleepDuration: number = milliseconds_per_tick - lastTickProcessingTime;
    // verbose(`Scheduling next tick for execution in ${sleepDuration}ms`)
    setTimeout(tick, sleepDuration);
  }
  return;
}