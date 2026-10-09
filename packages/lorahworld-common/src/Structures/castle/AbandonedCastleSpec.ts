// AbandonedCastleSpec.ts
//
// An abandoned castle of the overworld: the Demon King's castle plan (see
// `@/Dungeons/castle`) without its moat or its cavern, built of quarriable
// stone on a plinth over whatever ground it found — a thick curtain wall
// whose walk runs all the way round (through the towers and over the gate)
// enclosing a grassy courtyard and the keep, its battlements gapped and its
// towers and keep crumbling, and the chests its garrison left behind still
// full. Everything about a site is rolled from the site's seed (see
// `castle-site.ts`).

import type { ICastleShapeSpec } from "@/Dungeons/castle/CastleLayoutSpec";
import type { LootTableId } from "../loot/LootTable";

export interface IAbandonedCastleSpec {
  /**
   * The castle's architecture; no moat and no rim (it stands on open
   * ground), and a curtain wall thick enough to walk on (its
   * `curtain_wall_thickness`: a battlement row and the walk inside it).
   */
  readonly shape: ICastleShapeSpec;
  /**
   * How many courses the curtain wall stands above the floor — the walk on
   * top of it is this high (towers and keep: the shape's heights).
   */
  readonly wall_height: number;
  /** How many courses high the gate is open; the walk crosses over it. */
  readonly gate_height: number;
  /**
   * How much headroom the walk has where it runs through a tower (the
   * towers must stand at least a course above that).
   */
  readonly wall_walk_headroom: number;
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
