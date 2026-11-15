// WorldSwapController.ts
//
// Applies the two ways a player moves between worlds:
//
//   1. the admin `swapWorld` socket command — the requesting admin names a
//      destination world (optionally creating it), and
//   2. portal contact — a world worker reports a player standing inside a
//      PORTAL block, and the block names the destination.
//
// Both paths funnel into WorldManager.initiateWorldSwap, which records the
// pending destination and prompts the client to leave-and-rejoin. What lives
// here (rather than in the manager) is everything that needs the database:
// whether the destination world exists. Portals may only lead to worlds that
// exist — a portal whose world has since been deleted goes dead instead of
// resurrecting it — while an admin's swap may create the world on demand
// (the first join into an unknown world id creates its row, exactly like the
// default world at boot).
//
// The controller also gates portal placement (`canPlacePortal`): a portal
// must point at an existing world other than the one it is placed in, so a
// freshly placed portal always works at placement time.
//
// The tutorial world is the one destination nobody is sent to: an admin
// cannot swap into it, a portal cannot be placed to it, and a portal naming
// it goes dead — only a new character's join lands there (see the
// WorldManager). Its own rift out is the one portal whose contact finishes
// something: the player arrives in the default world with the tutorial
// behind them for good.
//
// Rifts to dungeons are the one kind of portal whose world may not exist
// yet: the first step through one has the dungeon world created (by the
// DungeonController, from the dungeon type the rift's contact carries) and
// then swaps the player into it. A dungeon's exit rift names where in the
// overworld to arrive — in front of the rift they went in by — and that
// rides on the pending swap into their next join.

import type { ILogger } from "@lorahworld/common/ILogger";
import type {
  WorldDefinition,
  WorldId,
} from "@lorahworld/common/WorldDefinition";
import type { SwapWorldResponse } from "@lorahworld/common/SocketEvents";
import type {
  IPortalWorldSwapRequest,
  WorldManager,
} from "@/world/WorldManager";
import type { IDungeonController } from "@/dungeons/DungeonController";
import { getDungeonTypeDefinition } from "@lorahworld/common/Dungeons";

/**
 * How long after acting on (or refusing) a player's portal contact further
 * contacts from them are ignored. Contact reports keep arriving (throttled
 * to about one a second) for as long as they stand in the portal; this keeps
 * a dead portal — one whose destination world no longer exists — from
 * turning into a database existence check per report, while still retrying
 * often enough that stepping out and straight back in feels responsive.
 */
export const PORTAL_SWAP_RETRY_COOLDOWN_MS = 5_000 as const satisfies number;

export interface ISwapConnectedPlayerOpts {
  /** Socket of the (already admin-verified) player asking to move. */
  socket_id: string;
  uid: string;
  world: WorldId;
  /** Allow the swap even when the world does not exist yet (it will be created). */
  create: boolean;
}

export type TPortalPlacementVerdict =
  | { ok: true }
  | { ok: false; reason: string };

export interface IWorldSwapController {
  /** The admin `swapWorld` command's effect, as the socket handler needs it. */
  swapConnectedPlayer(
    opts: ISwapConnectedPlayerOpts,
  ): Promise<SwapWorldResponse>;
  /**
   * Whether a portal to `destination` may be placed by the given socket:
   * the destination world must exist and must not be the world the socket
   * is playing in.
   */
  canPlacePortal(opts: {
    socket_id: string;
    destination: WorldId;
  }): Promise<TPortalPlacementVerdict>;
  /**
   * Act on a portal contact reported by a world worker: verify the
   * destination world still exists, then initiate the swap. Fire-and-forget
   * (contacts re-fire while the player stands in the portal); failures are
   * logged and retried on a later contact.
   */
  onPortalContact(contact: IPortalWorldSwapRequest): void;
}

/** Looks a stored world up by id (see db/queries/worlds/getWorld). */
export type TGetWorldDefinition = (
  world_id: WorldId,
) => Promise<WorldDefinition | null>;

export interface IWorldSwapControllerOpts {
  worlds: WorldManager;
  getWorld: TGetWorldDefinition;
  logger: ILogger;
  /**
   * Creates a dungeon world on the first step through its rift. Without it
   * a rift to a dungeon that does not exist yet is dead, like any portal
   * to a missing world.
   */
  dungeons?: IDungeonController;
}

export class WorldSwapController implements IWorldSwapController {
  private readonly opts: IWorldSwapControllerOpts;
  // uid => wall clock (ms) before which that player's portal contacts are
  // ignored. Entries are tiny and bounded by the players who ever touched a
  // portal, so they are never pruned.
  private readonly portalRetryAtMsByUid: Map<string, number> = new Map();

  public constructor(opts: IWorldSwapControllerOpts) {
    this.opts = opts;
  }

