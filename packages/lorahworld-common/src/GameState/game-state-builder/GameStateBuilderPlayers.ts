// GameStateBuilderPlayers.ts
//
// Players coming and going: joining and leaving the world, and the spawn
// schedule that stands them (back) up in it. The logic is in
// ../player-lifecycle; this layer stores what it returns and logs.

import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import isValidUuid from "@/isValidUuid";
import getPlayersWhoNeedSpawnScheduled from "../who-is-missing-on-spawn-schedule";
import { startHeldItem } from "../simulation/apply-held-items";
import {
  joinPlayer,
  playersDueToSpawn,
  removePlayer,
  schedulePlayerSpawn,
  spawnScheduledPlayer,
  validateJoinRequest,
} from "../player-lifecycle";
import GameStateBuilderStepOpts from "./GameStateBuilderStepOpts";

export abstract class GameStateBuilderPlayers extends GameStateBuilderStepOpts {
  /** See player-lifecycle/join-player.ts. */
  public joinGame(joinReq: WorldJoinRequest): void {
    const uid: string = validateJoinRequest(joinReq);
    const others: readonly string[] = this.state.users;
    this.state = joinPlayer(this.state, joinReq, {
      logQuest: this.logs.to("quest"),
      logSpawnPoint: this.logs.to("spawnPoint"),
      logInventory: this.logs.to("inventory"),
    });
    // Likewise what everyone holds: the newcomer holds their first hotbar
    // slot until their client says which
    startHeldItem(this.heldItemsOpts(), uid, others);
  }

  /** See player-lifecycle/remove-player.ts. */
  public leaveGame(uid: string): void {
    removePlayer(this.state, uid, {
      logSnapshot: this.logs.to("playerSnapshot"),
      logBlockEdit: this.logs.to("blockEdit"),
    });
    this.logger.verbose(`Removed player '${uid}' from game state!`);
  }

  /** See player-lifecycle/schedule-player-spawn.ts. */
  public schedulePlayerSpawn(uid: string, time_ahead?: number | undefined): void {
    this.state = schedulePlayerSpawn(
      {
        state: this.state,
        config: this.config,
        logger: this.logger,
        logSpawnPoint: this.logs.to("spawnPoint"),
      },
      uid,
      time_ahead,
    );
  }

  /** See player-lifecycle/spawn-scheduled-player.ts. */
  public spawnPlayerFromSchedule(uid: string): void {
    this.state = spawnScheduledPlayer(this.state, this.config, uid);
  }

  public spawnPlayerImmediate(uid: string): void {
    if (typeof uid !== "string" || !isValidUuid(uid)) {
      throw new TypeError("Expected first argument to be the uid of player to spawn!");
    }
    this.logger.verbose(`Scheduling player '${uid}' for immediate spawning!`);
    this.schedulePlayerSpawn(uid, 0);
    this.spawnPlayerFromSchedule(uid);
  }

  public scheduleDeadPlayerSpawns(): void {
    const due: readonly string[] = getPlayersWhoNeedSpawnScheduled({
      server_tick: this.server_tick,
      player_scheduled_spawns: this.state.player_scheduled_spawns,
      deadPlayers: this.deadPlayers,
    });
    if (due.length === 0) {
      return;
    }
    const s: string = due.length === 1 ? "" : "s";
    this.logger.verbose(`Scheduling spawn${s} for ${due.length} dead player${s}`);
    for (const uid of due) {
      this.schedulePlayerSpawn(uid, this.config.respawn_time);
    }
  }

  public applyScheduledPlayerSpawns(): void {
    for (const uid of playersDueToSpawn(this.state, this.deadPlayers)) {
      this.spawnPlayerFromSchedule(uid);
    }
  }
}

export default GameStateBuilderPlayers;
