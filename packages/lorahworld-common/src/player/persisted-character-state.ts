import type { z as zod } from "zod";
import { createClearedDungeonsSchema } from "@/Dungeons/cleared-dungeons";
import { createInventoryStateSchema } from "@/Inventory/InventoryItemSchema";
import { createPlayerStatsSchema } from "@/PlayerStats/PlayerStatsSchema";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createEquipmentStateSchema } from "@/Equipment/EquipmentState";
import { createPlayerSkillsSchema } from "@/SkillTrees/SkillTreeProgress";
import { createTutorialProgressSchema } from "@/Tutorial/TutorialProgress";
import { createPlayerSpawnPointsSchema } from "./spawn-points";
import { createQuestLogSchema } from "@/Quests/QuestLog";

/**
 * Where a character last stood: the world they were in and their position
 * there. Only honoured when the character rejoins that same world (a swap
 * to another world spawns them fresh there); a world that has since been
 * deleted clears it.
 */
export function createPersistedCharacterLocationSchema(z: typeof zod) {
  return z
    .object({
      world_id: createWorldIdSchema(z),
      position: z.tuple([z.number(), z.number(), z.number()]),
    })
    .required({ world_id: true, position: true })
    .strict();
}

/** The health and mana a living character left with. */
export function createPersistedCharacterVitalsSchema(z: typeof zod) {
  return z
    .object({
      health: z.number().positive(),
      mana: z.number().nonnegative(),
    })
    .required({ health: true, mana: true })
    .strict();
}

/**
 * Everything about a character that survives leaving a game server and
 * joining again (or swapping worlds): their inventory, their stat block,
 * what they wear, their skill tree progress, their place in the tutorial
 * while they are still in it, the dungeons they have cleared, the beds they
 * sleep in (their spawn points), their quests, and — when they were alive on
 * the way out — their vitals and where they stood. A character that was dead (or mid-respawn) on the way out keeps
 * their pockets and stats but rejoins as a fresh spawn: `vitals` and
 * `location` are null.
 */
export function createPersistedCharacterStateSchema(z: typeof zod) {
  return z
    .object({
      inventory: createInventoryStateSchema(z),
      stats: createPlayerStatsSchema(z),
      // What they wear; null for a character saved before equipment
      // existed, who is granted the starter outfit on their next join as
      // if it were their first
      equipment: createEquipmentStateSchema(z).nullable(),
      // Experience and learned skills per tree; null for a character saved
      // before skill trees existed, who starts every tree fresh
      skills: createPlayerSkillsSchema(z).nullable(),
      vitals: createPersistedCharacterVitalsSchema(z).nullable(),
      location: createPersistedCharacterLocationSchema(z).nullable(),
      // Their place in the tutorial, when they left the tutorial world
      // partway through it; absent everywhere else (and once they are
      // through it — finishing it starts them afresh)
      tutorial: createTutorialProgressSchema(z).optional(),
      // The dungeon types they have cleared; absent for none (and for a
      // character saved before it was kept)
      dungeons_cleared: createClearedDungeonsSchema(z).optional(),
      // The beds they have made their spawn point, one per world; absent
      // for none (and for a character saved before beds existed)
      spawn_points: createPlayerSpawnPointsSchema(z).optional(),
      // Their quest log — quests taken on with their progress, and those
      // handed in; absent for none (and for a character saved before
      // quests existed)
      quests: createQuestLogSchema(z).optional(),
    })
    .required({
      inventory: true,
      stats: true,
      equipment: true,
      skills: true,
      vitals: true,
      location: true,
    })
    .strict();
}

export type PersistedCharacterLocation = zod.infer<
  ReturnType<typeof createPersistedCharacterLocationSchema>
>;
export type PersistedCharacterVitals = zod.infer<
  ReturnType<typeof createPersistedCharacterVitalsSchema>
>;
export type PersistedCharacterState = zod.infer<
  ReturnType<typeof createPersistedCharacterStateSchema>
>;
