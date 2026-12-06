// useContactShadow.ts
//
// Gives a character, NPC or mob a contact shadow (see `ContactShadows`)
// while its root group is mounted. `radius` is the body's own radius on
// the ground; `shown` false eases the shadow away without unmounting (a
// dead player's body dissolving). Pass `mountKey` when the root only
// mounts once something is known (a mob's type), as `useShadowCasterRoot`
// takes it.

import { useEffect, useRef, type RefObject } from "react";
import type { Object3D } from "three";
import { registerContactShadowBody, type IContactShadowBody } from "./contact-shadow-bodies";

export default function useContactShadow(
  rootRef: RefObject<Object3D | null>,
  radius: number,
  shown: boolean = true,
  mountKey?: unknown,
): void {
  const bodyRef = useRef<IContactShadowBody | null>(null);

  // Registered once per mount with the radius and state of that render; the
  // effect below keeps them up to date without registering again
  useEffect(() => {
    const root: Object3D | null = rootRef.current;
    if (!root) {
      return undefined;
    }
    const { body, unregister } = registerContactShadowBody(root, radius, shown);
    bodyRef.current = body;
    return (): void => {
      bodyRef.current = null;
      unregister();
    };
  }, [rootRef, mountKey]);

  useEffect(() => {
    const body = bodyRef.current;
    if (body) {
      body.radius = radius;
      body.shown = shown;
    }
  }, [radius, shown]);
}
