// fishing-log.ts
//
// What happened to the lines out this tick, for the broadcast to tell
// everyone in the world (`fishingLineUpdated`): a line cast, a bite, a
// fish gone, a catch reeled in, a line snapped or dropped — each with the
// line as it stood after it (or null once gone).

import type { FishingCatchId } from "@/Fishing/FishingCatchId";
import type {
  FishingLineSnapshot,
  FishingLineUpdateReason,
} from "@/Fishing/FishingLineState";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";

export interface IFishingCatchAnnouncement {
  catch_id: FishingCatchId;
  item_type_id: ItemTypeId;
  quantity: number;
}

export interface IFishingLogEntry {
  uid: string;
  reason: FishingLineUpdateReason;
  /** The line after the change, or null once it is gone. */
  line: FishingLineSnapshot | null;
  /** What was reeled in (a "caught" entry). */
  catch?: IFishingCatchAnnouncement;
}

export type TFishingLogEntry = IFishingLogEntry;
