// dungeon-map-text.ts
//
// A dungeon's layout as lines of text for the wiki: walls `#`, floor `·`,
// where you arrive `S`, where the way out opens `E`, braziers `c`, a
// castle's moat `~`, drawbridge `=` and throne `T`, and each
// monster a lower-case letter of its own (the legend says which) — the
// first letter of its name where that is free, else the next free letter
// of it, so a skeleton, a slime and a stone golem in one dungeon never
// share one. A rolled dungeon is shown as one example roll.

import { dungeonTileGround, type IDungeonLayout } from "@lorahworld/common/Dungeons";
import { getMobTypeDefinition, type MobTypeId } from "@lorahworld/common/Combat";

export interface IDungeonMapText {
  rows: string[];
  /** Letter → what it marks, for the monsters on the map. */
  legend: { letter: string; label: string }[];
  /** Symbol → what it marks, for the features this map has (a castle's moat). */
  features: { letter: string; label: string }[];
}

/** The features a layout can show, and how. */
const FEATURE_SYMBOLS = {
  moat: { letter: "~", label: "the moat" },
  drawbridge: { letter: "=", label: "the drawbridge" },
  throne: { letter: "T", label: "the throne" },
} as const;

/** Map letters a monster can never take: the brazier's. */
const RESERVED_MONSTER_LETTERS: ReadonlySet<string> = new Set(["c"]);

/**
 * A letter for each kind of monster, in the order given, all different:
 * the first free one among the initials of its name's words, then the
 * letters of its last word (the "spider" of a cave spider), then the rest
 * of its name's, then the alphabet.
 */
export function assignDungeonMonsterLetters(
  mob_type_ids: readonly MobTypeId[],
): Map<MobTypeId, string> {
  const taken = new Set<string>(RESERVED_MONSTER_LETTERS);
  const letters = new Map<MobTypeId, string>();
  for (const mob_type_id of mob_type_ids) {
    if (letters.has(mob_type_id)) {
      continue;
    }
    const name: string = getMobTypeDefinition(mob_type_id).display_name.toLowerCase();
    const words: string[] = name.split(/[^a-z]+/).filter(Boolean);
    const candidates: string[] = [
      ...words.map((word) => word[0]!),
      ...(words[words.length - 1] ?? ""),
      ...words.join(""),
      ..."abcdefghijklmnopqrstuvwxyz",
    ];
    const letter: string | undefined = candidates.find((candidate) => !taken.has(candidate));
    if (letter === undefined) {
      throw new Error("Ran out of letters to mark a dungeon's monsters with");
    }
    taken.add(letter);
    letters.set(mob_type_id, letter);
  }
  return letters;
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
  const features = new Set<keyof typeof FEATURE_SYMBOLS>();
  if (layout.features) {
    for (let row = 0; row < layout.depth; row++) {
      for (let col = 0; col < layout.width; col++) {
        if (layout.walls[row * layout.width + col] === 0 && dungeonTileGround(layout, "STONE", col, row).level < 0) {
          mark([col, row], FEATURE_SYMBOLS.moat.letter);
          features.add("moat");
        }
      }
    }
    for (const block of layout.features.blocks) {
      if (block.block_type === "DRAWBRIDGE") {
        mark(block.tile, FEATURE_SYMBOLS.drawbridge.letter);
        features.add("drawbridge");
      } else if (block.block_type === "DEMON_THRONE") {
        mark(block.tile, FEATURE_SYMBOLS.throne.letter);
        features.add("throne");
      }
    }
  }
  for (const tile of layout.braziers) mark(tile, "c");
  for (const tile of layout.entry) mark(tile, "S");
  mark(layout.exit, "E");
  const letters = assignDungeonMonsterLetters(
    layout.monsters.map((monster) => monster.mob_type_id),
  );
  for (const { mob_type_id, tile } of layout.monsters) {
    mark(tile, letters.get(mob_type_id)!);
  }
  return {
    rows: grid.map((line) => line.join("")),
    legend: [...letters.entries()].map(([mob_type_id, letter]) => ({
      letter,
      label: getMobTypeDefinition(mob_type_id).display_name,
    })),
    features: [...features].map((feature) => FEATURE_SYMBOLS[feature]),
  };
}
