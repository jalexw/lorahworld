// AdminPlayerCommandController.ts
//
// Applies the admin per-player chat commands — `/heal [player]` and
// `/item <item> [quantity] [player]` — for the socket layer, which has
// already verified the requester is an admin. What lives here is everything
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
import type {
  TAdminPlayerCommandFailureCode,
  TAdminPlayerCommandResult,
} from "@lorahworld/common/GameState";
import type {
  AdminCommandTarget,
  GiveItemResponse,
  HealPlayerResponse,
} from "@lorahworld/common/SocketEvents";
import type { IConnectedPlayer } from "@/world/WorldManager";
import type { TAdminPlayerCommandSpec } from "@/world/WorldHandle";

/** The slice of WorldManager these commands need (faked in tests). */
export interface IAdminPlayerCommandWorlds {
  getSocketPlayer(socketId: string): IConnectedPlayer | null;
  findConnectedPlayer(target: string): IConnectedPlayer | null;
  runAdminPlayerCommand(
    worldId: string,
    spec: TAdminPlayerCommandSpec,
  ): Promise<TAdminPlayerCommandResult>;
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

export interface IAdminPlayerCommandController {
  healPlayer(opts: IHealPlayerOpts): Promise<HealPlayerResponse>;
  giveItem(opts: IGiveItemOpts): Promise<GiveItemResponse>;
}

export interface IAdminPlayerCommandControllerOpts {
  worlds: IAdminPlayerCommandWorlds;
  logger: ILogger;
}

type TResolvedTarget =
  | { ok: true; player: IConnectedPlayer }
  | { ok: false; reason: string };

export class AdminPlayerCommandController
  implements IAdminPlayerCommandController
{
  private readonly opts: IAdminPlayerCommandControllerOpts;

  public constructor(opts: IAdminPlayerCommandControllerOpts) {
    this.opts = opts;
  }

  public async healPlayer(opts: IHealPlayerOpts): Promise<HealPlayerResponse> {
    const target: TResolvedTarget = this.resolveTarget(opts);
    if (!target.ok) {
      return { ok: false, reason: target.reason };
    }
    const { player } = target;
    const result: TAdminPlayerCommandResult =
      await this.opts.worlds.runAdminPlayerCommand(player.world_id, {
        type: "healPlayer",
        uid: player.uid,
      });
    if (!result.ok) {
      return { ok: false, reason: this.explain(result.code, player, opts) };
    }
    if (result.type !== "healPlayer") {
      // The game loop answered the wrong command for this request id — a
      // bug, not a player-facing situation
      throw new Error(
        `Expected a healPlayer result for request '${result.request_id}', got '${result.type}'.`,
      );
    }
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
    const target: TResolvedTarget = this.resolveTarget(opts);
    if (!target.ok) {
      return { ok: false, reason: target.reason };
    }
    const { player } = target;
    const result: TAdminPlayerCommandResult =
      await this.opts.worlds.runAdminPlayerCommand(player.world_id, {
        type: "giveItem",
        uid: player.uid,
        item_type_id: opts.item_type_id,
        quantity: opts.quantity,
      });
    if (!result.ok) {
      return { ok: false, reason: this.explain(result.code, player, opts) };
    }
    if (result.type !== "giveItem") {
      throw new Error(
        `Expected a giveItem result for request '${result.request_id}', got '${result.type}'.`,
      );
    }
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

  /** Phrase a game-loop refusal for the admin who asked. */
  private explain(
    code: TAdminPlayerCommandFailureCode,
    player: IConnectedPlayer,
    opts: IAdminPlayerCommandOpts,
  ): string {
    const self: boolean = player.uid === opts.admin_uid;
    const subject: string = self ? "You" : player.character_name;
    const is: string = self ? "are" : "is";
    const has: string = self ? "have" : "has";
    const possessive: string = self ? "Your" : `${player.character_name}'s`;
    switch (code) {
      case "not_in_world":
        return `${subject} ${is} no longer in world '${player.world_id}'.`;
      case "not_spawned":
        return `${subject} ${has} not spawned yet.`;
      case "dead":
        return `${subject} ${is} dead — respawning restores full health.`;
      case "inventory_full":
        return `${possessive} inventory is full.`;
      case "world_unavailable":
        return `World '${player.world_id}' is not running.`;
      case "timed_out":
        return `World '${player.world_id}' did not answer in time.`;
    }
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
