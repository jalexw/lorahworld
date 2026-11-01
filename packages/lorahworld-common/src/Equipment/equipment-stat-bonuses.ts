import type { PlayerStatId } from "@/PlayerStats/PlayerStatId";
import type { PlayerStats } from "@/PlayerStats/PlayerStatsSchema";
import { clampPlayerStatValue } from "@/PlayerStats/PlayerStatsSchema";
import type { IWornItem } from "./EquipmentLoadout";
import type { EquipmentSlotId } from "./EquipmentSlotId";
import { getWearableDefinition } from "./wearables";

/** What is worn, slot by slot — a player's equipment or a loadout. */
export type TWornEquipment =
  | Readonly<Partial<Record<EquipmentSlotId, IWornItem | null | undefined>>>
  | null
  | undefined;

/**
 * The stat bonuses of everything worn, summed (armour: see the wearables'
 * `stat_bonuses`). Stats nothing raises are absent.
 */
export function getEquipmentStatBonuses(
  equipment: TWornEquipment,
): Partial<Record<PlayerStatId, number>> {
  const totals: Partial<Record<PlayerStatId, number>> = {};
  for (const worn of Object.values(equipment ?? {})) {
    if (!worn) {
      continue;
    }
    const bonuses = getWearableDefinition(worn.item_type_id)?.stat_bonuses;
    for (const [stat_id, bonus] of Object.entries(bonuses ?? {}) as [PlayerStatId, number][]) {
      totals[stat_id] = (totals[stat_id] ?? 0) + bonus;
    }
  }
  return totals;
}

/**
 * A stat block with the worn equipment's bonuses added (each clamped into
 * the stats' range): what the combat formulas run on. The stored block —
 * what a character has earned, and what is saved — is left alone.
 */
export function applyEquipmentStatBonuses(stats: PlayerStats, equipment: TWornEquipment): PlayerStats {
  const bonuses = getEquipmentStatBonuses(equipment);
  const entries = Object.entries(bonuses) as [PlayerStatId, number][];
  if (entries.length === 0) {
    return stats;
  }
  const boosted: PlayerStats = { ...stats };
  for (const [stat_id, bonus] of entries) {
    boosted[stat_id] = clampPlayerStatValue(boosted[stat_id] + bonus);
  }
  return boosted;
}