  public async swapConnectedPlayer(
    opts: ISwapConnectedPlayerOpts,
  ): Promise<SwapWorldResponse> {
    const { worlds, getWorld } = this.opts;
    const from_world_id: string | null = worlds.getSocketWorldId(
      opts.socket_id,
    );
    if (!from_world_id) {
      return { ok: false, reason: "Join a world before swapping worlds." };
    }
    if (from_world_id === opts.world) {
      return { ok: false, reason: `You are already in world '${opts.world}'.` };
    }
    if (worlds.tutorialWorldId === opts.world) {
      return { ok: false, reason: TUTORIAL_WORLD_CLOSED_REASON };
    }
    const existing: WorldDefinition | null = await getWorld(opts.world);
    if (!existing && !opts.create) {
      return {
        ok: false,
        reason: `Unknown world '${opts.world}'. Add 'create' to create it.`,
      };
    }
    const initiated: boolean = worlds.initiateWorldSwap({
      uid: opts.uid,
      from_world_id,
      to_world_id: opts.world,
      reason: `You traveled to world '${opts.world}'.`,
    });
    if (!initiated) {
      return {
        ok: false,
        reason:
          "Could not start the world swap — is one already in progress, or the destination being deleted?",
      };
    }
    return { ok: true, world: opts.world, created: !existing };
  }

  public async canPlacePortal(opts: {
    socket_id: string;
    destination: WorldId;
  }): Promise<TPortalPlacementVerdict> {
    const from_world_id: string | null = this.opts.worlds.getSocketWorldId(
      opts.socket_id,
    );
    if (!from_world_id) {
      return { ok: false, reason: "Join a world before placing portals." };
    }
    if (from_world_id === opts.destination) {
      return {
        ok: false,
        reason: "A portal cannot lead to the world it is placed in.",
      };
    }
    if (this.opts.worlds.tutorialWorldId === opts.destination) {
      return { ok: false, reason: TUTORIAL_WORLD_CLOSED_REASON };
    }
    const existing: WorldDefinition | null = await this.opts.getWorld(
      opts.destination,
    );
    if (!existing) {
      return {
        ok: false,
        reason: `Unknown world '${opts.destination}'. Portals only lead to worlds that exist.`,
      };
    }
    return { ok: true };
  }

  public onPortalContact(contact: IPortalWorldSwapRequest): void {
    const now: number = Date.now();
    const retryAtMs: number = this.portalRetryAtMsByUid.get(contact.uid) ?? 0;
    if (now < retryAtMs) {
      return;
    }
    // Set the cooldown before the async existence check so the ~1/s contact
    // re-reports never stack database queries for the same player.
    this.portalRetryAtMsByUid.set(
      contact.uid,
      now + PORTAL_SWAP_RETRY_COOLDOWN_MS,
    );
    this.resolvePortalContact(contact).catch((e: unknown): void => {
      const message: string = e instanceof Error ? e.message : String(e);
      this.opts.logger.error(
        `Failed to act on player '${contact.uid}' touching a portal to world '${contact.destination_world_id}': ${message}`,
      );
    });
  }

  private async resolvePortalContact(
    contact: IPortalWorldSwapRequest,
  ): Promise<void> {
    const tutorialWorldId: string | null = this.opts.worlds.tutorialWorldId ?? null;
    if (tutorialWorldId !== null && contact.destination_world_id === tutorialWorldId) {
      // Nobody goes back into the tutorial, whatever a portal says
      this.opts.logger.log(
        `Ignoring portal contact by player '${contact.uid}': portals never lead into the tutorial world '${tutorialWorldId}'.`,
      );
      return;
    }
    let destination: WorldDefinition | null = await this.opts.getWorld(
      contact.destination_world_id,
    );
    if (!destination && contact.dungeon_entrance && this.opts.dungeons) {
      // The first step through a rift: the dungeon comes into being
      destination = await this.opts.dungeons.ensureDungeonWorld({
        dungeon_world_id: contact.destination_world_id,
        from_world_id: contact.from_world_id,
        entrance: contact.dungeon_entrance,
      });
    }
    if (!destination) {
      // The portal outlived its world (an admin deleted it): it goes dead
      // rather than resurrecting the world.
      this.opts.logger.log(
        `Ignoring portal contact by player '${contact.uid}': destination world '${contact.destination_world_id}' no longer exists.`,
      );
      return;
    }
    // Stepping out of the tutorial through its rift finishes it
    const leavesTutorial: boolean =
      tutorialWorldId !== null && contact.from_world_id === tutorialWorldId;
    this.opts.worlds.initiateWorldSwap({
      uid: contact.uid,
      from_world_id: contact.from_world_id,
      to_world_id: destination.id,
      reason: leavesTutorial
        ? TUTORIAL_FINISHED_SWAP_REASON
        : describePortalSwap(contact, destination),
      ...(contact.arrival_position ? { arrival_position: contact.arrival_position } : {}),
      ...(leavesTutorial ? { completes_tutorial: true } : {}),
    });
  }
}

/** Why nobody may be sent into the tutorial world. */
export const TUTORIAL_WORLD_CLOSED_REASON =
  "The tutorial world is only for characters new to the server — there is no way back into it." as const satisfies string;

/** What a player stepping out of the tutorial through its rift is told. */
export const TUTORIAL_FINISHED_SWAP_REASON =
  "You stepped through the rift and out into the world. Your adventure begins — with a fresh start!" as const satisfies string;

/** What a player is told as a portal carries them off. */
function describePortalSwap(
  contact: IPortalWorldSwapRequest,
  destination: WorldDefinition,
): string {
  if (contact.dungeon_entrance) {
    const name: string = getDungeonTypeDefinition(contact.dungeon_entrance.dungeon_type_id).display_name;
    return `You stepped through a rift into ${name}.`;
  }
  if (contact.arrival_position) {
    return `You stepped back out through the rift to world '${destination.id}'.`;
  }
  return `You stepped through a portal to world '${destination.id}'.`;
}

export default WorldSwapController;
