function shouldScheduleSpawningForDeadPlayer(
  server_time: number,
  player_scheduled_spawns: Record<string, number>,
  username: string,
): boolean {
  if (
    username in player_scheduled_spawns &&
    typeof player_scheduled_spawns[username] === "number"
  ) {
    const scheduled_spawn_time: number = player_scheduled_spawns[username];
    if (scheduled_spawn_time >= server_time) {
      // its already scheduled for right now or the future! no need to schedule 'em in!
      return false;
    }

    if (scheduled_spawn_time < server_time) {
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
  server_time: number;
  player_scheduled_spawns: Record<string, number>;
  deadPlayers: Set<string>;
}

export default function getPlayersWhoNeedSpawnScheduled({
  server_time,
  player_scheduled_spawns,
  deadPlayers,
}: IGetPlayersWhoNeedSpawnScheduledInputs): readonly string[] {
  const playersNeedingSpawn: string[] = [];
  for (const deadPlayer of deadPlayers) {
    const needsScheduling: boolean = shouldScheduleSpawningForDeadPlayer(
      server_time,
      player_scheduled_spawns,
      deadPlayer,
    );

    if (needsScheduling) {
      playersNeedingSpawn.push(deadPlayer);
    }
  }
  return playersNeedingSpawn;
}
