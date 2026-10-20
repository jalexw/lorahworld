// spell-grow-crops.ts
//
// Verdant Growth: every growing block within the spell's radius of the
// caster — crops, bee hives (the world's growth index, see `@/Farming`) —
// moves on the spell's stages at once, never past ripe or full, each
// change logged as a blockUpdated by the caster so clients redraw it and
// it is persisted like any other growth. A cast with nothing to grow in
// reach is refused before any mana is spent (`listGrowableBlocksNear`).

import type { TCombatEntityRef } from "@/Combat/CombatEntityRef";
import type { SpellDefinition, SpellGrowCropsConfig } from "@/Combat/Spell";
import { blockCellCenter } from "@/Blocks/Block";
import type { WorldBlockDefinition } from "@/Blocks/Block";
import { setWorldBlockGrowthStage } from "@/Blocks/WorldBlockData";
import { getFarmBlockDefinition, getFarmBlockLastStage } from "@/Farming/farm-registry";
import type { ILorahworldServerGameState } from "../game-state-schema";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";

/** The growing blocks within `radius` of `center` that are not ripe or full yet. */
export function listGrowableBlocksNear(
  state: ILorahworldServerGameState,
  center: readonly [number, number, number],
  radius: number,
): WorldBlockDefinition[] {
  const growable: WorldBlockDefinition[] = [];
  for (const key of Object.keys(state.blocks.growth_progress)) {
    const block = state.blocks.blocks[key];
    const definition = block ? getFarmBlockDefinition(block.block_type) : null;
    if (!block || !definition || (block.growth_stage ?? 0) >= getFarmBlockLastStage(definition)) {
      continue;
    }
    const [x, y, z] = block.position;
    const distance: number = Math.hypot(
      blockCellCenter(x) - center[0],
      blockCellCenter(y) - center[1],
      blockCellCenter(z) - center[2],
    );
    if (distance <= radius) {
      growable.push(block);
    }
  }
  return growable;
}

/** Grow every block in reach on the spell's stages, logging each change. */
export function growCropsAround(
  opts: ICombatSimulationOpts,
  uid: string,
  spell: SpellDefinition,
  grow: SpellGrowCropsConfig,
): void {
  const { state, logBlockEdit } = opts;
  const center = state.player_positions[uid]?.position;
  if (!center || !logBlockEdit) {
    return;
  }
  for (const block of listGrowableBlocksNear(state, center, grow.radius)) {
    const grown = setWorldBlockGrowthStage(
      state.blocks,
      block.position,
      (block.growth_stage ?? 0) + Math.max(1, Math.floor(grow.stages)),
    );
    if (grown) {
      logBlockEdit({ kind: "blockUpdated", block: grown, by_uid: uid });
    }
  }
  const source: TCombatEntityRef = { kind: "player", uid };
  opts.log({
    kind: "spellEffect",
    spell_id: spell.spell_id,
    caster: source,
    position: [center[0], center[1], center[2]],
    radius: grow.radius,
    targets: [source],
  });
}
