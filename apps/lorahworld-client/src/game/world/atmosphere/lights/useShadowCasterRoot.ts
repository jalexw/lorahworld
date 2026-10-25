// useShadowCasterRoot.ts
//
// Registers a character's or mob's root group with the shadow casters (see
// `shadow-casters.ts`) while it is mounted, so it throws a shadow when
// shadows are on. Pass `mountKey` when the root only mounts once something
// is known (a mob's type), so the registration follows it.

import { useEffect, type RefObject } from "react";
import type { Object3D } from "three";
import { registerShadowCasterRoot } from "./shadow-casters";

export default function useShadowCasterRoot(
  rootRef: RefObject<Object3D | null>,
  mountKey?: unknown,
): void {
  useEffect(() => {
    const root: Object3D | null = rootRef.current;
    return root ? registerShadowCasterRoot(root) : undefined;
  }, [rootRef, mountKey]);
}
