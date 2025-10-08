import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import {
  type ILorahworldServerGameState,
  type ServerPlayerState,
} from "@/game-state";
import { verbose, error, log } from "@/utils/logger";
import printVector from "@/utils/printCoordinates";
import isPlayerAlive, {
  gatherLivingAndDeadPlayers,
  IGatherLivingAndDeadPlayersResult,
} from "./isPlayerAlive";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import getPlayersWhoNeedSpawnScheduled from "./who-is-missing-on-spawn-schedule";
import updatePlayerPosition from "./updatePlayerPosition";

function simulate(
  state: ILorahworldServerGameState,
  config: LorahworldServerConfig,
): ILorahworldServerGameState {
  const server_time: number = state.server_time;
  const inputs = state.latest_player_inputs ?? {};

  const newState = { ...state };

  const { aliveStatus, livingPlayers, deadPlayers } =
    gatherLivingAndDeadPlayers(state);

  /**
   * Clear inputs for dead players
   */
  if (newState.latest_player_inputs) {
    for (const deadPlayer of deadPlayers) {
      if (deadPlayer in newState.latest_player_inputs) {
        delete newState.latest_player_inputs[deadPlayer];
      }
    }
  }

  /**
   * Handle scheduling spawns for players that are dead
   */
  getPlayersWhoNeedSpawnScheduled(
    server_time,
    state.player_scheduled_spawns,
    deadPlayers,
  ).forEach((deadPlayerNeedingSpawn: string) => {
    const schedule_spawn_for_time: number = server_time + config.respawn_time;
    newState.player_scheduled_spawns[deadPlayerNeedingSpawn] =
      schedule_spawn_for_time;
    verbose(`Scheduled spawn for user '${deadPlayerNeedingSpawn}' on tick: '${schedule_spawn_for_time}'`)
  });

  /**
   * Handle initializing players for any scheduled spawns
   */
  const freshSpawnedPlayers: Set<string> = new Set<string>();
  for (const deadPlayer of deadPlayers) {
    if (deadPlayer in newState.player_scheduled_spawns && typeof newState.player_scheduled_spawns[deadPlayer] === 'number') {
      if (server_time === newState.player_scheduled_spawns[deadPlayer]) {
        freshSpawnedPlayers.add(deadPlayer);
      }
    }
  }

  // Move from dead to living
  for (const newPlayer of freshSpawnedPlayers) {
    deadPlayers.delete(newPlayer);
    livingPlayers.add(newPlayer);
    aliveStatus.set(newPlayer, true);
  }

  function spawnPlayer(username: string) {
    const playerSpawnPosition = newState.player_spawn_locations[username];
    if (!playerSpawnPosition) {
      error(`Failed to load spawn location for new player '${username}'`)
      throw new Error("Failed to load spawn location for new player during spawning attempt!")
    }

    newState.player_states[username] = {
      username: username,
      health: config.max_health,
      max_health: config.max_health
    }

    newState.player_positions[username] = {
      username: username,
      position: playerSpawnPosition,
      velocity: [0, 0, 0] as const
    }

    log(`Spawned player '${username}' at position: ${printVector(playerSpawnPosition)}`)
  }

  // Add freshly spawned character into world
  for (const newPlayer of freshSpawnedPlayers) {
    spawnPlayer(newPlayer);
  }

  /**
   * Compute new positions for living players
   */
  for (const livingPlayer of livingPlayers) {
    const username: string = livingPlayer;
    const movementData = newState.player_positions[username];
    if (!movementData) {
      error(`Failed to resolve movement data for living player '${username}'`)
      throw new Error("Failed to resolve movement data for player")
    }
    const position: [number, number, number] = movementData.position;
    const velocity: [number, number, number] = movementData.velocity;
    const lastInput: ClientControlsInput | undefined = inputs[username];

    // Update player position
    const [newPosition, newVelocity] = updatePlayerPosition(
      lastInput ?? null,
      position,
      velocity,
    );
    newState.player_positions[username] = {
      username,
      position: newPosition,
      velocity: newVelocity
    }
  }

  return {
    ...newState,
    server_time: server_time + 1,
  };
}

export { simulate, simulate as default };
