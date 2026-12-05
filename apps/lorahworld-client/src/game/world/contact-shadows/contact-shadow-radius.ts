// contact-shadow-radius.ts
//
// How wide a body's contact shadow is: its own radius on the ground, from
// what is already known about it — a character's standing height (a rig's
// width scales with its height) and a mob type's hit sphere. Pure.

import { getMobTypeDefinition, type MobTypeId } from "@lorahworld/common/Combat";
import { getCharacterStandingHeight, type PlayerAppearanceDefinition } from "@lorahworld/common/player";

/** A character's radius on the ground as a share of how tall it stands. */
export const CHARACTER_CONTACT_SHADOW_RADIUS_PER_HEIGHT = 0.25 as const satisfies number;
/** A mob's radius on the ground as a share of its hit sphere's (which spans its height). */
export const MOB_CONTACT_SHADOW_RADIUS_PER_HIT_RADIUS = 0.75 as const satisfies number;

/** The radius on the ground of a character (a player or an NPC) of this appearance. */
export function characterContactShadowRadius(appearance: PlayerAppearanceDefinition): number {
  return getCharacterStandingHeight(appearance) * CHARACTER_CONTACT_SHADOW_RADIUS_PER_HEIGHT;
}

/** The radius on the ground of a mob of this type. */
export function mobContactShadowRadius(mob_type_id: MobTypeId): number {
  return getMobTypeDefinition(mob_type_id).hit_radius * MOB_CONTACT_SHADOW_RADIUS_PER_HIT_RADIUS;
}
