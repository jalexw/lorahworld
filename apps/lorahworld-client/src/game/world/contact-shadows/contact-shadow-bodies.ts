// contact-shadow-bodies.ts
//
// The bodies that get a contact shadow: every character, NPC and mob
// registers its root group here while it is mounted (`useContactShadow`),
// and `ContactShadows` walks them once a frame. A body's shadow eases in
// when it appears and out when it is hidden (a dead player's body
// dissolving), so it never pops. A module-level set, like the shadow
// casters' (`atmosphere/lights/shadow-casters.ts`): reading it re-renders
// nothing.

import type { Object3D } from "three";

/** Seconds a body's shadow takes to ease in or out. */
export const CONTACT_SHADOW_EASE_SECONDS = 0.5 as const satisfies number;

export interface IContactShadowBody {
  /** The body's root group: where it is in the world is where its feet are. */
  readonly root: Object3D;
  /** The body's own radius on the ground, in world units. */
  radius: number;
  /** Whether the body is there to cast (false while it is dissolved). */
  shown: boolean;
  /** How much of its shadow shows now, in [0, 1], eased toward `shown`. */
  strength: number;
}

const bodies = new Set<IContactShadowBody>();

/** Register a body while it is mounted; returns the unregister. */
export function registerContactShadowBody(
  root: Object3D,
  radius: number,
  shown: boolean = true,
): { body: IContactShadowBody; unregister: () => void } {
  const body: IContactShadowBody = { root, radius, shown, strength: 0 };
  bodies.add(body);
  return {
    body,
    unregister: (): void => {
      bodies.delete(body);
    },
  };
}

/** The registered bodies (do not hold on to it across frames). */
export function contactShadowBodies(): ReadonlySet<IContactShadowBody> {
  return bodies;
}

/** Ease a body's shadow toward shown or hidden over `delta` seconds; returns its strength. */
export function advanceContactShadowStrength(body: IContactShadowBody, delta: number): number {
  const step: number = Math.max(0, delta) / CONTACT_SHADOW_EASE_SECONDS;
  body.strength = body.shown
    ? Math.min(1, body.strength + step)
    : Math.max(0, body.strength - step);
  return body.strength;
}

/** Whether an object and everything above it in the scene is visible. */
export function isShownInScene(object: Object3D): boolean {
  for (let node: Object3D | null = object; node; node = node.parent) {
    if (!node.visible) {
      return false;
    }
  }
  return true;
}
