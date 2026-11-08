// Talking to NPCs (see @/Npcs): beginning a conversation, taking replies
// and doing what they do.

export type { TNpcLogEntry, TNpcDialogLogEntry } from "./npc-log";
export { dialogContextFor } from "./npc-dialog-context";
export { runDialogActions, type INpcDialogActionOpts } from "./npc-dialog-actions";
export {
  resolveTalkToNpc,
  resolveChooseDialogOption,
  forgetNpcConversation,
  type INpcDialogOpts,
} from "./apply-npc-dialog";
