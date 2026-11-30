// npc-log.ts
//
// What talking to NPCs records for the tick pipeline (drained after the
// inputs and after the simulation): where a player's conversation now
// stands, for the broadcast to tell them, and the world's NPCs changing.

/** A player was shown a node of an NPC's dialog — or (`node_id` null) the talk ended. */
export type TNpcDialogLogEntry = {
  kind: "npcDialog";
  uid: string;
  npc_id: string;
  node_id: string | null;
  /** The indices of the replies they are offered (none once it ended). */
  choices: readonly number[];
};

/** The world's NPCs changed (villagers came or went): everyone hears them anew. */
export type TNpcsChangedLogEntry = { kind: "npcsChanged" };

export type TNpcLogEntry = TNpcDialogLogEntry | TNpcsChangedLogEntry;
