"use client";

import type { ReactElement } from "react";
import type { ServerNpcState } from "@lorahworld/common/Npcs";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useNpcsStore from "@/stores/useNpcsStore";
import useTutorialStatusStore from "@/stores/useTutorialStatusStore";
import { questNpcTypeId } from "@/game/npcs/npc-quest-marker";
import NpcCharacter from "./NpcCharacter";

/**
 * Every NPC standing in the world (`useNpcsStore`, from the server's
 * `npcsInWorld`), each on the character rig — the one the player's
 * tutorial step sends them to talk to marked with a gold "!".
 */
export default function NpcsRenderer(): ReactElement {
  const uid: string = useActiveUserUid();
  const npcs = useNpcsStore((state) => state.npcs);
  const quest = useTutorialStatusStore((state) => questNpcTypeId(state.status));
  return (
    <>
      {Object.values(npcs).map((npc: ServerNpcState) => (
        <NpcCharacter key={npc.npc_id} npc={npc} uid={uid} quest={npc.npc_type_id === quest} />
      ))}
    </>
  );
}
