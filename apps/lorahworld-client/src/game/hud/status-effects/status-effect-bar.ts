// status-effect-bar.ts
//
// The pure view model behind the HUD's status effect bar: the local
// player's active effects (`playerStateUpdated.status_effects`, kept in
// `usePlayerStatesStore`) as chips — icon, name, the seconds left at the
// latest server tick, and a pool's remaining points (a barrier's absorb)
// drawn on the icon. Chips keep the registry's order, so one never jumps
// along the bar while the timers run.

import {
  formatStatusEffectMagnitude,
  getStatusEffectDefinition,
  getStatusEffectSecondsLeft,
  statusEffectIds,
  type StatusEffectId,
} from "@lorahworld/common/StatusEffects";

/** Under this many seconds left a chip blinks: the effect is about to wear off. */
export const STATUS_EFFECT_EXPIRING_SECONDS = 5 as const satisfies number;

/** One active effect as the bar receives it (the wire's shape). */
export interface IStatusEffectBarEntry {
  readonly effect_id: StatusEffectId;
  /** The server tick it wears off at: active while the tick is below it. */
  readonly expires_tick: number;
  /** Its strength now (a barrier's absorb left); absent for the effect's default. */
  readonly magnitude?: number;
}

export interface IStatusEffectBarInput {
  readonly effects: readonly IStatusEffectBarEntry[] | undefined;
  /** The latest server tick the client has heard, or null before any. */
  readonly server_tick: number | null;
  /** Server ticks per second, or null until the server config is known. */
  readonly tickrate: number | null;
}

export interface IStatusEffectChip {
  readonly effect_id: StatusEffectId;
  readonly display_name: string;
  readonly icon_path: string;
  /** Whole seconds left, rounded up — or null while the tick or tickrate is unknown. */
  readonly seconds_left: number | null;
  /** "12s", "1:30" — or null when the time is unknown. */
  readonly time_label: string | null;
  /** Whether it wears off within `STATUS_EFFECT_EXPIRING_SECONDS`. */
  readonly expiring: boolean;
  /** A pool drawn down as it works (a barrier's absorb left), shown on the icon; else null. */
  readonly amount_label: string | null;
  /** One line for screen readers: "Haste, Movement speed +35%, 12 seconds left". */
  readonly label: string;
  /** The hover tooltip: the label's facts and the effect's description. */
  readonly title: string;
}

/** "45s" under a minute, "1:30" from a minute up (whole seconds, rounded up). */
export function formatStatusEffectTimeLeft(seconds: number): string {
  const whole: number = Math.max(0, Math.ceil(seconds));
  if (whole < 60) {
    return `${whole}s`;
  }
  const minutes: number = Math.floor(whole / 60);
  return `${minutes}:${String(whole - minutes * 60).padStart(2, "0")}`;
}

function buildStatusEffectChip(
  entry: IStatusEffectBarEntry,
  seconds_left: number | null,
): IStatusEffectChip {
  const definition = getStatusEffectDefinition(entry.effect_id);
  const magnitude = definition.magnitude;
  const strength: number | null = magnitude ? (entry.magnitude ?? magnitude.default) : null;
  // A pool reads as what is left of it, rounded up: a barrier on its last
  // sliver still shows 1
  const amount_label: string | null =
    magnitude?.format === "points" && strength !== null
      ? formatStatusEffectMagnitude(entry.effect_id, Math.ceil(strength))
      : null;
  const strength_text: string | null =
    magnitude && strength !== null
      ? `${magnitude.label} ${formatStatusEffectMagnitude(entry.effect_id, strength) ?? ""}`.trim()
      : null;
  const time_label: string | null =
    seconds_left === null ? null : formatStatusEffectTimeLeft(seconds_left);
  const time_text: string | null =
    seconds_left === null ? null : `${seconds_left} second${seconds_left === 1 ? "" : "s"} left`;
  const facts: string[] = [definition.display_name, strength_text, time_text].filter(
    (fact): fact is string => fact !== null,
  );
  return {
    effect_id: entry.effect_id,
    display_name: definition.display_name,
    icon_path: definition.icon_path,
    seconds_left,
    time_label,
    expiring: seconds_left !== null && seconds_left <= STATUS_EFFECT_EXPIRING_SECONDS,
    amount_label,
    label: facts.join(", "),
    title: `${facts.join(" · ")}\n${definition.description}`,
  };
}

/**
 * The bar's chips: one per effect still active at the latest server tick
 * (an effect the server has yet to prune shows no longer once its time is
 * up), in the registry's order. With the tick or the tickrate unknown every
 * effect shows, without a time.
 */
export function buildStatusEffectChips({
  effects,
  server_tick,
  tickrate,
}: IStatusEffectBarInput): IStatusEffectChip[] {
  if (!effects || effects.length === 0) {
    return [];
  }
  const timed: boolean = server_tick !== null && tickrate !== null && tickrate > 0;
  return [...effects]
    .sort(
      (a, b) => statusEffectIds.indexOf(a.effect_id) - statusEffectIds.indexOf(b.effect_id),
    )
    .flatMap((entry): IStatusEffectChip[] => {
      if (!timed) {
        return [buildStatusEffectChip(entry, null)];
      }
      const seconds: number = getStatusEffectSecondsLeft(entry, server_tick!, tickrate!);
      return seconds > 0 ? [buildStatusEffectChip(entry, Math.ceil(seconds))] : [];
    });
}

/**
 * What the bar shows, as one string: equal keys draw the same chips, so a
 * component polling the tick re-renders only when a shown second, amount
 * or effect changes.
 */
export function getStatusEffectChipsKey(chips: readonly IStatusEffectChip[]): string {
  return chips
    .map((chip) => `${chip.effect_id}:${chip.time_label ?? ""}:${chip.amount_label ?? ""}`)
    .join("|");
}
