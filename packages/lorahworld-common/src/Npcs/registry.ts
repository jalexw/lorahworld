// registry.ts
//
// Every NPC type (see `NpcTypeDefinition.ts`), by id.

import type { INpcTypeDefinition } from "./NpcTypeDefinition";
import type { NpcTypeId } from "./NpcTypeId";
import { npcTypeIds } from "./NpcTypeId";
import { WREN_NPC_TYPE } from "./npc-types/wren";
import { ELDER_MAREN_NPC_TYPE } from "./npc-types/elder-maren";
import { CAPTAIN_BRANNOC_NPC_TYPE } from "./npc-types/captain-brannoc";
import { SEER_ILSA_NPC_TYPE } from "./npc-types/seer-ilsa";
import { PIP_NPC_TYPE } from "./npc-types/pip";
import { BEEKEEPER_TOBIN_NPC_TYPE } from "./npc-types/beekeeper-tobin";

export const NPC_TYPES: Readonly<Record<NpcTypeId, INpcTypeDefinition>> = {
  wren: WREN_NPC_TYPE,
  elder_maren: ELDER_MAREN_NPC_TYPE,
  captain_brannoc: CAPTAIN_BRANNOC_NPC_TYPE,
  seer_ilsa: SEER_ILSA_NPC_TYPE,
  pip: PIP_NPC_TYPE,
  beekeeper_tobin: BEEKEEPER_TOBIN_NPC_TYPE,
};

export function getNpcTypeDefinition(npc_type_id: NpcTypeId): INpcTypeDefinition {
  return NPC_TYPES[npc_type_id];
}

/** Every NPC type, in the id list's order. */
export function listNpcTypes(): readonly INpcTypeDefinition[] {
  return npcTypeIds.map((id) => NPC_TYPES[id]);
}
