import ServerConfigLoader, { type LorahworldServerConfig } from "@/utils/config";
import { warn, verbose, log, error } from "@/utils/logger";
import type { TGameTickEvaluator } from "./game-tick";

const { tickrate, ticks_per_game_day, debug }: LorahworldServerConfig =
  ServerConfigLoader.load();



export interface IScheduleNextTick {
  server_time: number;
  server_config: LorahworldServerConfig;
  process_tick: TGameTickEvaluator;
  lastTickProcessingTime: number;
}

export function scheduleNextTick({ server_time, process_tick, server_config, lastTickProcessingTime }: IScheduleNextTick): void {
  const { tickrate, ticks_per_game_day, debug }: LorahworldServerConfig = server_config;
  const milliseconds_per_tick: number = 1000 / tickrate;
  
  function tick() {
    const tickResult = process_tick({
      server_time,
      server_config,
      debug
    })

    if (tickResult.stop) {
      verbose("Received stop signal from game tick processing result!")
      return;
    }
    
    scheduleNextTick({
      server_time: server_time + 1,
      process_tick,
      server_config,
      lastTickProcessingTime: tickResult.processing_duration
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