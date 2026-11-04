// valley-village.ts
//
// The vale's built blocks: the village's prefabs on their level pads (the
// fountain and the market stalls in the square, the cottages, the log
// cabin, the apiary, the barn, the wheat field, the pen, the gazebo and
// the well in the meadow, the windmill, the watchtower, the chapel), the
// smithy's terrace — its retaining wall of stone bricks, two blocks up, and
// the step before its west end —, the armoury on it with its crafting
// stations, the training yard's fence round the dummies' posts, and the
// campfires and the lamp posts by the road that light the way at night.

import { createWorldBlock, type BlockCellPosition, type WorldBlockDefinition } from "@/Blocks/Block";
import { getPrefabDefinition } from "@/Prefabs/prefabs/registry";
import {
  VALLEY_ARMOURY,
  VALLEY_BUILDINGS,
  VALLEY_CAMPFIRES,
  VALLEY_LAMP_POSTS,
  VALLEY_STATIONS,
  VALLEY_TERRACE,
  VALLEY_TERRACE_STEPS,
  VALLEY_TRAINING_YARD,
  type IValleyBuilding,
} from "./valley-plan";
import { valleyRestingCellY } from "./valley-cells";

function buildingBlocks(building: IValleyBuilding, ground_y: number): WorldBlockDefinition[] {
  return getPrefabDefinition(building.prefab_id).place({
    anchor: [building.x, ground_y, building.z],
    rotation: building.rotation,
    seed: 0,
    // A foundation down to the ground wherever it dips under the pad's edge
    groundCellY: (x: number, z: number): number => Math.min(ground_y, valleyRestingCellY(x, z)),
  }).blocks;
}

/** The terrace's retaining wall: the cells of its rectangle's edge, two blocks up. */
function terraceWallBlocks(): WorldBlockDefinition[] {
  const { min_x, min_z, max_x, max_z, height } = VALLEY_TERRACE;
  const blocks: WorldBlockDefinition[] = [];
  for (let x = min_x; x <= max_x; x++) {
    for (let z = min_z; z <= max_z; z++) {
      if (x !== min_x && x !== max_x && z !== min_z && z !== max_z) {
        continue;
      }
      for (let up = 0; up < height; up++) {
        blocks.push(createWorldBlock("STONE_BRICKS", [x, up, z]));
      }
    }
  }
  return blocks;
}

/** The training yard's fence: its rectangle's edge, but for the gate in its west side. */
function trainingYardFence(): WorldBlockDefinition[] {
  const { min_x, min_z, max_x, max_z, gate_min_z, gate_max_z } = VALLEY_TRAINING_YARD;
  const blocks: WorldBlockDefinition[] = [];
  for (let x = min_x; x <= max_x; x++) {
    for (let z = min_z; z <= max_z; z++) {
      const edge: boolean = x === min_x || x === max_x || z === min_z || z === max_z;
      const gate: boolean = x === min_x && z >= gate_min_z && z <= gate_max_z;
      if (edge && !gate) {
        blocks.push(createWorldBlock("OAK_FENCE", [x, VALLEY_TERRACE.height, z]));
      }
    }
  }
  return blocks;
}

/** Every built block of the vale, in the order they claim their cells. */
export function valleyVillageBlocks(): WorldBlockDefinition[] {
  return [
    ...VALLEY_BUILDINGS.flatMap((building) => buildingBlocks(building, 0)),
    ...terraceWallBlocks(),
    ...VALLEY_TERRACE_STEPS.map((cell) => createWorldBlock("COBBLESTONE", cell)),
    ...buildingBlocks(VALLEY_ARMOURY, VALLEY_TERRACE.height),
    ...VALLEY_STATIONS.map(({ block_type, cell }) => createWorldBlock(block_type, cell)),
    ...trainingYardFence(),
    ...VALLEY_CAMPFIRES.map((cell: BlockCellPosition) => createWorldBlock("CAMPFIRE", cell)),
    ...VALLEY_LAMP_POSTS.flatMap(([x, y, z]: BlockCellPosition) => [
      createWorldBlock("OAK_FENCE", [x, y, z]),
      createWorldBlock("LANTERN", [x, y + 1, z]),
    ]),
  ];
}
