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

import { PLAYER_BODY_HEIGHT, blockCellContaining } from "@/Blocks/Block";
import { getWorldBlock } from "@/Blocks/WorldBlockData";
import { getCharacterHeightScale } from "@/player/character-height";
import type { WorldId } from "@/WorldDefinition";
import type { ILorahworldServerGameState } from "../game-state-schema";
import isPlayerAlive from "../isPlayerAlive";

/** A living player overlapping a portal block this tick. */
export interface IPortalContact {
  uid: string;
  /** World the touched portal leads to. */
  destination_world_id: WorldId;
}

/**
 * Where on a player's center line portal overlap is sampled, as fractions of
 * their body height: around the shins and around the chest. Two samples make
 * both a ground-level portal (stepped into) and one floating a block up
 * (walked through) trigger, without a full AABB sweep per player per tick.
 */
const PORTAL_CONTACT_SAMPLE_HEIGHT_FRACTIONS = [0.25, 0.75] as const;

/**
 * Every living player currently overlapping a PORTAL block that names a
 * destination other than the world they are already in. Portals without a
 * destination are inert, and a portal that (somehow) points at its own world
 * is ignored rather than bouncing the player in place.
 */
export function detectPortalContacts(
  state: ILorahworldServerGameState,
): IPortalContact[] {
  const contacts: IPortalContact[] = [];
  for (const uid of state.users) {
    if (!isPlayerAlive(state, uid)) {
      continue;
    }
    const movement = state.player_positions[uid];
    if (!movement) {
      continue;
    }
    const [px, py, pz] = movement.position;
    // Sample heights scale with how tall this player's character is drawn,
    // like every other body-anchored measurement.
    const bodyHeight: number =
      PLAYER_BODY_HEIGHT * getCharacterHeightScale(state.player_appearances[uid]);
    for (const fraction of PORTAL_CONTACT_SAMPLE_HEIGHT_FRACTIONS) {
      const cell = blockCellContaining(px, py + bodyHeight * fraction, pz);
      const block = getWorldBlock(state.blocks, cell);
      if (
        block &&
        block.block_type === "PORTAL" &&
        block.portal_destination &&
        block.portal_destination !== state.world
      ) {
        contacts.push({ uid, destination_world_id: block.portal_destination });
        break;
      }
    }
  }
  return contacts;
}

export default detectPortalContacts;
