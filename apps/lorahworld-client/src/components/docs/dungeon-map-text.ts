// dungeon-map-text.ts
//
// A dungeon's layout as lines of text for the wiki: walls `#`, floor `·`,
// where you arrive `S`, where the way out opens `E`, braziers `c`, and each
// monster the first letter of its kind (the legend says which). A rolled
// dungeon is shown as one example roll.

import type { IDungeonLayout } from "@lorahworld/common/Dungeons";
import { getMobTypeDefinition, type MobTypeId } from "@lorahworld/common/Combat";

export interface IDungeonMapText {
  rows: string[];
  /** Letter → what it marks, for the monsters on the map. */
  legend: { letter: string; label: string }[];
}

export function renderDungeonMapText(layout: IDungeonLayout): IDungeonMapText {
  const grid: string[][] = [];
  for (let row = 0; row < layout.depth; row++) {
    const line: string[] = [];
    for (let col = 0; col < layout.width; col++) {
      line.push(layout.walls[row * layout.width + col] === 1 ? "#" : "·");
    }
    grid.push(line);
  }
  const mark = ([col, row]: readonly [number, number], letter: string): void => {
    const line = grid[row];
    if (line && col >= 0 && col < line.length) {
      line[col] = letter;
    }
  };
  for (const tile of layout.braziers) mark(tile, "c");
  for (const tile of layout.entry) mark(tile, "S");
  mark(layout.exit, "E");
  const letters = new Map<MobTypeId, string>();
  for (const { mob_type_id, tile } of layout.monsters) {
    const letter: string = mob_type_id.charAt(0).toLowerCase();
    letters.set(mob_type_id, letter);
    mark(tile, letter);
  }
  return {
    rows: grid.map((line) => line.join("")),
    legend: [...letters.entries()].map(([mob_type_id, letter]) => ({
      letter,
      label: getMobTypeDefinition(mob_type_id).display_name,
    })),
  };
}
