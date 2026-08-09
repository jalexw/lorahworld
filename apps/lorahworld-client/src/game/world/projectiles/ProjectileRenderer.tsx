"use client";

import type { ReactElement } from "react";
import useProjectilesStore from "@/stores/useProjectilesStore";
import FireballProjectile from "./FireballProjectile";

/**
 * Renders every projectile in flight. Like the mob list, only the set of
 * projectile ids is subscribed to; each projectile's flight is extrapolated
 * in the frame loop from its immutable spawn data.
 */
export default function ProjectileRenderer(): ReactElement {
  const projectileIdsKey: string = useProjectilesStore((state) =>
    Object.keys(state.projectiles).sort().join("\n"),
  );
  const projectileIds: readonly string[] =
    projectileIdsKey.length > 0 ? projectileIdsKey.split("\n") : [];

  return (
    <>
      {projectileIds.map((projectile_id: string) => (
        <FireballProjectile
          key={projectile_id}
          projectile_id={projectile_id}
        />
      ))}
    </>
  );
}
