// emote-icons.ts
//
// The icon each emote wears in the emote menu and on the wiki. Keyed by
// every emote id, so an emote added to the registry without one does not
// compile.

import {
  Armchair,
  CircleHelp,
  Hand,
  HandHeart,
  Music,
  PartyPopper,
  Pointer,
  ThumbsUp,
  type LucideIcon,
} from "lucide-react";
import type { EmoteId } from "@lorahworld/common/Emotes";

export const EMOTE_ICONS: Readonly<Record<EmoteId, LucideIcon>> = {
  wave: Hand,
  bow: HandHeart,
  cheer: PartyPopper,
  clap: ThumbsUp,
  point: Pointer,
  shrug: CircleHelp,
  dance: Music,
  sit: Armchair,
};
