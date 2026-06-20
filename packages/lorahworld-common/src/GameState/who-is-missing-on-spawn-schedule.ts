function shouldScheduleSpawningForDeadPlayer(
  server_tick: number,
  player_scheduled_spawns: Record<string, number>,
  uid: string,
): boolean {
  if (
    uid in player_scheduled_spawns &&
    typeof player_scheduled_spawns[uid] === "number"
  ) {
    const scheduled_spawn_time: number = player_scheduled_spawns[uid];
    if (scheduled_spawn_time >= server_tick) {
      // its already scheduled for right now or the future! no need to schedule 'em in!
      return false;
    }

    if (scheduled_spawn_time < server_tick) {
      // they're currently dead but their scheduled spawn time is in the past-- move into the future!
      return true;
    }
  } else {
    // This player has never had a spawn scheduled, first spawn!
    return true;
  }

  return false;
}

export interface IGetPlayersWhoNeedSpawnScheduledInputs {
  server_tick: number;
  player_scheduled_spawns: Record<string, number>;
  deadPlayers: Set<string>;
}

export default function getPlayersWhoNeedSpawnScheduled({
  server_tick,
  player_scheduled_spawns,
  deadPlayers,
}: IGetPlayersWhoNeedSpawnScheduledInputs): readonly string[] {
  const playersNeedingSpawn: string[] = [];
  for (const deadPlayer of deadPlayers) {
    const needsScheduling: boolean = shouldScheduleSpawningForDeadPlayer(
      server_tick,
      player_scheduled_spawns,
      deadPlayer,
    );

    if (needsScheduling) {
      playersNeedingSpawn.push(deadPlayer);
    }
  }
  return playersNeedingSpawn;
}
