"use client";

import type { ReactElement } from "react";
import type { ProjectileTypeId } from "@lorahworld/common/Combat";
import useProjectilesStore from "@/stores/useProjectilesStore";
import { getProjectileModel } from "./projectile-models";

interface ProjectileEntry {
  projectile_id: string;
  projectile_type_id: ProjectileTypeId;
}

/**
 * Renders every projectile in flight with the model registered for its
 * type. Like the mob list, only the set of projectile ids (and their
 * types, fixed for a projectile's lifetime) is subscribed to; each
 * projectile's flight is extrapolated in the frame loop from its immutable
 * spawn data.
 */
export default function ProjectileRenderer(): ReactElement {
  const projectilesKey: string = useProjectilesStore((state) =>
    Object.values(state.projectiles)
      .map(
        (projectile) =>
          `${projectile.projectile_id}\t${projectile.projectile_type_id}`,
      )
      .sort()
      .join("\n"),
  );
  const projectiles: readonly ProjectileEntry[] =
    projectilesKey.length > 0
      ? projectilesKey.split("\n").map((line: string): ProjectileEntry => {
          const [projectile_id, projectile_type_id] = line.split("\t");
          return {
            projectile_id: projectile_id!,
            projectile_type_id: projectile_type_id as ProjectileTypeId,
          };
        })
      : [];

  return (
    <>
      {projectiles.map(({ projectile_id, projectile_type_id }) => {
        const { Model } = getProjectileModel(projectile_type_id);
        return <Model key={projectile_id} projectile_id={projectile_id} />;
      })}
    </>
  );
}
