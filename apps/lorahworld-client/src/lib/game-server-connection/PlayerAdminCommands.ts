// PlayerAdminCommands.ts
//
// The admin commands about one player (the requester when
// `request.target` is omitted) and the map editor's tools. Each resolves
// with the server's acknowledgement — the game loop's real outcome, or a
// refusal with a reason — and rejects if none arrives within `timeoutMs`.

import type {
  EditTerrainRequest,
  EditTerrainResponse,
  GiveItemRequest,
  GiveItemResponse,
  GrantLoadoutRequest,
  GrantLoadoutResponse,
  GrantSkillExperienceRequest,
  GrantSkillExperienceResponse,
  HealPlayerRequest,
  HealPlayerResponse,
  OpenDungeonPortalRequest,
  OpenDungeonPortalResponse,
  PlacePrefabRequest,
  PlacePrefabResponse,
  SetGameModeRequest,
  SetGameModeResponse,
  SetGodModeRequest,
  SetGodModeResponse,
} from "@lorahworld/common/SocketEvents";
import { emitAcknowledged } from "./emit-acknowledged";
import { WorldAdminCommands } from "./WorldAdminCommands";

export abstract class PlayerAdminCommands extends WorldAdminCommands {
  /** Restore a player's health to full. */
  public healPlayer(request: HealPlayerRequest, timeoutMs: number): Promise<HealPlayerResponse> {
    return emitAcknowledged(this.io, timeoutMs, "healPlayer", request);
  }

  /** Put items into a player's inventory, reporting how many landed and how many did not fit. */
  public giveItem(request: GiveItemRequest, timeoutMs: number): Promise<GiveItemResponse> {
    return emitAcknowledged(this.io, timeoutMs, "giveItem", request);
  }

  /**
   * Add experience to one of a player's skill trees (the chat's `/xp`);
   * answered with the tree's experience and level afterwards.
   */
  public grantSkillExperience(
    request: GrantSkillExperienceRequest,
    timeoutMs: number,
  ): Promise<GrantSkillExperienceResponse> {
    return emitAcknowledged(this.io, timeoutMs, "grantSkillExperience", request);
  }

  /**
   * Max out every one of a player's skill trees and hand them one of each
   * ability weapon, abilities bound (the chat's `/loadout`); answered with
   * the trees maxed and where each weapon landed.
   */
  public grantLoadout(request: GrantLoadoutRequest, timeoutMs: number): Promise<GrantLoadoutResponse> {
    return emitAcknowledged(this.io, timeoutMs, "grantLoadout", request);
  }

  /**
   * Switch god mode — nothing can hurt the player — on or off (the chat's
   * `/god`), toggling it when `enabled` is left out.
   */
  public setGodMode(request: SetGodModeRequest, timeoutMs: number): Promise<SetGodModeResponse> {
    return emitAcknowledged(this.io, timeoutMs, "setGodMode", request);
  }

  /**
   * Put a player in a game mode — survival, or spectator (the chat's
   * `/gamemode`); answered with the mode they are in now and before.
   */
  public setGameMode(request: SetGameModeRequest, timeoutMs: number): Promise<SetGameModeResponse> {
    return emitAcknowledged(this.io, timeoutMs, "setGameMode", request);
  }

  /**
   * Open a rift to a dungeon beside a player (the chat's `/rift`);
   * answered with the dungeon world the rift leads to.
   */
  public openDungeonPortal(
    request: OpenDungeonPortalRequest,
    timeoutMs: number,
  ): Promise<OpenDungeonPortalResponse> {
    return emitAcknowledged(this.io, timeoutMs, "openDungeonPortal", request);
  }

  /**
   * The map editor's prefab tool: set a prefab down whole where the local
   * player aims; answered with how much it built, or a refusal (not a map
   * editor, out of reach, ground not generated).
   */
  public placePrefab(request: PlacePrefabRequest, timeoutMs: number): Promise<PlacePrefabResponse> {
    return emitAcknowledged(this.io, timeoutMs, "placePrefab", request);
  }

  /**
   * The map editor's terrain brush: one stroke round where the local
   * player aims; answered with how much ground moved.
   */
  public editTerrain(request: EditTerrainRequest, timeoutMs: number): Promise<EditTerrainResponse> {
    return emitAcknowledged(this.io, timeoutMs, "editTerrain", request);
  }
}

export default PlayerAdminCommands;
