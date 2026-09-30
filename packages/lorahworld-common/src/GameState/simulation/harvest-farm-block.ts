// harvest-farm-block.ts
//
// Paying out a harvest — the shared part of a right-click harvest and of
// breaking a ripe crop or a full hive: roll the farm block's harvest with
// the harvester's botany modifiers, pop it out of the cell, and grant the
// harvest's skill tree (botany) its experience.

import type { BlockCellPosition } from "@/Blocks/Block";
import type { TDropRoll } from "@/Inventory/block-drops";
import type { IFarmBlockDefinition } from "@/Farming/FarmBlockDefinition";
import { resolveHarvestModifiers } from "@/Farming/harvest-modifiers";
import { rollFarmHarvest, type IRolledHarvest } from "@/Farming/harvest-yield";
import type { IBlockEditSimulationOpts } from "./apply-block-edit";
import { getPlayerSkillsForCombat } from "./combat-simulation-opts";
import { scatterDropsFromCell } from "./scatter-block-drops";
import { grantSkillExperience } from "./apply-skill-actions";

export function payOutFarmHarvest(
  opts: IBlockEditSimulationOpts,
  uid: string,
  cell: BlockCellPosition,
  definition: IFarmBlockDefinition,
): IRolledHarvest {
  const roll: TDropRoll = opts.dropRoll ?? Math.random;
  const harvest: IRolledHarvest = rollFarmHarvest(
    definition,
    resolveHarvestModifiers(getPlayerSkillsForCombat(opts.state, uid)),
    roll,
  );
  scatterDropsFromCell(opts, cell, harvest.drops);
  grantSkillExperience(
    {
      state: opts.state,
      config: opts.config,
      log: opts.logCombat ?? ((): void => {}),
    },
    uid,
    definition.harvest.skill_tree_id,
    definition.harvest.experience,
  );
  return harvest;
}
