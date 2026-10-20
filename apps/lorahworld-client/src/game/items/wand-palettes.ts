// wand-palettes.ts
//
// How each wand's held model looks: its colours taken from its hotbar
// icon's recipe (`game/world/textures/wand-sprites`), so the wand in hand
// is the wand in the hotbar — the wood and its shade, the grip, the
// collar, the tip's body, core and glow, the accent — plus what only the
// model needs: which marks the accent makes along the shaft, how bright
// the tip's light is and how metallic the collar.

import { WAND_ITEM_TYPE_IDS, type WandItemTypeId } from "@lorahworld/common/Inventory";
import { WAND_ICON_RECIPES, type WandTipShape } from "@/game/world/textures/wand-sprites";
import { paletteHex } from "./palette-color";

/** What the accent colour marks on the shaft (null: nothing). */
export type WandAccentKind = "flecks" | "rime" | "wire" | "embers" | "knots" | "buds";

export interface IWandModelLook {
  readonly wood: string;
  readonly wood_shade: string;
  readonly grip: string;
  readonly pommel: string;
  readonly collar: string;
  readonly collar_metalness: number;
  readonly tip: WandTipShape;
  /** The tip's dark edge, body, highlight and glowing core. */
  readonly tip_edge: string;
  readonly tip_body: string;
  readonly tip_highlight: string;
  readonly tip_core: string;
  readonly accent: WandAccentKind | null;
  readonly accent_color: string;
  /** The tip's point light (0 for none). */
  readonly glow_intensity: number;
}

interface IWandModelExtras {
  readonly accent: WandAccentKind | null;
  readonly collar_metalness: number;
  readonly glow_intensity: number;
}

const WAND_MODEL_EXTRAS: Record<WandItemTypeId, IWandModelExtras> = {
  mage_wand: { accent: "flecks", collar_metalness: 0.7, glow_intensity: 0.5 },
  frost_wand: { accent: "rime", collar_metalness: 0.5, glow_intensity: 0.5 },
  enchanter_wand: { accent: "wire", collar_metalness: 0.85, glow_intensity: 0.55 },
  ember_wand: { accent: "embers", collar_metalness: 0.3, glow_intensity: 0.6 },
  tide_wand: { accent: null, collar_metalness: 0.4, glow_intensity: 0.5 },
  gale_wand: { accent: null, collar_metalness: 0.2, glow_intensity: 0.35 },
  stone_wand: { accent: "knots", collar_metalness: 0, glow_intensity: 0.2 },
  willow_wand: { accent: "buds", collar_metalness: 0, glow_intensity: 0.5 },
};

/** One wand's model look, from its icon recipe and its extras. */
export function buildWandModelLook(wand_id: WandItemTypeId): IWandModelLook {
  const { palette, tip } = WAND_ICON_RECIPES[wand_id];
  return {
    wood: paletteHex(palette, "w"),
    wood_shade: paletteHex(palette, "W"),
    grip: paletteHex(palette, "g"),
    pommel: paletteHex(palette, "p"),
    collar: paletteHex(palette, "k"),
    tip,
    tip_edge: paletteHex(palette, "t"),
    tip_body: paletteHex(palette, "m"),
    tip_highlight: paletteHex(palette, "l"),
    tip_core: paletteHex(palette, "c"),
    accent_color: paletteHex(palette, "x"),
    ...WAND_MODEL_EXTRAS[wand_id],
  };
}

export const WAND_MODEL_LOOKS: Record<WandItemTypeId, IWandModelLook> = Object.fromEntries(
  WAND_ITEM_TYPE_IDS.map((id) => [id, buildWandModelLook(id)]),
) as Record<WandItemTypeId, IWandModelLook>;
