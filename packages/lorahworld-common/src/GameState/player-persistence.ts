// player-persistence.ts
//
// The pure halves of carrying a character across a leave and a join: taking
// a snapshot of what a player has (to persist when they leave, or when the
// world stops with them in it) and turning a persisted snapshot back into
// the records a join writes into the game state.

import type { ILorahworldServerGameState } from "./game-state-schema";
import type { PersistedCharacterState } from "@/player/persisted-character-state";
import type { PlayerResumeState } from "./PlayerResumeState";
import type { InventoryState } from "@/Inventory/InventoryItemSchema";
import { createEmptyInventorySlots } from "@/Inventory/inventory-slots";
import {
  createDefaultPlayerStats,
  type PlayerStats,
} from "@/PlayerStats/PlayerStatsSchema";
import isPlayerAlive from "./isPlayerAlive";
import type { EquipmentState } from "@/Equipment/EquipmentState";
import { createEmptyEquipment } from "@/Equipment/EquipmentState";
import {
  createStarterEquipment,
  type TOutfitColoredAppearance,
} from "@/Equipment/starter-outfit";
import {
  clonePlayerSkills,
  type PlayerSkills,
} from "@/SkillTrees/SkillTreeProgress";
import type { TutorialProgress } from "@/Tutorial/TutorialProgress";
import { tutorialProgressOf } from "./simulation/tutorial/tutorial-players";
import type { DungeonTypeId } from "@/Dungeons/DungeonType";
import { normalizeClearedDungeons } from "@/Dungeons/cleared-dungeons";
import { normalizePlayerSpawnPoints, type IPlayerSpawnPoint } from "@/player/spawn-points";
import { getPlayerSpawnPoints } from "./simulation/spawn-points/player-spawn-points";
import {
  EMPTY_QUEST_LOG,
  cloneQuestLog,
  isQuestLogEmpty,
  normalizeQuestLog,
  type IQuestLog,
} from "@/Quests/QuestLog";
import { playerQuestLog } from "./simulation/quests/player-quests";

/** A player's persistable state, addressed to the character they play. */
export interface IPlayerStateSnapshot {
  uid: string;
  character_id: string;
  state: PersistedCharacterState;
}

/**
 * Snapshot a joined player's persistable state: their inventory, stats,
 * worn gear and skill progress always, their place in the tutorial while
 * they are in it, the dungeons they have cleared, their vitals and where they stand only while alive (a
 * dead or respawning player comes back as a fresh spawn). A player who has
 * joined but not spawned yet keeps the vitals and spot their first spawn
 * is to resume from (an autosave or a quick leave in that moment must not
 * wipe them). Null for a uid that is not in the game.
 */
export function snapshotPlayerState(
  state: ILorahworldServerGameState,
  uid: string,
): IPlayerStateSnapshot | null {
  const character_id: string | undefined = state.player_character_ids[uid];
  if (!state.users.includes(uid) || !character_id) {
    return null;
  }
  const inventory: InventoryState = state.player_inventories[uid] ?? {
    slots: createEmptyInventorySlots(),
  };
  const stats: PlayerStats = state.player_stats[uid] ?? createDefaultPlayerStats();
  const equipment: EquipmentState =
    state.player_equipment[uid] ?? createEmptyEquipment();
  const skills: PlayerSkills = state.player_skills[uid] ?? {};
  const alive: boolean = isPlayerAlive(state, uid);
  const playerState = state.player_states[uid];
  const movement = state.player_positions[uid];
  const tutorial: TutorialProgress | null = tutorialProgressOf(state, uid);
  const dungeons_cleared: DungeonTypeId[] = [...(state.player_dungeons_cleared?.[uid] ?? [])];
  const spawn_points: IPlayerSpawnPoint[] = normalizePlayerSpawnPoints(getPlayerSpawnPoints(state, uid));
  const quests: IQuestLog = cloneQuestLog(playerQuestLog(state, uid));
  // Only there between a join and its first spawn
  const resume: PlayerResumeState | undefined = alive
    ? undefined
    : state.player_resume_states[uid];
  return {
    uid,
    character_id,
    state: {
      inventory: { slots: [...inventory.slots] },
      stats: { ...stats },
      equipment: { ...equipment },
      skills: clonePlayerSkills(skills),
      vitals:
        alive && playerState
          ? { health: playerState.health, mana: playerState.mana }
          : resume?.health !== undefined
            ? { health: resume.health, mana: resume.mana ?? 0 }
            : null,
      location:
        alive && movement
          ? { world_id: state.world, position: [...movement.position] }
          : resume?.position
            ? { world_id: state.world, position: [...resume.position] }
            : null,
      ...(tutorial ? { tutorial } : {}),
      ...(dungeons_cleared.length > 0 ? { dungeons_cleared } : {}),
      ...(spawn_points.length > 0 ? { spawn_points } : {}),
      ...(!isQuestLogEmpty(quests) ? { quests } : {}),
    },
  };
}

