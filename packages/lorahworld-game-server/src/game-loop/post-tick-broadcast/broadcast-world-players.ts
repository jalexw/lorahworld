// broadcast-world-players.ts
//
// Who is in the world: the whole list (`worldPlayerList`) whenever someone
// came or went this tick, and each arrival (`playerJoinedWorld`) with the
// character they play.

import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { AnnouncePlayerJoinedWorldEvent } from "@lorahworld/common/SocketEvents";
import type { IBroadcastContext } from "./broadcast-context";
import type { IPostTickBroadcastOptions } from "./IPostTickBroadcastOptions";

export interface ICharacterIdentity {
  character_id: string;
  character_name: string;
  appearance: PlayerAppearanceDefinition;
}

/** Who a player in the world plays as: every joined player has all of it, so a gap throws. */
export function requireCharacterIdentity(
  state: Pick<
    ILorahworldServerGameState,
    "player_character_ids" | "player_character_names" | "player_appearances"
  >,
  uid: string,
): ICharacterIdentity {
  const character_id: string | null | undefined = state.player_character_ids[uid];
  if (!character_id) {
    throw new Error(`Failed to load character id for player: '${uid}'`);
  }
  const character_name: string | null | undefined = state.player_character_names[uid];
  if (!character_name) {
    throw new Error(`Failed to load character name for player: '${uid}'`);
  }
  const appearance: PlayerAppearanceDefinition | null | undefined = state.player_appearances[uid];
  if (!appearance) {
    throw new Error(`Failed to load player appearance definition for player: '${uid}'`);
  }
  return { character_id, character_name, appearance };
}

export function didPlayerCountChangeThisTick({
  justJoinedPlayers,
  justRemovedPlayers,
}: Pick<IPostTickBroadcastOptions, "justJoinedPlayers" | "justRemovedPlayers">): boolean {
  return justJoinedPlayers.size !== 0 || justRemovedPlayers.size !== 0;
}

export function broadcastWorldPlayerList(
  ctx: Pick<IBroadcastContext, "broadcaster" | "state" | "world_id" | "server_tick" | "server_timestamp">,
): void {
  const { state } = ctx;
  ctx.broadcaster.worldPlayerList({
    type: "worldPlayerList",
    server_tick: ctx.server_tick,
    server_timestamp: ctx.server_timestamp,
    world: ctx.world_id,
    players: state.users.map((uid) => {
      const { character_id, character_name, appearance } = requireCharacterIdentity(state, uid);
      return { uid, character_id, character_name, character_appearance: appearance };
    }),
  });
}

export function announcePlayerJoinedWorld(
  ctx: Pick<IBroadcastContext, "broadcaster" | "state" | "logger">,
  uid: string,
): void {
  ctx.logger.verbose(`Emitting event for new player joining the server: '${uid}'`);
  ctx.broadcaster.playerJoinedWorld({
    ...requireCharacterIdentity(ctx.state, uid),
    uid,
    type: "playerJoinedWorld",
  } satisfies AnnouncePlayerJoinedWorldEvent);
}
