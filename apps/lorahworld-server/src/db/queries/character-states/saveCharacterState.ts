import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { PersistedCharacterState } from "@lorahworld/common/player";

export interface ISaveCharacterStateOpts {
  character_id: string;
  state: PersistedCharacterState;
}

/**
 * Upsert what a character carries between visits. The whole row is
 * replaced: a character that left dead loses their stored vitals and
 * location (null) but keeps their inventory, stats, gear, skills, cleared
 * dungeons, beds and quests, and a
 * character saved outside the tutorial has no place in it. Idempotent, so the
 * persistence queue may retry it.
 */
export default async function saveCharacterState(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  { character_id, state }: ISaveCharacterStateOpts,
): Promise<void> {
  const columns = {
    inventory: JSON.stringify(state.inventory),
    stats: JSON.stringify(state.stats),
    equipment: state.equipment ? JSON.stringify(state.equipment) : null,
    skills: state.skills ? JSON.stringify(state.skills) : null,
    health: state.vitals?.health ?? null,
    mana: state.vitals?.mana ?? null,
    world_id: state.location?.world_id ?? null,
    position: state.location ? JSON.stringify(state.location.position) : null,
    tutorial: state.tutorial ? JSON.stringify(state.tutorial) : null,
    dungeons_cleared:
      state.dungeons_cleared && state.dungeons_cleared.length > 0
        ? JSON.stringify(state.dungeons_cleared)
        : null,
    spawn_points:
      state.spawn_points && state.spawn_points.length > 0
        ? JSON.stringify(state.spawn_points)
        : null,
    quests:
      state.quests && (state.quests.active.length > 0 || state.quests.completed.length > 0)
        ? JSON.stringify(state.quests)
        : null,
    saved_at: new Date().toISOString(),
  };
  await db
    .insertInto("character_states")
    .values({ character_id, ...columns })
    .onConflict((oc) => oc.column("character_id").doUpdateSet(columns))
    .execute();
}
