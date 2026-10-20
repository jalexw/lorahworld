// spell-sprites/registry.ts — every school's spell icons in one record.

import type { SpellIconSprites } from "./shared";
import { FIRE_SPELL_ICONS } from "./fire";
import { WATER_SPELL_ICONS } from "./water";
import { WIND_SPELL_ICONS } from "./wind";
import { EARTH_SPELL_ICONS } from "./earth";
import { LIFE_SPELL_ICONS } from "./life";
import { ARCANE_SPELL_ICONS } from "./arcane";
import { FROST_SPELL_ICONS } from "./frost";
import { ENCHANTMENT_SPELL_ICONS } from "./enchantment";

/**
 * The sprite-drawn spells' icons, keyed by spell id (see
 * `SpellDefinition.icon_path`). The staves' own spells — fireball,
 * waterball, wind gust, rock blast, healing orb and mend — have hand-made
 * PNGs under public/spells and no entry here.
 */
export const SPELL_ICON_SPRITES: SpellIconSprites = {
  ...FIRE_SPELL_ICONS,
  ...WATER_SPELL_ICONS,
  ...WIND_SPELL_ICONS,
  ...EARTH_SPELL_ICONS,
  ...LIFE_SPELL_ICONS,
  ...ARCANE_SPELL_ICONS,
  ...FROST_SPELL_ICONS,
  ...ENCHANTMENT_SPELL_ICONS,
};
