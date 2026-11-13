// AdminPlayerCommandController.ts
//
// Applies the admin per-player chat commands — `/heal [player]`,
// `/item <item> [quantity] [player]`, `/xp <tree> <amount> [player]`,
// `/loadout [player]`, `/god [on|off] [player]`,
// `/gamemode <survival|spectator|map-editor> [player]` and `/rift [dungeon]
// [player]` — and the map editor's tools that answer whoever used them (a
// prefab set down, a stroke of the terrain brush, always on the requester)
// — for the socket layer, which has already verified the requester is an
// admin. What lives here is everything
// between the wire request and the game loop: resolving *who* the command
// is about (the requester's own character, or another player's character
// name / uid, wherever they are playing), running the command in that
// player's world through the WorldManager, and phrasing the game loop's
// answer for the admin's chat ("Bob is dead", "Your inventory is full").
//
// The command itself is applied by the world's game loop (see
// GameState/admin-player-commands.ts in the common package) and answered
// through a request-id round trip, so the acknowledgement reports what
// actually happened rather than that the command was queued.

import type { ILogger } from "@lorahworld/common/ILogger";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import type { SkillTreeId } from "@lorahworld/common/SkillTrees";
import type { TAdminPlayerCommandResult } from "@lorahworld/common/GameState";
import type {
  AdminCommandTarget,
  GiveItemResponse,
  GrantLoadoutResponse,
  SetGodModeResponse,
  SetGameModeResponse,
  GrantSkillExperienceResponse,
  HealPlayerResponse,
  OpenDungeonPortalResponse,
  PlacePrefabResponse,
  EditTerrainResponse,
} from "@lorahworld/common/SocketEvents";
import type { BlockCellPosition } from "@lorahworld/common/Blocks";
import {
  getPrefabDefinition,
  type PrefabId,
  type PrefabRotation,
} from "@lorahworld/common/Prefabs";
import type { TerrainBrushToolId } from "@lorahworld/common/MapEditor";
import {
  getDungeonTypeDefinition,
  type DungeonTypeId,
} from "@lorahworld/common/Dungeons";
import {
  getGameModeDefinition,
  type GameModeId,
} from "@lorahworld/common/GameModes";
import type { IConnectedPlayer } from "@/world/WorldManager";
import { explainAdminPlayerCommandFailure } from "./explain-admin-player-command-failure";
import type { TAdminPlayerCommandSpec } from "@/world/WorldHandle";
import type { IAdminStore } from "./IAdminStore";

/** The slice of WorldManager these commands need (faked in tests). */
export interface IAdminPlayerCommandWorlds {
  getSocketPlayer(socketId: string): IConnectedPlayer | null;
  findConnectedPlayer(target: string): IConnectedPlayer | null;
  runAdminPlayerCommand(
    worldId: string,
    spec: TAdminPlayerCommandSpec,
  ): Promise<TAdminPlayerCommandResult>;
  /** Whether a player is in god mode, and remembering it across worlds. */
  isPlayerInGodMode(uid: string): boolean;
  setPlayerGodMode(uid: string, enabled: boolean): void;
  /** Remembering a player's game mode across worlds. */
  setPlayerGameMode(uid: string, game_mode: GameModeId): void;
}

export interface IAdminPlayerCommandOpts {
  /** Socket of the (already admin-verified) requester. */
  socket_id: string;
  admin_uid: string;
  /** Character name or uid of the player to act on; omitted = the requester. */
  target?: string;
}

export interface IHealPlayerOpts extends IAdminPlayerCommandOpts {}

export interface IGiveItemOpts extends IAdminPlayerCommandOpts {
  item_type_id: ItemTypeId;
  quantity: number;
}

export interface IGrantSkillExperienceOpts extends IAdminPlayerCommandOpts {
  tree_id: SkillTreeId;
  amount: number;
}

export interface IGrantLoadoutOpts extends IAdminPlayerCommandOpts {}

export interface ISetGodModeOpts extends IAdminPlayerCommandOpts {
  /** On or off; omitted toggles the player's god mode. */
  enabled?: boolean;
}

export interface ISetGameModeOpts extends IAdminPlayerCommandOpts {
  game_mode: GameModeId;
}

export interface IOpenDungeonPortalOpts extends IAdminPlayerCommandOpts {
  /** The dungeon the rift leads to; omitted rolls one like any rift's. */
  dungeon_type_id?: DungeonTypeId;
}

