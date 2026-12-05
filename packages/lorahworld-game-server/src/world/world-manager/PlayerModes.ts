// PlayerModes.ts
//
// The modes an admin put players in that follow them from world to world:
// god mode (`/god`) and a game mode other than survival (`/gamemode`).
// Every world a player joins is told, so the mode follows them through
// rifts and swaps until it is switched back or the server restarts. The
// world they are in when it changes is told by the admin command itself.

import { DEFAULT_GAME_MODE_ID, type GameModeId } from "@lorahworld/common/GameModes";

/** The modes a world is told with a join (only those set). */
export interface IPlayerJoinModes {
  god_mode?: true;
  game_mode?: GameModeId;
}

export class PlayerModes {
  private readonly godMode: Set<string> = new Set();
  private readonly gameModes: Map<string, GameModeId> = new Map();

  public isInGodMode(uid: string): boolean {
    return this.godMode.has(uid);
  }

  public setGodMode(uid: string, enabled: boolean): void {
    if (enabled) {
      this.godMode.add(uid);
    } else {
      this.godMode.delete(uid);
    }
  }

  public gameModeOf(uid: string): GameModeId {
    return this.gameModes.get(uid) ?? DEFAULT_GAME_MODE_ID;
  }

  public setGameMode(uid: string, game_mode: GameModeId): void {
    if (game_mode === DEFAULT_GAME_MODE_ID) {
      this.gameModes.delete(uid);
    } else {
      this.gameModes.set(uid, game_mode);
    }
  }

  /** What a world the player joins is told of their modes. */
  public joinModes(uid: string): IPlayerJoinModes {
    const game_mode: GameModeId | undefined = this.gameModes.get(uid);
    return {
      ...(this.godMode.has(uid) ? { god_mode: true as const } : {}),
      ...(game_mode !== undefined ? { game_mode } : {}),
    };
  }
}

export default PlayerModes;
