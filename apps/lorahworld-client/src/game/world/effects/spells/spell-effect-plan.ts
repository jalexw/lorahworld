// spell-effect-plan.ts
//
// What a `spellEffectPlayed` event puts in the world: the spell's own
// visual where it took effect (the caster's feet for a buff or an aura, the
// struck point for a strike — with the way it went, for a chain's leaps or
// a blink), a sparkle on everyone a party aura reached,
// and whether this client hears it. Pure: the event, the local player and a
// lookup of player positions in; plans out.

import type { AnnounceSpellEffectPlayedEvent } from "@lorahworld/common/SocketEvents";
import type { SpellId } from "@lorahworld/common/Combat";
import {
  getSpellVisualStyle,
  type ISpellVisualStyle,
  type SpellVisualKind,
} from "./spell-effect-visuals";

type TVector3 = [number, number, number];

/** One visual to play: which spell's, of what kind, where and how wide. */
export interface ISpellVisualPlan {
  readonly spell_id: SpellId;
  readonly kind: SpellVisualKind;
  readonly position: TVector3;
  /** The reach it is drawn to (0: just the one it plays on). */
  readonly radius: number;
  /** The way the spell went, for one that travels (a chain's leaps, a blink). */
  readonly path?: readonly TVector3[];
}

export type TSpellEffectEventInfo = Pick<
  AnnounceSpellEffectPlayedEvent,
  "spell_id" | "caster" | "position" | "radius" | "targets" | "path"
>;

/** Where a player stands, if this client knows. */
export type TPlayerPositionLookup = (uid: string) => TVector3 | null;

/** How far off a spell's sound still carries to the listener. */
export const SPELL_EFFECT_AUDIBLE_DISTANCE = 28;

/** Every visual `event` plays: its own, then a sparkle per party member it reached. */
export function planSpellEffectVisuals(
  event: TSpellEffectEventInfo,
  lookupPlayerPosition: TPlayerPositionLookup,
  style: ISpellVisualStyle = getSpellVisualStyle(event.spell_id),
): ISpellVisualPlan[] {
  const plans: ISpellVisualPlan[] = [
    {
      spell_id: event.spell_id,
      kind: style.kind,
      position: [...event.position],
      radius: event.radius,
      ...(event.path ? { path: event.path.map((point): TVector3 => [...point]) } : {}),
    },
  ];
  if (!style.marks_targets) {
    return plans;
  }
  const casterUid: string | null = event.caster.kind === "player" ? event.caster.uid : null;
  for (const target of event.targets) {
    if (target.kind !== "player" || target.uid === casterUid) continue;
    const position: TVector3 | null = lookupPlayerPosition(target.uid);
    if (!position) continue;
    plans.push({ spell_id: event.spell_id, kind: "sparkle", position: [...position], radius: 0 });
  }
  return plans;
}

/**
 * Whether this client hears the spell: always when it is the local
 * player's own or reached them, otherwise only within
 * {@link SPELL_EFFECT_AUDIBLE_DISTANCE} of where they stand (a thunderclap
 * across the map would be noise).
 */
export function isSpellEffectAudible(
  event: TSpellEffectEventInfo,
  local_uid: string,
  listener_position: TVector3 | null,
): boolean {
  if (event.caster.kind === "player" && event.caster.uid === local_uid) return true;
  if (event.targets.some((target) => target.kind === "player" && target.uid === local_uid)) {
    return true;
  }
  if (!listener_position) return false;
  const dx: number = event.position[0] - listener_position[0];
  const dy: number = event.position[1] - listener_position[1];
  const dz: number = event.position[2] - listener_position[2];
  return dx * dx + dy * dy + dz * dz <= SPELL_EFFECT_AUDIBLE_DISTANCE * SPELL_EFFECT_AUDIBLE_DISTANCE;
}
