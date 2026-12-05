// connected-players.ts
//
// Who is playing where, read off the sockets' world associations (see
// SocketUserMap): pure lookups, so they test without a world or a socket.
// A socket that has joined no world (one still in the lobby) has no
// character, and none of these count it.

import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { ISocketAssociation } from "@/SocketUserMap";

/** Socket associations, as [socket_id, association] pairs. */
export type TSocketAssociations = Iterable<[string, ISocketAssociation]>;

/**
 * The character a socket is playing as, in the shape the wire events that
 * reference another player's character use. The appearance travels with the
 * identity so clients can draw the player (e.g. the lobby headshots) without a
 * second round trip.
 */
export interface IJoinedCharacterReference {
  character_id: string;
  character_name: string;
  character_appearance: PlayerAppearanceDefinition;
}

/**
 * A player currently playing in some world, as the admin per-player commands
 * (heal, give item) need to know them: who, where, and what to call them.
 */
export interface IConnectedPlayer {
  uid: string;
  world_id: string;
  character_name: string;
}

/** The character an association joined its world with, if it has joined one. */
export function joinedCharacterOf(
  association: ISocketAssociation | undefined,
): IJoinedCharacterReference | null {
  if (
    !association?.character_id ||
    !association.character_name ||
    !association.character_appearance
  ) {
    return null;
  }
  return {
    character_id: association.character_id,
    character_name: association.character_name,
    character_appearance: association.character_appearance,
  };
}

/** The player an association plays as, if it has joined a world. */
export function connectedPlayerOf(
  association: ISocketAssociation | undefined,
): IConnectedPlayer | null {
  if (!association?.character_name) {
    return null;
  }
  return {
    uid: association.uid,
    world_id: association.world_id,
    character_name: association.character_name,
  };
}

/**
 * Find a player in any world by uid or by the character name other players
 * see them as (case-insensitive; names are unique). Null when nobody
 * matches.
 */
export function findConnectedPlayer(
  associations: TSocketAssociations,
  target: string,
): IConnectedPlayer | null {
  const wanted: string = target.trim().toLowerCase();
  if (!wanted) {
    return null;
  }
  for (const [, association] of associations) {
    const player: IConnectedPlayer | null = connectedPlayerOf(association);
    if (
      player &&
      (player.uid === target || player.character_name.toLowerCase() === wanted)
    ) {
      return player;
    }
  }
  return null;
}

/** The player `uid` as they are playing, or null while they play in no world. */
export function getConnectedPlayer(
  associations: TSocketAssociations,
  uid: string,
): IConnectedPlayer | null {
  for (const [, association] of associations) {
    if (association.uid === uid) {
      const player: IConnectedPlayer | null = connectedPlayerOf(association);
      if (player) {
        return player;
      }
    }
  }
  return null;
}

/** Every world `uid` has a socket in, once each. */
export function worldsPlayedIn(
  associations: TSocketAssociations,
  uid: string,
): string[] {
  const worlds: Set<string> = new Set();
  for (const [, association] of associations) {
    if (association.uid === uid) {
      worlds.add(association.world_id);
    }
  }
  return [...worlds];
}

/**
 * The sockets `uid` plays in `world_id` with (several in insecure dev mode,
 * where clients may share a uid).
 */
export function socketIdsPlaying(
  associations: TSocketAssociations,
  uid: string,
  world_id: string,
): string[] {
  const socketIds: string[] = [];
  for (const [socketId, association] of associations) {
    if (association.uid === uid && association.world_id === world_id) {
      socketIds.push(socketId);
    }
  }
  return socketIds;
}
