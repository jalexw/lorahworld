import type {
  ColumnType,
  Insertable,
  JSONColumnType,
  Selectable,
  Updateable,
} from "@schemavaults/dbh";
import type { InventoryState } from "@lorahworld/common/Inventory";
import type { PlayerStats } from "@lorahworld/common/PlayerStats";
import type { EquipmentState } from "@lorahworld/common/Equipment";
import type { PlayerSkills } from "@lorahworld/common/SkillTrees";
import type { TutorialProgress } from "@lorahworld/common/Tutorial";
import type { DungeonTypeId } from "@lorahworld/common/Dungeons";
import type { IPlayerSpawnPoint } from "@lorahworld/common/player";
import type { IQuestLog } from "@lorahworld/common/Quests";

/**
 * One row per character that has left a game world: what they carry back in
 * on their next join (see packages/lorahworld-common/src/player/
 * persisted-character-state.ts). `health` / `mana` / `world_id` / `position`
 * are null for a character that was dead on the way out. Upserted on every
 * leave; deleted with the character (ON DELETE CASCADE).
 */
export interface CharacterStatesTable {
  /** Character UUID (characters.id) */
  character_id: string;
  /** The character's inventory document ({ slots }) */
  inventory: JSONColumnType<InventoryState>;
  /** The character's stat block document */
  stats: JSONColumnType<PlayerStats>;
  /** What the character wears; null for rows saved before equipment existed. */
  equipment: JSONColumnType<EquipmentState> | null;
  /** Skill tree progress; null for rows saved before skill trees existed. */
  skills: JSONColumnType<PlayerSkills> | null;
  health: number | null;
  mana: number | null;
  /** The world the position refers to; no foreign key (deletions clear it). */
  world_id: string | null;
  position: JSONColumnType<[number, number, number]> | null;
  /** Their place in the tutorial when they left it partway; null elsewhere. */
  tutorial: JSONColumnType<TutorialProgress> | null;
  /** The dungeon types the character has cleared; null for none. */
  dungeons_cleared: JSONColumnType<DungeonTypeId[]> | null;
  /** The beds the character has made their spawn point, one per world; null for none. */
  spawn_points: JSONColumnType<IPlayerSpawnPoint[]> | null;
  /** The character's quest log ({ active, completed }); null for none. */
  quests: JSONColumnType<IQuestLog> | null;
  saved_at: ColumnType<Date, string | undefined, string | undefined>;
}

export type CharacterStatesTableRow = Selectable<CharacterStatesTable>;
export type NewCharacterStatesTableRow = Insertable<CharacterStatesTable>;
export type CharacterStatesTableRowUpdate = Updateable<CharacterStatesTable>;
