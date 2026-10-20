// spell-sprites.ts
//
// The icons of the spells the school trees teach and of the wands' own
// spells (the staves' own spells have hand-made PNGs under public/spells),
// hand-drawn as 16×16 palette sprites in each school's colours — the same
// outline / body / highlight / core ramp the comet icons use — and rendered
// into public/spells by `scripts/render-item-icons.ts`. One module per
// school under `spell-sprites/`; this barrel re-exports the record.

export { SPELL_ICON_SPRITES } from "./spell-sprites/registry";
export type { SpellIconSprites } from "./spell-sprites/shared";
export {
  FIRE,
  WATER,
  WIND,
  EARTH,
  LIFE,
  ARCANE,
  FROST,
  ENCHANTMENT,
} from "./spell-sprites/shared";
