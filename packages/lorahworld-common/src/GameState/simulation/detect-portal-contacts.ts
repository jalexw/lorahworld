// detect-portal-contacts.ts
//
// Per-tick scan for players standing inside a PORTAL block. Portals are
// non-solid, so a player can walk straight into a portal's cell; whoever
// overlaps one is reported as a contact and the world swap machinery on the
// server's main thread takes it from there (the swap itself needs the
// database and Socket.IO, neither of which a world worker can touch — so
// detection only *reports*, it never mutates state).
//
// A contact is intent, not an effect: the same player is re-detected every
// tick they remain in the portal, and the main thread deduplicates (a swap
// already pending for the player swallows repeats). Detection is therefore
// deliberately stateless.

import { blockCellContaining } from "@/Blocks/Block";
import { getWorldBlock } from "@/Blocks/WorldBlockData";
import { isPortalBlockType } from "@/Blocks/BlockType";
import type { DungeonTypeId } from "@/Dungeons/DungeonType";
import { getPlayerBodyHeight } from "@/player/character-metrics";
import type { WorldId } from "@/WorldDefinition";
import type { ILorahworldServerGameState } from "../game-state-schema";
import isPlayerAlive from "../isPlayerAlive";
import { getPlayerGameModeDefinition } from "./apply-admin-set-game-mode";
import { mayLeaveThroughTutorialRift } from "./tutorial/tutorial-rift-access";

/**
 * What a rift to a dungeon tells the server about the dungeon it leads to,
 * so the first one through can have that world created: which dungeon, and
 * where its exit should put adventurers back (in front of this rift).
 */
export interface IPortalContactDungeonEntrance {
  dungeon_type_id: DungeonTypeId;
  return_position: [x: number, y: number, z: number];
}

/** A living player overlapping a portal block this tick. */
export interface IPortalContact {
  uid: string;
  /** World the touched portal leads to. */
  destination_world_id: WorldId;
  /**
   * Set when the portal is a rift to a dungeon standing open in this world
   * (see `dungeon_portal_sites`): the dungeon world may not exist yet.
   */
  dungeon_entrance?: IPortalContactDungeonEntrance;
  /**
   * Where in the destination the player should arrive, when the portal
   * says: a dungeon's exit rift puts them back in front of the rift they
   * came in by. Absent means the destination's own spawn rules.
   */
  arrival_position?: [x: number, y: number, z: number];
}

/** What a contact with a portal to `destination` carries beyond its target. */
function describePortalContact(
  state: ILorahworldServerGameState,
  uid: string,
  destination: WorldId,
): IPortalContact {
  const contact: IPortalContact = { uid, destination_world_id: destination };
  const site = state.dungeon_portal_sites[destination];
  if (site) {
    contact.dungeon_entrance = {
      dungeon_type_id: site.dungeon_type_id,
      return_position: [...site.return_position],
    };
  }
  const dungeon = state.dungeon;
  if (dungeon && destination === dungeon.return_world_id && dungeon.return_position) {
    contact.arrival_position = [...dungeon.return_position];
  }
  return contact;
}

/**
 * Where on a player's center line portal overlap is sampled, as fractions of
 * their body height: around the shins and around the chest. Two samples make
 * both a ground-level portal (stepped into) and one floating a block up
 * (walked through) trigger, without a full AABB sweep per player per tick.
 */
const PORTAL_CONTACT_SAMPLE_HEIGHT_FRACTIONS = [0.25, 0.75] as const;

/**
 * The world the portal a player is standing in leads to, or null when they
 * overlap none — or only one without a destination, or one that (somehow)
 * points at the world it stands in. Asks nothing of the player's state:
 * the callers decide whether a portal takes them.
 */
export function portalDestinationTouchedBy(
  state: ILorahworldServerGameState,
  uid: string,
): WorldId | null {
  const movement = state.player_positions[uid];
  if (!movement) {
    return null;
  }
  const [px, py, pz] = movement.position;
  // Sample heights scale with how tall this player's character is drawn,
  // like every other body-anchored measurement.
  const bodyHeight: number = getPlayerBodyHeight(state.player_appearances[uid]);
  for (const fraction of PORTAL_CONTACT_SAMPLE_HEIGHT_FRACTIONS) {
    const cell = blockCellContaining(px, py + bodyHeight * fraction, pz);
    const block = getWorldBlock(state.blocks, cell);
    if (
      block &&
      isPortalBlockType(block.block_type) &&
      block.portal_destination &&
      block.portal_destination !== state.world
    ) {
      return block.portal_destination;
    }
  }
  return null;
}

/**
 * Every living player currently overlapping a portal block (a PORTAL, or a
 * dungeon rift — see `PORTAL_BLOCK_TYPES`) that names a
 * destination other than the world they are already in. Portals without a
 * destination are inert, and a portal that (somehow) points at its own world
 * is ignored rather than bouncing the player in place. A player whose game
 * mode does not interact with the world (a spectator) is never taken, and
 * in the tutorial the rift out only takes a player whose training is done
 * (see `tutorial/tutorial-rift-access.ts`).
 */
export function detectPortalContacts(
  state: ILorahworldServerGameState,
): IPortalContact[] {
  const contacts: IPortalContact[] = [];
  for (const uid of state.users) {
    // A spectator flies through portals like through everything else
    if (!isPlayerAlive(state, uid) || !getPlayerGameModeDefinition(state, uid).interacts) {
      continue;
    }
    if (!mayLeaveThroughTutorialRift(state, uid)) {
      continue;
    }
    const destination: WorldId | null = portalDestinationTouchedBy(state, uid);
    if (destination) {
      contacts.push(describePortalContact(state, uid, destination));
    }
  }
  return contacts;
}

export default detectPortalContacts;
