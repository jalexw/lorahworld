"use client";

import { createContext, useContext } from "react";
import useProjectilesStore, {
  type ProjectilesStoreItem,
} from "@/stores/useProjectilesStore";

/**
 * A stand-in projectile for models drawn outside the flight list — the
 * shader warm-up renders each projectile model once, hidden, before any is
 * ever thrown. Null (the default) everywhere in play.
 */
export const ProjectilePreviewContext =
  createContext<ProjectilesStoreItem | null>(null);

/**
 * A projectile model's spawn data: the previewed stand-in when there is
 * one, otherwise the announced projectile from the store (which never
 * changes over its flight).
 */
export default function useProjectile(
  projectile_id: string,
): ProjectilesStoreItem | undefined {
  const preview: ProjectilesStoreItem | null = useContext(ProjectilePreviewContext);
  const stored: ProjectilesStoreItem | undefined = useProjectilesStore((state) =>
    preview ? undefined : state.projectiles[projectile_id],
  );
  return preview ?? stored;
}
