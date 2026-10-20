"use client";

import { useEffect } from "react";
import type { AnnounceSpellEffectPlayedEvent } from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import useSpellEffectsStore from "@/stores/useSpellEffectsStore";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import { getSpellVisualStyle } from "@/game/world/effects/spells/spell-effect-visuals";
import {
  isSpellEffectAudible,
  planSpellEffectVisuals,
} from "@/game/world/effects/spells/spell-effect-plan";

type TVector3 = [number, number, number];

/** Where a player in this world was last seen, if anywhere. */
function lookupPlayerPosition(uid: string): TVector3 | null {
  return usePlayerMovementsStore.getState().player_positions[uid]?.position ?? null;
}

/**
 * Shows the spells that work without a projectile as they take effect
 * (`spellEffectPlayed`): a buff's sparkle on its caster, an aura's ring
 * over its reach (and a sparkle on everyone it reached), a strike's
 * lightning, flames, whirlpool, tornado, shockwave, frost or snow where it
 * landed, a chain's bolt leaping along the way it went, a blink's flashes
 * at either end — queued on the spell effects store the scene renders from — and
 * plays the spell's sound when it is the local player's, reached them or
 * landed within earshot. The numbers have already landed through the state
 * broadcasts; this is the spectacle. An event naming a world other than
 * the one this client joined (the tail of a world just left) is ignored.
 */
export default function useHandleSpellEffectEvents(): void {
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onSpellEffectPlayed(event: AnnounceSpellEffectPlayedEvent): void {
      if (cancel) return;
      if (useJoinedWorldStore.getState().world !== event.world) {
        return;
      }
      const style = getSpellVisualStyle(event.spell_id);
      useSpellEffectsStore
        .getState()
        .spawnSpellVisuals(planSpellEffectVisuals(event, lookupPlayerPosition, style));
      if (style.sound && isSpellEffectAudible(event, uid, lookupPlayerPosition(uid))) {
        playSoundEffect(style.sound);
      }
    }

    connection.io.on("spellEffectPlayed", onSpellEffectPlayed);
    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("spellEffectPlayed", onSpellEffectPlayed);
    };
  }, [connectionRef, uid]);
}
