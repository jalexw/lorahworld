// shepherd-wiki-stats.ts
//
// What the wiki says about wool, shears, dyes and beds: a woolly mob's
// fleece on its mob entry (what shearing gives, how fast it grows back,
// what it sheds when slain unshorn — `MobTypeDefinition.fleece`), the
// animals an item is sheared from and what the shears are good for on the
// item entries, a dye's colour, and a bed setting its sleeper's spawn
// point. Straight from the registries.

import {
  SHEARING_REACH,
  listMobTypeDefinitions,
  type IMobFleeceDefinition,
  type MobTypeDefinition,
} from "@lorahworld/common/Combat";
import { getItemTypeDefinition, type ItemTypeId } from "@lorahworld/common/Inventory";
import { findDyeForItemType } from "@lorahworld/common/Dyes";
import { isBedBlockType, type BlockType } from "@lorahworld/common/Blocks";
import type { WikiStat } from "./wiki-stat-list";
import { formatDistance, formatDuration } from "./stat-formatting";

/** "1–3", "2". */
function describeRange([min, max]: readonly [number, number]): string {
  return max > min ? `${min}–${max}` : String(min);
}

/** "1–3 Wool, grows back in 4 min". */
function describeFleece(fleece: IMobFleeceDefinition): string {
  const item = getItemTypeDefinition(fleece.item_type_id).display_name;
  return `${describeRange(fleece.shear_quantity)} ${item}, grows back in ${formatDuration(fleece.regrow_seconds)}`;
}

/** A woolly mob's shearing rows, or none. */
export function describeMobFleece(definition: MobTypeDefinition): WikiStat[] {
  const fleece = definition.fleece;
  if (!fleece) {
    return [];
  }
  const item = getItemTypeDefinition(fleece.item_type_id).display_name;
  return [
    {
      label: "Shearing",
      value: describeFleece(fleece),
      hint: "Right click it with shears in hand; it stays shorn — and calm — until its fleece has grown back",
    },
    {
      label: "Sheds when slain",
      value: `${describeRange(fleece.slain_quantity)} ${item}`,
      hint: "Beside its other drops, unless it was shorn — shearing gives more",
    },
  ];
}

/** The mobs an item is sheared from. */
export function listMobsShornForItem(item_type_id: ItemTypeId): MobTypeDefinition[] {
  return listMobTypeDefinitions().filter((mob) => mob.fleece?.item_type_id === item_type_id);
}

/** An item's "Sheared from" row, or null for one no mob grows. */
export function describeItemFleeceSources(item_type_id: ItemTypeId): WikiStat | null {
  const mobs = listMobsShornForItem(item_type_id);
  if (mobs.length === 0) {
    return null;
  }
  return {
    label: "Sheared from",
    value: mobs.map((mob) => `${mob.display_name} (${describeFleece(mob.fleece!)})`).join(", "),
    hint: "Right click the animal with shears; one slain unshorn sheds a little too",
  };
}

/** The shears' rows: what they shear, and from how far. */
export function buildShearsWikiStats(): WikiStat[] {
  const woolly = listMobTypeDefinitions().filter((mob) => mob.fleece !== undefined);
  return [
    {
      label: "Shears",
      value: woolly.map((mob) => mob.display_name).join(", "),
      hint: "Right click a woolly animal with them in hand to shear it",
    },
    {
      label: "Reach",
      value: formatDistance(SHEARING_REACH),
      hint: "How close the animal must be",
    },
  ];
}

/** A dye's "Dyes cloth" row, or null for anything that is not a dye. */
export function describeItemDye(item_type_id: ItemTypeId): WikiStat | null {
  const dye = findDyeForItemType(item_type_id);
  if (!dye) {
    return null;
  }
  return {
    label: "Dyes cloth",
    value: dye.color,
    hint: "Pick it up in the inventory and click a garment that takes a dye — carried or worn — to colour it; one pouch dyes one garment",
  };
}

/** A bed's "Spawn point" row, or none for any other block. */
export function describeBedBlock(block_type: BlockType): WikiStat[] {
  if (!isBedBlockType(block_type)) {
    return [];
  }
  return [
    {
      label: "Spawn point",
      value: "Right click to sleep here",
      hint: "Makes it your spawn point in this world: when you fall, you wake beside it for as long as it stands",
    },
  ];
}
