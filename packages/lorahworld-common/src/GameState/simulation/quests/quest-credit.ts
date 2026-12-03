// quest-credit.ts
//
// Counting the objectives the server sees happen: a mob slain by a
// player's killing blow counts for that player's slaying quests that ask
// for it — and for those of the members of their party standing near (see
// @/Parties PARTY_SHARE_RADIUS); a dungeon cleared counts for the clearing
// quests of everyone in it taking part. Each step forward is a line in the player's chat ("Slime
// Trouble: 3 / 6"), and the last one sends them back to the giver.

import type { MobTypeId } from "@/Combat/MobTypeDefinition";
import type { QuestId } from "@/Quests/QuestId";
import type { IQuestLog } from "@/Quests/QuestLog";
import { getQuestDefinition } from "@/Quests/registry";
import { questObjectiveTarget } from "@/Quests/quest-objectives";
import { creditQuestDungeonClear, creditQuestKill, type IQuestCredit } from "@/Quests/quest-log-changes";
import { getNpcTypeDefinition } from "@/Npcs/registry";
import { playerQuestLog, setPlayerQuestLog } from "./player-quests";
import { listPartyMembersNear } from "../parties";
import type { IQuestSimulationOpts } from "./quest-simulation-opts";

type TQuestCreditOpts = Pick<IQuestSimulationOpts, "state" | "logQuest">;

function applyCredit(opts: TQuestCreditOpts, uid: string, credit: (log: IQuestLog) => IQuestCredit): void {
  const { log, progressed } = credit(playerQuestLog(opts.state, uid));
  if (progressed.length === 0) {
    return;
  }
  setPlayerQuestLog(opts.state, uid, log);
  opts.logQuest({ kind: "questLogUpdated", uid });
  for (const quest_id of progressed) {
    opts.logQuest({ kind: "questMessage", uid, message: describeQuestStep(log, quest_id) });
  }
}

/** "Slime Trouble: 3 / 6", or, once done, where to take it. */
function describeQuestStep(log: IQuestLog, quest_id: QuestId): string {
  const quest = getQuestDefinition(quest_id);
  const progress = log.active.find((entry) => entry.quest_id === quest_id)?.progress ?? 0;
  const target = questObjectiveTarget(quest.objective);
  if (progress < target) {
    return `${quest.display_name}: ${progress} / ${target}`;
  }
  const giver = getNpcTypeDefinition(quest.giver).display_name;
  return `${quest.display_name}: done! Return to the ${giver} of any village to hand it in.`;
}

/** A mob slain by this player's killing blow. */
export function creditPlayerQuestKill(opts: TQuestCreditOpts, uid: string, mob_type_id: MobTypeId): void {
  applyCredit(opts, uid, (log) => creditQuestKill(log, mob_type_id));
}

/**
 * A mob slain by this player's killing blow, shared with their party: it
 * counts for the killer and for every member of their party in the world
 * standing within PARTY_SHARE_RADIUS of them.
 */
export function creditPartyQuestKill(opts: TQuestCreditOpts, uid: string, mob_type_id: MobTypeId): void {
  creditPlayerQuestKill(opts, uid, mob_type_id);
  for (const member of listPartyMembersNear(opts.state, uid, opts.state.users)) {
    creditPlayerQuestKill(opts, member, mob_type_id);
  }
}

/** A dungeon cleared with these players taking part in it. */
export function creditPlayersQuestDungeonClear(opts: TQuestCreditOpts, uids: readonly string[]): void {
  for (const uid of uids) {
    applyCredit(opts, uid, creditQuestDungeonClear);
  }
}
