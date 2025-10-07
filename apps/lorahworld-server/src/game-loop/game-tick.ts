import { warn, log, verbose } from "@/utils/logger";
import type { LorahworldServerConfig } from "@/utils/config";


export interface IGameTickRunOptions {
  server_time: number;
  server_config: LorahworldServerConfig;
  debug?: boolean;
}

export interface IGameTickOutput {
  processing_duration: number;
  stop: boolean;
}

export type TGameTickEvaluator = (opts: IGameTickRunOptions) => IGameTickOutput;

function gameTick({ server_time, server_config, debug = false }: IGameTickRunOptions): IGameTickOutput {
  const { ticks_per_game_day } = server_config;
  
  const startTickRealWorldTime: number = Date.now();

  if (debug && server_time % ticks_per_game_day === 0) {
    if (server_time === 0) {
      verbose("Start of game history! Game Tick = 0")
    }
    const fullDaysPassed = server_time / ticks_per_game_day;
    if (fullDaysPassed > 0) {
      verbose(`${fullDaysPassed} days have passed!`)
    }
    verbose(`Start of day ${fullDaysPassed}`)
  }

  if (debug && server_time % Math.round(ticks_per_game_day / 24) === 0) {
    verbose(`One game hour has passed! Game Tick = ${server_time}`)
  }

  const endTickRealWorldTime: number = Date.now();
  const tickProcessingTime: number = endTickRealWorldTime - startTickRealWorldTime;
  
  return {
    processing_duration: tickProcessingTime,
    stop: false
  }
}

export default gameTick satisfies TGameTickEvaluator;
export { gameTick }