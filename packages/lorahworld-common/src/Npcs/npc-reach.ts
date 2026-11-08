// npc-reach.ts
//
// How close a player has to stand to an NPC to talk to them: the server's
// rule (a conversation begun or a reply picked out of earshot is refused,
// and ends the talk), mirrored by the client's aim so it never offers a
// talk the server would turn down.

/** How far (horizontally, feet to feet) a player may stand from an NPC they talk to. */
export const NPC_TALK_REACH = 4.5 as const satisfies number;
/** How far above or below them. */
export const NPC_TALK_VERTICAL_REACH = 3 as const satisfies number;

export function isWithinNpcTalkReach(
  player_position: readonly [number, number, number],
  npc_position: readonly [number, number, number],
  reach: number = NPC_TALK_REACH,
): boolean {
  const dx: number = player_position[0] - npc_position[0];
  const dz: number = player_position[2] - npc_position[2];
  return (
    dx * dx + dz * dz <= reach * reach &&
    Math.abs(player_position[1] - npc_position[1]) <= NPC_TALK_VERTICAL_REACH
  );
}