/** The map editor's tools act on the requester alone: no target. */
type TMapEditorToolOpts = Omit<IAdminPlayerCommandOpts, "target">;

export interface IPlacePrefabOpts extends TMapEditorToolOpts {
  prefab_id: PrefabId;
  anchor: BlockCellPosition;
  rotation: PrefabRotation;
  seed: number;
}

export interface IEditTerrainOpts extends TMapEditorToolOpts {
  tool: TerrainBrushToolId;
  center: [x: number, z: number];
  radius: number;
  level?: number;
}

export interface IAdminPlayerCommandController {
  healPlayer(opts: IHealPlayerOpts): Promise<HealPlayerResponse>;
  giveItem(opts: IGiveItemOpts): Promise<GiveItemResponse>;
  grantSkillExperience(
    opts: IGrantSkillExperienceOpts,
  ): Promise<GrantSkillExperienceResponse>;
  grantLoadout(opts: IGrantLoadoutOpts): Promise<GrantLoadoutResponse>;
  setGodMode(opts: ISetGodModeOpts): Promise<SetGodModeResponse>;
  setGameMode(opts: ISetGameModeOpts): Promise<SetGameModeResponse>;
  openDungeonPortal(opts: IOpenDungeonPortalOpts): Promise<OpenDungeonPortalResponse>;
  placePrefab(opts: IPlacePrefabOpts): Promise<PlacePrefabResponse>;
  editTerrain(opts: IEditTerrainOpts): Promise<EditTerrainResponse>;
}

export interface IAdminPlayerCommandControllerOpts {
  worlds: IAdminPlayerCommandWorlds;
  /** Who is an admin: only admins are put in an admin-only game mode (the map editor). */
  admins: Pick<IAdminStore, "isAdmin">;
  logger: ILogger;
}

type TRefusal = { ok: false; reason: string };

type TResolvedTarget = { ok: true; player: IConnectedPlayer } | TRefusal;

type TCommandType = TAdminPlayerCommandSpec["type"];

/** A command that ran: who it acted on, and the game loop's answer. */
type TCommandOutcome<T extends TCommandType> =
  | {
      ok: true;
      player: IConnectedPlayer;
      result: Extract<TAdminPlayerCommandResult, { ok: true; type: T }>;
    }
  | TRefusal;

