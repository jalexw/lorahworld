// dungeon-layout-wiki-stats.ts
//
// The wiki's stats on how a dungeon is laid out, by kind of layout: a
// hand-drawn map's size and roster, a rolled dungeon's chambers and
// corridors, a rolled castle's walls, moat, courtyards and throne room.

import {
  parseDungeonMap,
  type ICastleDungeonLayoutSpec,
  type IDungeonTypeDefinition,
  type IFixedDungeonLayoutSpec,
  type IProceduralDungeonLayoutSpec,
} from "@lorahworld/common/Dungeons";
import { getMobTypeDefinition } from "@lorahworld/common/Combat";
import type { WikiStat } from "./wiki-stat-list";

const range = ([min, max]: readonly [number, number]): string =>
  min === max ? String(min) : `${min}–${max}`;

function fixedLayoutStats(spec: IFixedDungeonLayoutSpec): WikiStat[] {
  const layout = parseDungeonMap(spec);
  return [
    { label: "Layout", value: "Hand-drawn", hint: "The same halls in every dungeon of its kind" },
    { label: "Size", value: `${layout.width} × ${layout.depth} blocks` },
    { label: "Monsters", value: String(layout.monsters.length), hint: "Posted in the same places every time" },
  ];
}

function proceduralLayoutStats(spec: IProceduralDungeonLayoutSpec): WikiStat[] {
  return [
    { label: "Layout", value: "Rolled", hint: "A fresh maze of chambers and corridors behind every rift" },
    { label: "Size", value: `${spec.width} × ${spec.depth} blocks` },
    {
      label: "Chambers",
      value: `${range(spec.room_count)}, ${range(spec.room_size)} blocks across`,
      hint: `Joined by corridors ${spec.corridor_width} blocks wide; you arrive in one, the deepest holds the way out`,
    },
    {
      label: "Monsters per chamber",
      value: range(spec.monsters_per_room),
      hint: "Every chamber but the one you arrive in",
    },
  ];
}

function castleLayoutStats(spec: ICastleDungeonLayoutSpec, wall_height: number): WikiStat[] {
  const guard: string = getMobTypeDefinition(spec.gate_guard).display_name;
  return [
    {
      label: "Layout",
      value: "Rolled castle",
      hint: "A fresh castle behind every rift: its size, courtyards, towers and keep rolled anew",
    },
    {
      label: "Castle",
      value: `${range(spec.castle_width)} × ${range(spec.castle_depth)} blocks`,
      hint: `Curtain walls ${wall_height} high, towers ${spec.tower_height}, the keep ${spec.keep_height} — crenellated all round`,
    },
    {
      label: "Moat",
      value: `${range(spec.moat_width)} wide, ${spec.moat_depth} deep`,
      hint: "Crossed by the drawbridge; too deep to jump out of but at the steps along its outer bank",
    },
    {
      label: "Courtyards",
      value: range(spec.wards),
      hint: `Each walled off from the next, its gate kept by two of the ${guard}s`,
    },
    { label: "Monsters per courtyard", value: range(spec.ward_monsters) },
    {
      label: "Throne room",
      value: `${range(spec.throne_room_width)} × ${range(spec.throne_room_depth)} blocks`,
      hint: `In the keep: the boss before the throne, and a court of ${range(spec.court_size)}`,
    },
  ];
}

export function buildDungeonLayoutWikiStats(definition: IDungeonTypeDefinition): WikiStat[] {
  const spec = definition.layout;
  switch (spec.kind) {
    case "fixed":
      return fixedLayoutStats(spec);
    case "procedural":
      return proceduralLayoutStats(spec);
    case "castle":
      return castleLayoutStats(spec, definition.wall_height);
  }
}
