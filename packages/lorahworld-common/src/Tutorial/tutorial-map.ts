// tutorial-map.ts
//
// The tutorial vale, drawn by hand: one way through, every stretch teaching
// one thing. North (-z) is up, west (-x) on the left, one character per
// block column; the legend is TUTORIAL_MAP_LEGEND. New characters arrive in
// the glade (north-west), follow the gravel path east, climb the ledges
// (jumping onto each — the far side drops back down, so there is no going
// back), go south to the armoury where they are handed their gear, west
// into the training yard to try it on the dummies, and south down the
// gravel to the rift that takes them out into the world.
//
// 40 × 30 tiles — exactly 4 × 3 chunks at the default chunk size, so no
// cell of the vale's chunks lies off the map.

import type { IDungeonTileArea } from "@/Dungeons/DungeonLayout";

/** What each character of the map stands for. */
export const TUTORIAL_MAP_LEGEND = {
  /** A wall of the vale's stone, too tall to climb. */
  wall: "#",
  /** Grass at the vale's floor level. */
  floor: ".",
  /** Floor where new characters arrive (and respawn). */
  entry: "S",
  /** Floor where the rift out of the tutorial stands. */
  exit: "E",
  /** Floor with a brazier (a campfire) burning on it, lighting the night. */
  brazier: "c",
  /** Floor a training dummy is posted on. */
  dummy: "d",
  /** A gravel path at floor level, showing the way. */
  path: "=",
  /** Grass raised one level: a ledge to jump up onto. */
  ledge_1: "1",
  /** Grass raised two levels. */
  ledge_2: "2",
  /** An oak fence (rails joining its neighbours). */
  fence: "f",
  /** A flower. */
  flower: "*",
  /** An oak tree: a trunk three logs tall under a crown of leaves. */
  tree: "t",
  /** A workbench. */
  workbench: "w",
  /** An alchemy table. */
  alchemy_table: "a",
} as const;

export const TUTORIAL_MAP: readonly string[] = [
  "########################################", // 0
  "#c..........c########c..1111222222....c#", // 1
  "#..*......t..########...1111222222.....#", // 2
  "#.*..........########...1111222222.....#", // 3
  "#...SSS......========...1111222222.....#", // 4
  "#...SSS......========...1111222222.....#", // 5
  "#...SSS......========...1111222222.....#", // 6
  "#.........*..########...1111222222.....#", // 7
  "#..t.....*...########...1111222222.....#", // 8
  "#c..*.......c########c..1111222222....c#", // 9
  "##################################....##", // 10
  "##################################....##", // 11
  "#c..................c#############....##", // 12
  "#.ffffffffffffffff...#############....##", // 13
  "#....................#####c...........c#", // 14
  "#...d...d...d...d....#####.............#", // 15
  "#......................................#", // 16
  "#..............................w.a.....#", // 17
  "#......................................#", // 18
  "#.*................*.#####.............#", // 19
  "#....................#####c...........c#", // 20
  "#....................###################", // 21
  "#c......====........c###################", // 22
  "########====############################", // 23
  "########====############################", // 24
  "#c......====........c###################", // 25
  "#.........E..........###################", // 26
  "#....................###################", // 27
  "#c..*..............*c###################", // 28
  "########################################", // 29
];

/** The stretches of the course a tutorial step asks a player to reach. */
export const tutorialAreaIds = ["glade_exit", "ledge_top", "armoury"] as const satisfies readonly string[];

export type TutorialAreaId = (typeof tutorialAreaIds)[number];

/**
 * Where each area lies on the map: the far end of the path out of the
 * glade, the top ledge, and the armoury hall.
 */
export const TUTORIAL_AREAS: Readonly<Record<TutorialAreaId, IDungeonTileArea>> = {
  glade_exit: { col: 17, row: 4, width: 4, depth: 3 },
  ledge_top: { col: 28, row: 1, width: 6, depth: 9 },
  armoury: { col: 26, row: 14, width: 13, depth: 7 },
};

/** The vale's walls: how tall, and what of. */
export const TUTORIAL_WALL_HEIGHT = 5 as const satisfies number;
