// AbandonedCastleSpec.ts
//
// An abandoned castle of the overworld: the Demon King's castle plan (see
// `@/Dungeons/castle`) rolled smaller, without its moat or its cavern, and
// built of quarriable stone on a plinth over whatever ground it found —
// crumbling, its battlements gapped, grass growing through its paving, and
// the chests its garrison left behind still full. Everything about a site
// is rolled from the site's seed (see `castle-site.ts`).

import type { ICastleShapeSpec } from "@/Dungeons/castle/CastleLayoutSpec";
import type { LootTableId } from "../loot/LootTable";

export interface IAbandonedCastleSpec {
  /** The castle's architecture; no moat and no rim (it stands on open ground). */
  readonly shape: ICastleShapeSpec;
  /** How many courses the curtain wall stands above the floor (towers and keep: the shape's heights). */
  readonly wall_height: number;
  /**
   * How far (in height levels) the ground under a site may fall below its
   * highest point: the castle's plinth makes up the difference, and rougher
   * ground than this builds no castle.
   */
  readonly max_foundation_levels: number;
  /** What the chest at the head of the great hall is filled from. */
  readonly treasure_loot: LootTableId;
  /** What the chests in the courtyards and the hall are filled from... */
  readonly storeroom_loot: LootTableId;
  /** ...and how many of them there are (inclusive range). */
  readonly storeroom_chests: readonly [min: number, max: number];
}
