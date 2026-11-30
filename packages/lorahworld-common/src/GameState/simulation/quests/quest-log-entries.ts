// quest-log-entries.ts
//
// What the quests record for the tick pipeline (drained after the inputs
// and after the simulation): a player's quest log changed — the broadcast
// sends them it whole (`questLog`) —, and a line for their chat.

/** A player's quest log changed (taken on, counted, handed in, given up). */
export type TQuestLogUpdatedEntry = { kind: "questLogUpdated"; uid: string };

/** A line for one player's chat ("Quest accepted: ..."). */
export type TQuestMessageEntry = { kind: "questMessage"; uid: string; message: string };

export type TQuestLogEntry = TQuestLogUpdatedEntry | TQuestMessageEntry;
