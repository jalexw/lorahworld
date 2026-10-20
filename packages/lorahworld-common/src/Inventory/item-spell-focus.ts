// item-spell-focus.ts
//
// What a spell focus is and how it shapes the spells cast through it. Two
// forms: a staff — the spells as the registry has them — and a wand, a
// light one-handed focus that casts quicker but softer: every spell
// through it recovers sooner and hits (or mends) less. The mana each cast
// costs is the same, so a wand burns mana faster for a little more damage
// over time; a staff makes the most of every drop.

export const spellFocusForms = ["staff", "wand"] as const satisfies readonly string[];

export type SpellFocusForm = (typeof spellFocusForms)[number];

export interface IItemSpellFocus {
  readonly form: SpellFocusForm;
  /** Scales the damage and healing of every spell cast through it. */
  readonly power_multiplier: number;
  /** Scales the cooldown (and recast) every cast through it starts. */
  readonly cooldown_multiplier: number;
  /** Scales the mana every cast through it costs. */
  readonly mana_cost_multiplier: number;
}

/** A staff: the spells exactly as the registry has them. */
export const STAFF_SPELL_FOCUS: IItemSpellFocus = {
  form: "staff",
  power_multiplier: 1,
  cooldown_multiplier: 1,
  mana_cost_multiplier: 1,
};

/** A wand: 30% quicker to cast again, 20% softer. */
export const WAND_SPELL_FOCUS: IItemSpellFocus = {
  form: "wand",
  power_multiplier: 0.8,
  cooldown_multiplier: 0.7,
  mana_cost_multiplier: 1,
};

export const SPELL_FOCUS_FORM_NAMES: Record<SpellFocusForm, string> = {
  staff: "Staff",
  wand: "Wand",
};
