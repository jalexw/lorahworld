// grimoire-palettes.ts
//
// How each grimoire's held model looks: its colours taken from its hotbar
// icon's recipe (`game/world/textures/grimoire-sprites`) — the cover and
// its lit edge, the spine, the bands and corner fittings, the pages, the
// clasp and its buckle — so the book in hand is the book in the hotbar,
// plus how brightly its emblem and its clasp glow (the emblem itself is the
// icon's, worn as a decal: `getGrimoireEmblemTexture`).

import {
  GRIMOIRE_ITEM_TYPE_IDS,
  type GrimoireItemTypeId,
} from "@lorahworld/common/Inventory";
import { GRIMOIRE_ICON_RECIPES } from "@/game/world/textures/grimoire-sprites";
import { paletteHex } from "./palette-color";

export interface IGrimoireModelLook {
  readonly cover: string;
  readonly cover_edge: string;
  readonly spine: string;
  readonly bands: string;
  readonly pages: string;
  readonly clasp: string;
  readonly buckle: string;
  /** Emissive strength of the emblem (it glows in its own colours). */
  readonly emblem_glow: number;
  /** Emissive strength of the clasp (a crackling clasp glows). */
  readonly clasp_glow: number;
}

interface IGrimoireModelExtras {
  readonly emblem_glow: number;
  readonly clasp_glow: number;
}

const GRIMOIRE_MODEL_EXTRAS: Record<GrimoireItemTypeId, IGrimoireModelExtras> = {
  grimoire_hellfire: { emblem_glow: 0.6, clasp_glow: 0 },
  grimoire_maelstrom: { emblem_glow: 0.3, clasp_glow: 0 },
  grimoire_waldgose: { emblem_glow: 0.2, clasp_glow: 0 },
  grimoire_earthquake: { emblem_glow: 0, clasp_glow: 0 },
  grimoire_sanctuary: { emblem_glow: 0.3, clasp_glow: 0 },
  grimoire_sorganeil: { emblem_glow: 0.5, clasp_glow: 0 },
  grimoire_catastravia: { emblem_glow: 0.4, clasp_glow: 0 },
  grimoire_judradjim: { emblem_glow: 0.6, clasp_glow: 1.2 },
  grimoire_blizzard: { emblem_glow: 0.3, clasp_glow: 0 },
  grimoire_wayfarers_blessing: { emblem_glow: 0.2, clasp_glow: 0 },
};

/** One grimoire's model look, from its icon recipe and its extras. */
export function buildGrimoireModelLook(grimoire_id: GrimoireItemTypeId): IGrimoireModelLook {
  const { palette } = GRIMOIRE_ICON_RECIPES[grimoire_id];
  return {
    cover: paletteHex(palette, "b"),
    cover_edge: paletteHex(palette, "B"),
    spine: paletteHex(palette, "s"),
    bands: paletteHex(palette, "S"),
    pages: paletteHex(palette, "P"),
    clasp: paletteHex(palette, "k"),
    buckle: paletteHex(palette, "K"),
    ...GRIMOIRE_MODEL_EXTRAS[grimoire_id],
  };
}

export const GRIMOIRE_MODEL_LOOKS: Record<GrimoireItemTypeId, IGrimoireModelLook> =
  Object.fromEntries(
    GRIMOIRE_ITEM_TYPE_IDS.map((id) => [id, buildGrimoireModelLook(id)]),
  ) as Record<GrimoireItemTypeId, IGrimoireModelLook>;
