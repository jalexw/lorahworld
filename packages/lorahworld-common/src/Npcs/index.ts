// Npcs — the people standing in a world to talk to: the NPC type registry
// (who they are, how they look, what they say), the dialog trees they
// speak from and the rules of walking one (where a talk begins, which
// replies are offered, what a reply does), an NPC's state in a world and
// the reach a player talks to one from. The server walks every
// conversation (`GameState/simulation/npcs/`); the client draws the NPCs
// and shows the node it is told of.

export { npcTypeIds, isNpcTypeId } from "./NpcTypeId";
export type { NpcTypeId } from "./NpcTypeId";
export type { INpcTypeDefinition } from "./NpcTypeDefinition";
export { NPC_TYPES, getNpcTypeDefinition, listNpcTypes } from "./registry";
export { createNpcIdSchema, createServerNpcStateSchema } from "./ServerNpcState";
export type { ServerNpcState } from "./ServerNpcState";
export { createNpcConversationSchema } from "./NpcConversation";
export type { NpcConversation } from "./NpcConversation";
export { NPC_TALK_REACH, NPC_TALK_VERTICAL_REACH, isWithinNpcTalkReach } from "./npc-reach";
export { getNpcBody } from "./npc-body";
export type { INpcBody } from "./npc-body";
export { MAX_DIALOG_CHOICES, MAX_OFFERED_DIALOG_CHOICES } from "./dialog/DialogDefinition";
export type {
  TDialogCondition,
  TDialogAction,
  IDialogItemGrant,
  IDialogChoice,
  IDialogNode,
  IDialogEntry,
  IDialogDefinition,
} from "./dialog/DialogDefinition";
export {
  isDialogConditionMet,
  dialogEntryNodeId,
  getDialogNode,
  availableDialogChoices,
} from "./dialog/dialog-conditions";
export type { IDialogContext } from "./dialog/dialog-conditions";
export { fillDialogText } from "./dialog/dialog-text";
