// clear-world-scoped-stores.ts
//
// Forget everything cached about the world this client was playing in:
// its terrain and blocks (with the chunks marked loaded), mobs,
// projectiles, dropped items, other players (what they held, the emotes
// they were acting out, the local player's emote cooldown), its NPCs
// (and any talk with one), the last fight the music heard, cracks, what the local player
// carried there (and their quest log, which the next join sends again), and
// (in a dungeon) how far it was cleared. Run when a world is left for good (a swap, a
// deletion) and again whenever the server announces the next world session
// (`worldJoined`, see begin-world-session.ts) — the second run is the one
// that matters, since events still in flight from the old world keep
// arriving until the server has handled the client's leave.

import useTerrainStore from "@/stores/useTerrainStore";
import useBlocksStore from "@/stores/useBlocksStore";
import useBlockBreakingStore from "@/stores/useBlockBreakingStore";
import useMobsStore from "@/stores/useMobsStore";
import useProjectilesStore from "@/stores/useProjectilesStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import usePlayerSpawnDetailsStore from "@/stores/usePlayerSpawnDetailsStore";
import useDroppedItemsStore from "@/stores/useDroppedItemsStore";
import useInventoryStore from "@/stores/useInventoryStore";
import useSkillsStore from "@/stores/useSkillsStore";
import useLocalPlayerBowStore from "@/stores/useLocalPlayerBowStore";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";
import useDungeonStatusStore from "@/stores/useDungeonStatusStore";
import useTutorialStatusStore from "@/stores/useTutorialStatusStore";
import usePlayerHeldItemsStore from "@/stores/usePlayerHeldItemsStore";
import useNpcsStore from "@/stores/useNpcsStore";
import useNpcDialogStore from "@/stores/useNpcDialogStore";
import usePlayerEmotesStore from "@/stores/usePlayerEmotesStore";
import useSpawnPointStore from "@/stores/useSpawnPointStore";
import useFishingLinesStore from "@/stores/useFishingLinesStore";
import useQuestLogStore from "@/stores/useQuestLogStore";
import { forgetLastLocalEmote } from "@/game/emotes/send-emote";
import { forgetFight } from "@/game/audio/music/fight-memory";

export function clearWorldScopedStores(): void {
  // Chunk payloads are deduplicated against the chunks marked loaded, so a
  // mark left over from another world would make the next world's payload
  // for that chunk skip its blocks (and the client never re-request it) —
  // the old world's voxels would stay drawn where the server has none
  useTerrainStore.getState().clearTerrain();
  useBlocksStore.getState().clearBlocks();
  useBlockBreakingStore.getState().clearAll();
  useMobsStore.getState().clearMobs();
  useProjectilesStore.getState().clearProjectiles();
  usePlayerMovementsStore.getState().clearAllPlayerMovements();
  usePlayerStatesStore.getState().clearAllPlayerStates();
  // The old spawn names the old world (useControlledPlayerWorldId)
  usePlayerSpawnDetailsStore.getState().clearSpawnDetails();
  useJoinedWorldStore.getState().clearJoinedWorld();
  useDroppedItemsStore.getState().clearDroppedItems();
  // Inventories live in the world's game state; the next join's snapshot
  // replaces this one
  useInventoryStore.getState().clearInventory();
  // Likewise the skill progress (the next join's snapshot brings it back,
  // not as a level up) and any bow left drawn
  useSkillsStore.getState().clearSkills();
  // ...and the quest log (the next join sends it again)
  useQuestLogStore.getState().clearLog();
  useLocalPlayerBowStore.getState().reset();
  // A dungeon's progress panel belongs to that dungeon
  useDungeonStatusStore.getState().clearDungeonStatus();
  // So is the tutorial's panel: the rift out takes it down
  useTutorialStatusStore.getState().clearTutorialStatus();
  // What the other players held: the next world says who holds what
  usePlayerHeldItemsStore.getState().clearHeldItems();
  // The world's people, and any talk with one of them, stay with it
  useNpcsStore.getState().clearNpcs();
  useNpcDialogStore.getState().closeDialog();
  // Whoever was dancing there dances there, and the world's emote cooldown
  // stays behind with it
  usePlayerEmotesStore.getState().clearEmotes();
  // The bed names a cell in the old world
  useSpawnPointStore.getState().clearSpawnPoint();
  // The lines out are in the old world's water
  useFishingLinesStore.getState().clearLines();
  forgetLastLocalEmote();
  // A fight the music remembers was in the old world
  forgetFight();
}

export default clearWorldScopedStores;