/** Snapshots of every player in the game (e.g. when the world stops). */
export function snapshotAllPlayerStates(
  state: ILorahworldServerGameState,
): IPlayerStateSnapshot[] {
  const snapshots: IPlayerStateSnapshot[] = [];
  for (const uid of state.users) {
    const snapshot = snapshotPlayerState(state, uid);
    if (snapshot) {
      snapshots.push(snapshot);
    }
  }
  return snapshots;
}

/** The records a join writes for a player, restored or fresh. */
export interface IRestoredJoinRecords {
  inventory: InventoryState;
  stats: PlayerStats;
  /** What they wear: as saved, or the starter outfit on a first join. */
  equipment: EquipmentState;
  /** Their skill tree progress: as saved, or untrained. */
  skills: PlayerSkills;
  /** What the first spawn resumes from; null for a fresh spawn. */
  resume: PlayerResumeState | null;
  /** Their place in the tutorial as saved; null for none (a first visit). */
  tutorial: TutorialProgress | null;
  /** The dungeon types they have cleared (none on a first visit). */
  dungeons_cleared: DungeonTypeId[];
  /** The beds they have made their spawn point, one per world (none on a first visit). */
  spawn_points: IPlayerSpawnPoint[];
  /** Their quest log (empty on a first visit). */
  quests: IQuestLog;
}

/**
 * Turn a character's persisted state into what their join records: their
 * inventory, stats, worn gear and skill progress as saved, and — if they
 * were alive on the way out — the vitals their first spawn resumes with,
 * plus the spot they stood on when that was in this very world. Nothing
 * persisted means empty pockets, base stats, untrained skills and a fresh
 * spawn — *and* the basic clothes every character is granted on their
 * first join, dyed their appearance's default colours; so is a state saved
 * before equipment existed (`equipment: null`), which counts as a first
 * join for the outfit. A state saved before skill trees existed
 * (`skills: null`) starts every tree fresh.
 */
export function restoreJoinRecords(
  persisted: PersistedCharacterState | null | undefined,
  world_id: string,
  appearance: TOutfitColoredAppearance,
  now: number = Date.now(),
): IRestoredJoinRecords {
  if (!persisted) {
    return {
      inventory: { slots: createEmptyInventorySlots() },
      stats: createDefaultPlayerStats(),
      equipment: createStarterEquipment(appearance, now),
      skills: {},
      resume: null,
      tutorial: null,
      dungeons_cleared: [],
      spawn_points: [],
      quests: EMPTY_QUEST_LOG,
    };
  }
  const position: [number, number, number] | undefined =
    persisted.location && persisted.location.world_id === world_id
      ? [...persisted.location.position]
      : undefined;
  return {
    inventory: { slots: [...persisted.inventory.slots] },
    stats: { ...persisted.stats },
    equipment: persisted.equipment
      ? { ...persisted.equipment }
      : createStarterEquipment(appearance, now),
    skills: persisted.skills ? clonePlayerSkills(persisted.skills) : {},
    resume: persisted.vitals
      ? {
          health: persisted.vitals.health,
          mana: persisted.vitals.mana,
          ...(position ? { position } : {}),
        }
      : null,
    tutorial: persisted.tutorial ? { ...persisted.tutorial } : null,
    dungeons_cleared: normalizeClearedDungeons(persisted.dungeons_cleared ?? []),
    spawn_points: normalizePlayerSpawnPoints(persisted.spawn_points ?? []),
    quests: persisted.quests ? normalizeQuestLog(persisted.quests) : EMPTY_QUEST_LOG,
  };
}
