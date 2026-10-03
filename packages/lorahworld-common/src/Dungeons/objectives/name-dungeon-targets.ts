// name-dungeon-targets.ts
//
// Monsters named for a sentence: "the Demon King", "the 2 Stone Golems and
// the Wraith" — one phrase per kind, in the order the kinds first appear.

import { getMobTypeDefinition, type MobTypeId } from "@/Combat/MobType";

export function nameDungeonTargets(mob_type_ids: readonly MobTypeId[]): string {
  const counts = new Map<MobTypeId, number>();
  for (const mob_type_id of mob_type_ids) {
    counts.set(mob_type_id, (counts.get(mob_type_id) ?? 0) + 1);
  }
  const phrases: string[] = [...counts.entries()].map(([mob_type_id, count]) => {
    const name: string = getMobTypeDefinition(mob_type_id).display_name;
    return count === 1 ? `the ${name}` : `the ${count} ${name}s`;
  });
  if (phrases.length <= 1) {
    return phrases[0] ?? "nothing";
  }
  return `${phrases.slice(0, -1).join(", ")} and ${phrases[phrases.length - 1]}`;
}

/** "The Demon King" — the same, capitalised to open a sentence. */
export function nameDungeonTargetsCapitalised(mob_type_ids: readonly MobTypeId[]): string {
  const named: string = nameDungeonTargets(mob_type_ids);
  return named.charAt(0).toUpperCase() + named.slice(1);
}
