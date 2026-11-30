"use client";

import { useCallback, type ReactElement } from "react";
import type { ServerNpcState } from "@lorahworld/common/Npcs";
import { countIngredientInSlots, type TCraftingIngredient } from "@lorahworld/common/Crafting";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useNpcsStore from "@/stores/useNpcsStore";
import useTutorialStatusStore from "@/stores/useTutorialStatusStore";
import useQuestLogStore from "@/stores/useQuestLogStore";
import useInventoryStore from "@/stores/useInventoryStore";
import { npcMarker, questNpcTypeId } from "@/game/npcs/npc-quest-marker";
import NpcCharacter from "./NpcCharacter";

/**
 * Every NPC standing in the world (`useNpcsStore`, from the server's
 * `npcsInWorld`), each on the character rig — the one the player's
 * tutorial step sends them to talk to, and every villager with a quest on
 * offer, marked with a gold "!", and a villager waiting for a quest the
 * player has done with a "?".
 */
export default function NpcsRenderer(): ReactElement {
  const uid: string = useActiveUserUid();
  const npcs = useNpcsStore((state) => state.npcs);
  const tutorial = useTutorialStatusStore((state) => questNpcTypeId(state.status));
  const log = useQuestLogStore((state) => state.log);
  const slots = useInventoryStore((state) => state.slots);
  const countIngredient = useCallback(
    (ingredient: TCraftingIngredient): number => countIngredientInSlots(slots, ingredient),
    [slots],
  );
  return (
    <>
      {Object.values(npcs).map((npc: ServerNpcState) => (
        <NpcCharacter
          key={npc.npc_id}
          npc={npc}
          uid={uid}
          marker={npcMarker(npc.npc_type_id, tutorial, log, countIngredient)}
        />
      ))}
    </>
  );
}