export class AdminPlayerCommandController
  implements IAdminPlayerCommandController
{
  private readonly opts: IAdminPlayerCommandControllerOpts;

  public constructor(opts: IAdminPlayerCommandControllerOpts) {
    this.opts = opts;
  }

  public async healPlayer(opts: IHealPlayerOpts): Promise<HealPlayerResponse> {
    const outcome = await this.runOnTarget(opts, "healPlayer", (uid) => ({
      type: "healPlayer",
      uid,
    }));
    if (!outcome.ok) {
      return outcome;
    }
    const { player, result } = outcome;
    this.opts.logger.log(
      `Admin '${opts.admin_uid}' healed player '${player.uid}' ('${player.character_name}') in world '${player.world_id}' to ${result.health}/${result.max_health}.`,
    );
    return {
      ok: true,
      target: describeTarget(player),
      health: result.health,
      max_health: result.max_health,
    };
  }

  public async giveItem(opts: IGiveItemOpts): Promise<GiveItemResponse> {
    const outcome = await this.runOnTarget(opts, "giveItem", (uid) => ({
      type: "giveItem",
      uid,
      item_type_id: opts.item_type_id,
      quantity: opts.quantity,
    }));
    if (!outcome.ok) {
      return outcome;
    }
    const { player, result } = outcome;
    this.opts.logger.log(
      `Admin '${opts.admin_uid}' gave player '${player.uid}' ('${player.character_name}') ${result.given} x ${result.item_type_id} in world '${player.world_id}'${result.remaining > 0 ? ` (${result.remaining} did not fit)` : ""}.`,
    );
    return {
      ok: true,
      target: describeTarget(player),
      item_type_id: result.item_type_id,
      given: result.given,
      remaining: result.remaining,
    };
  }

  public async grantSkillExperience(
    opts: IGrantSkillExperienceOpts,
  ): Promise<GrantSkillExperienceResponse> {
    const outcome = await this.runOnTarget(
      opts,
      "grantSkillExperience",
      (uid) => ({
        type: "grantSkillExperience",
        uid,
        tree_id: opts.tree_id,
        amount: opts.amount,
      }),
    );
    if (!outcome.ok) {
      return outcome;
    }
    const { player, result } = outcome;
    this.opts.logger.log(
      `Admin '${opts.admin_uid}' granted player '${player.uid}' ('${player.character_name}') ${opts.amount} ${result.tree_id} experience in world '${player.world_id}' (now ${result.experience}, level ${result.level}).`,
    );
    return {
      ok: true,
      target: describeTarget(player),
      tree_id: result.tree_id,
      experience: result.experience,
      level: result.level,
    };
  }

  public async grantLoadout(
    opts: IGrantLoadoutOpts,
  ): Promise<GrantLoadoutResponse> {
    const outcome = await this.runOnTarget(opts, "grantLoadout", (uid) => ({
      type: "grantLoadout",
      uid,
    }));
    if (!outcome.ok) {
      return outcome;
    }
    const { player, result } = outcome;
    this.opts.logger.log(
      `Admin '${opts.admin_uid}' granted player '${player.uid}' ('${player.character_name}') the full loadout in world '${player.world_id}': ${result.skill_trees.length} skill trees maxed, ${result.weapons.length} weapon(s) given${result.not_given.length > 0 ? ` (${result.not_given.join(", ")} did not fit)` : ""}.`,
    );
    return {
      ok: true,
      target: describeTarget(player),
      skill_trees: result.skill_trees,
      weapons: result.weapons,
      not_given: result.not_given,
    };
  }

  /**
   * Turn a player's god mode on or off (toggled when unsaid) in the world
   * they are in, then remember it for every world they join after.
   */
  public async setGodMode(opts: ISetGodModeOpts): Promise<SetGodModeResponse> {
    const { worlds } = this.opts;
    const outcome = await this.runOnTarget(opts, "setGodMode", (uid) => ({
      type: "setGodMode",
      uid,
      enabled: opts.enabled ?? !worlds.isPlayerInGodMode(uid),
    }));
    if (!outcome.ok) {
      return outcome;
    }
    const { player, result } = outcome;
    worlds.setPlayerGodMode(player.uid, result.enabled);
    this.opts.logger.log(
      `Admin '${opts.admin_uid}' turned god mode ${result.enabled ? "on" : "off"} for player '${player.uid}' ('${player.character_name}') in world '${player.world_id}'.`,
    );
    return { ok: true, target: describeTarget(player), enabled: result.enabled };
  }

  /**
   * Put a player in a game mode in the world they are in, then remember it
   * for every world they join after.
   */
  public async setGameMode(opts: ISetGameModeOpts): Promise<SetGameModeResponse> {
    const mode = getGameModeDefinition(opts.game_mode);
    if (mode.admin_only) {
      const target: TResolvedTarget = this.resolveTarget(opts);
      if (!target.ok) {
        return target;
      }
      const { player } = target;
      if (player.uid !== opts.admin_uid && !(await this.opts.admins.isAdmin(player.uid))) {
        return {
          ok: false,
          reason: `${player.character_name} is not an admin: only admins can be put in ${mode.display_name} mode.`,
        };
      }
    }
    const outcome = await this.runOnTarget(opts, "setGameMode", (uid) => ({
      type: "setGameMode",
      uid,
      game_mode: opts.game_mode,
    }));
    if (!outcome.ok) {
      return outcome;
    }
    const { player, result } = outcome;
    this.opts.worlds.setPlayerGameMode(player.uid, result.game_mode);
    this.opts.logger.log(
      `Admin '${opts.admin_uid}' put player '${player.uid}' ('${player.character_name}') in ${getGameModeDefinition(result.game_mode).display_name} mode in world '${player.world_id}' (was ${getGameModeDefinition(result.previous).display_name}).`,
    );
    return {
      ok: true,
      target: describeTarget(player),
      game_mode: result.game_mode,
      previous: result.previous,
    };
  }

  public async openDungeonPortal(
    opts: IOpenDungeonPortalOpts,
  ): Promise<OpenDungeonPortalResponse> {
    const outcome = await this.runOnTarget(opts, "openDungeonPortal", (uid) => ({
      type: "openDungeonPortal",
      uid,
      ...(opts.dungeon_type_id ? { dungeon_type_id: opts.dungeon_type_id } : {}),
    }));
    if (!outcome.ok) {
      return outcome;
    }
    const { player, result } = outcome;
    this.opts.logger.log(
      `Admin '${opts.admin_uid}' opened a rift to ${getDungeonTypeDefinition(result.dungeon_type_id).display_name} ('${result.dungeon_world_id}') beside player '${player.uid}' ('${player.character_name}') in world '${player.world_id}'.`,
    );
    return {
      ok: true,
      target: describeTarget(player),
      dungeon_type_id: result.dungeon_type_id,
      dungeon_world_id: result.dungeon_world_id,
      position: result.position,
    };
  }

  /** The map editor's prefab tool: a prefab set down whole where the requester aims. */
  public async placePrefab(opts: IPlacePrefabOpts): Promise<PlacePrefabResponse> {
    const outcome = await this.runOnTarget(opts, "placePrefab", (uid) => ({
      type: "placePrefab",
      uid,
      prefab_id: opts.prefab_id,
      anchor: opts.anchor,
      rotation: opts.rotation,
      seed: opts.seed,
    }));
    if (!outcome.ok) {
      return outcome;
    }
    const { player, result } = outcome;
    this.opts.logger.log(
      `Map editor '${player.uid}' ('${player.character_name}') set ${getPrefabDefinition(result.prefab_id).display_name} down at (${opts.anchor.join(", ")}) in world '${player.world_id}': ${result.placed} block(s) laid, ${result.cleared} cell(s) cleared.`,
    );
    return {
      ok: true,
      prefab_id: result.prefab_id,
      placed: result.placed,
      cleared: result.cleared,
      bounds: result.bounds,
    };
  }

  /** The map editor's terrain brush: one stroke round where the requester aims. */
  public async editTerrain(opts: IEditTerrainOpts): Promise<EditTerrainResponse> {
    const outcome = await this.runOnTarget(opts, "editTerrain", (uid) => ({
      type: "editTerrain",
      uid,
      tool: opts.tool,
      center: opts.center,
      radius: opts.radius,
      ...(opts.level === undefined ? {} : { level: opts.level }),
    }));
    if (!outcome.ok) {
      return outcome;
    }
    const { player, result } = outcome;
    // A held brush strokes several times a second: not one line each
    this.opts.logger.verbose(
      `Map editor '${player.uid}' ('${player.character_name}') used the ${result.tool} brush at (${opts.center.join(", ")}) in world '${player.world_id}': ${result.vertices} vertices in ${result.tiles} tile(s).`,
    );
    return {
      ok: true,
      tool: result.tool,
      vertices: result.vertices,
      tiles: result.tiles,
      ground_cover: result.ground_cover,
    };
  }

  /**
   * Resolve the target, run the command in their world, and phrase a
   * game-loop refusal for the admin who asked.
   */
  private async runOnTarget<T extends TCommandType>(
    opts: IAdminPlayerCommandOpts,
    type: T,
    command: (uid: string) => Extract<TAdminPlayerCommandSpec, { type: T }>,
  ): Promise<TCommandOutcome<T>> {
    const target: TResolvedTarget = this.resolveTarget(opts);
    if (!target.ok) {
      return target;
    }
    const { player } = target;
    const result: TAdminPlayerCommandResult =
      await this.opts.worlds.runAdminPlayerCommand(
        player.world_id,
        command(player.uid),
      );
    if (!result.ok) {
      return { ok: false, reason: explainAdminPlayerCommandFailure(result.code, player, opts.admin_uid) };
    }
    if (result.type !== type) {
      // The game loop answered the wrong command for this request id — a
      // bug, not a player-facing situation
      throw new Error(
        `Expected a ${type} result for request '${result.request_id}', got '${result.type}'.`,
      );
    }
    return {
      ok: true,
      player,
      result: result as Extract<TAdminPlayerCommandResult, { ok: true; type: T }>,
    };
  }

  /**
   * "Me" is the requester's own socket (they must be playing); anyone else
   * is looked up across every world by character name or uid.
   */
  private resolveTarget(opts: IAdminPlayerCommandOpts): TResolvedTarget {
    const { worlds } = this.opts;
    if (opts.target === undefined) {
      const self: IConnectedPlayer | null = worlds.getSocketPlayer(
        opts.socket_id,
      );
      if (!self) {
        return {
          ok: false,
          reason: "Join a world first, or name the player to act on.",
        };
      }
      return { ok: true, player: self };
    }
    const player: IConnectedPlayer | null = worlds.findConnectedPlayer(
      opts.target,
    );
    if (!player) {
      return {
        ok: false,
        reason: `No player named '${opts.target}' is playing right now.`,
      };
    }
    return { ok: true, player };
  }
}

function describeTarget(player: IConnectedPlayer): AdminCommandTarget {
  return {
    uid: player.uid,
    character_name: player.character_name,
    world: player.world_id,
  };
}

export default AdminPlayerCommandController;
