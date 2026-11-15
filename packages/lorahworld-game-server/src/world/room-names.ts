// room-names.ts
//
// Socket.IO room naming for worlds. Every socket in a world sits in the
// world's room (world-wide broadcasts) AND in a per-player room keyed by its
// uid (targeted sends, e.g. streaming terrain chunks only to the player who
// needs them). Two sockets sharing a uid (insecure dev mode) share the
// player room, which is the intended semantics — they are the same player.

import type { WorldId } from "@lorahworld/common/WorldDefinition";

export function worldRoomName(worldId: WorldId): string {
  return `world:${worldId}`;
}

export function playerRoomName(worldId: WorldId, uid: string): string {
  return `world:${worldId}:player:${uid}`;
}
