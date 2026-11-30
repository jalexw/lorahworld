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
import { VILLAGE_ELDER_NPC_TYPE } from "./npc-types/village-elder";
import { VILLAGE_HUNTER_NPC_TYPE } from "./npc-types/village-hunter";
import { VILLAGE_FARMER_NPC_TYPE } from "./npc-types/village-farmer";
import { VILLAGE_INNKEEPER_NPC_TYPE } from "./npc-types/village-innkeeper";
import { WATCH_CAPTAIN_NPC_TYPE } from "./npc-types/watch-captain";

export const NPC_TYPES: Readonly<Record<NpcTypeId, INpcTypeDefinition>> = {
  wren: WREN_NPC_TYPE,
  elder_maren: ELDER_MAREN_NPC_TYPE,
  captain_brannoc: CAPTAIN_BRANNOC_NPC_TYPE,
  seer_ilsa: SEER_ILSA_NPC_TYPE,
  pip: PIP_NPC_TYPE,
  beekeeper_tobin: BEEKEEPER_TOBIN_NPC_TYPE,
  village_elder: VILLAGE_ELDER_NPC_TYPE,
  village_hunter: VILLAGE_HUNTER_NPC_TYPE,
  village_farmer: VILLAGE_FARMER_NPC_TYPE,
  village_innkeeper: VILLAGE_INNKEEPER_NPC_TYPE,
  watch_captain: WATCH_CAPTAIN_NPC_TYPE,
};

export function getNpcTypeDefinition(npc_type_id: NpcTypeId): INpcTypeDefinition {
  return NPC_TYPES[npc_type_id];
}

/** Every NPC type, in the id list's order. */
export function listNpcTypes(): readonly INpcTypeDefinition[] {
  return npcTypeIds.map((id) => NPC_TYPES[id]);
}
