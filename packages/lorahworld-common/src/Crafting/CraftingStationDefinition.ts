import type { BlockType } from "@/Blocks/BlockType";
import type { CraftingCategoryId } from "./CraftingCategory";
import type { CraftingStationId } from "./CraftingStationId";

export interface ICraftingStationDefinition {
  readonly station_id: CraftingStationId;
  /** "Workbench". */
  readonly display_name: string;
  /** What is made there, for the dialog and the wiki. */
  readonly description: string;
  /** The blocks that are this station: standing by any one will do. */
  readonly block_types: readonly BlockType[];
  /**
   * The tab the crafting dialog opens on when this station is right
   * clicked; omitted, the category of the station's first recipe.
   */
  readonly opens_on?: CraftingCategoryId;
}
