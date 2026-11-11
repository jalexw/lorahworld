"use client";

import { useEffect } from "react";
import type {
  AnnounceEntityDamagedEvent,
  AnnounceEntityHealedEvent,
  AnnounceMobDespawnedEvent,
  AnnounceMobStateEvent,
  AnnounceProjectileRemovedEvent,
  AnnounceProjectileSpawnedEvent,
} from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useMobsStore from "@/stores/useMobsStore";
import useProjectilesStore from "@/stores/useProjectilesStore";
import useCombatEffectsStore from "@/stores/useCombatEffectsStore";
import useLocalPlayerCombatStore from "@/stores/useLocalPlayerCombatStore";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { getMobTypeDefinition, type TCombatEntityRef } from "@lorahworld/common/Combat";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import { rememberFight } from "@/game/audio/music/fight-memory";
import { getProjectileModel } from "@/game/world/projectiles/projectile-models";

/** Whether an entity is a hostile monster this client knows of (not an animal, not a training dummy). */
function isHostileMob(entity: TCombatEntityRef): boolean {
  if (entity.kind !== "mob") {
    return false;
  }
  const mob = useMobsStore.getState().mobs[entity.mob_id];
  return mob !== undefined && getMobTypeDefinition(mob.mob_type_id).temperament === "hostile";
}

/**
 * Subscribes to every combat-related server event: per-tick mob snapshots,
 * mob despawns, projectile spawns/removals, and damage and healing
 * notifications. State flows into the mob/projectile/effect stores, which
 * the scene renders from; damage to the local player additionally plays the
 * take-damage sound, and healing landing on them the heal chime. A blow
 * traded with a monster (or the local player hurt by another) is noted for
 * the music (`fight-memory.ts`), which turns to its battle sections.
 */
export default function useHandleCombatEvents(): void {
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onMobStateUpdated(event: AnnounceMobStateEvent): void {
      if (cancel) return;
      useMobsStore.getState().setMobState(event);
    }

    function onMobDespawned(event: AnnounceMobDespawnedEvent): void {
      if (cancel) return;
      useMobsStore.getState().removeMob(event.mob_id);
      if (event.reason === "died") {
        useCombatEffectsStore
          .getState()
          .spawnEffect("mob_death", event.position);
      }
    }

    function onProjectileSpawned(event: AnnounceProjectileSpawnedEvent): void {
      if (cancel) return;
      useProjectilesStore.getState().setProjectile(event);
    }

    function onProjectileRemoved(event: AnnounceProjectileRemovedEvent): void {
      if (cancel) return;
      // The removal names only the projectile; its type (and so which burst
      // to play) comes from the spawn data still in the store
      const projectile =
        useProjectilesStore.getState().projectiles[event.projectile_id];
      useProjectilesStore.getState().removeProjectile(event.projectile_id);
      if (event.reason === "hit" && projectile) {
        useCombatEffectsStore
          .getState()
          .spawnEffect(
            getProjectileModel(projectile.projectile_type_id).impact_effect,
            event.position,
          );
      }
    }

    function onEntityDamaged(event: AnnounceEntityDamagedEvent): void {
      if (cancel) return;
      const hurt_by_another: boolean =
        event.target.kind === "player" &&
        event.target.uid === uid &&
        !(event.source.kind === "player" && event.source.uid === uid);
      if (hurt_by_another || isHostileMob(event.source) || isHostileMob(event.target)) {
        rememberFight(event.position);
      }
      if (event.target.kind === "mob") {
        useMobsStore.getState().markMobDamaged(event.target.mob_id);
      } else if (event.target.uid === uid) {
        useLocalPlayerCombatStore.getState().markLocalPlayerDamaged();
        playSoundEffect("take_damage");
      }
    }

    function onEntityHealed(event: AnnounceEntityHealedEvent): void {
      if (cancel) return;
      // A glow blooms from whoever was mended, mob or player alike
      useCombatEffectsStore.getState().spawnEffect("heal_glow", event.position);
      if (event.target.kind === "player" && event.target.uid === uid) {
        playSoundEffect("healed");
      }
    }

    connection.io.on("mobStateUpdated", onMobStateUpdated);
    connection.io.on("mobDespawned", onMobDespawned);
    connection.io.on("projectileSpawned", onProjectileSpawned);
    connection.io.on("projectileRemoved", onProjectileRemoved);
    connection.io.on("entityDamaged", onEntityDamaged);
    connection.io.on("entityHealed", onEntityHealed);

    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("mobStateUpdated", onMobStateUpdated);
      connection.io.off("mobDespawned", onMobDespawned);
      connection.io.off("projectileSpawned", onProjectileSpawned);
      connection.io.off("projectileRemoved", onProjectileRemoved);
      connection.io.off("entityDamaged", onEntityDamaged);
      connection.io.off("entityHealed", onEntityHealed);
    };
  }, [connectionRef, uid]);
}
