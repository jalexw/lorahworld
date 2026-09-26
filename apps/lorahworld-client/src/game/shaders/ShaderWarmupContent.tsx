"use client";

import { useEffect, useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { InstancedMesh } from "three";
import {
  BLOCK_TYPES,
  getBlockTypeDefinition,
  type BlockType,
} from "@lorahworld/common/Blocks";
import { itemTypeIds } from "@lorahworld/common/Inventory";
import { mobTypeIds, projectileTypeIds } from "@lorahworld/common/Combat";
import type { ProjectilesStoreItem } from "@/stores/useProjectilesStore";
import type { CombatEffect } from "@/stores/useCombatEffectsStore";
import { getMobModel } from "@/game/world/mobs/mob-models";
import { getProjectileModel } from "@/game/world/projectiles/projectile-models";
import { ProjectilePreviewContext } from "@/game/world/projectiles/useProjectile";
import { ExplosionEffect } from "@/game/world/effects/CombatEffectsRenderer";
import HeldItemModel from "@/game/items/HeldItemModel";
import TerrainQuadMesh, {
  type TerrainQuadCorners,
} from "@/game/world/terrain/TerrainQuadMesh";
import { getTerrainTexture } from "@/game/world/textures/texture-factory";
import {
  createBlockMaterial,
  disposeBlockMaterial,
  getBlockShapeGeometry,
  type BlockMaterial,
} from "@/game/world/blocks/block-appearance";

extend({ InstancedMesh });

/** A projectile that never moves, for drawing each projectile model once. */
const STILL_PROJECTILE: Omit<ProjectilesStoreItem, "projectile_type_id"> = {
  projectile_id: "shader-warmup",
  owner: { kind: "mob", mob_id: "shader-warmup" },
  position: [0, 0, 0],
  velocity: [0, 0, 0],
  server_tick: 0,
  server_timestamp: 0,
};

/** A blast already played out; finishing it is ignored, not cleared from the store. */
const SPENT_EFFECT: CombatEffect = {
  effect_id: "shader-warmup",
  kind: "fireball_impact",
  position: [0, 0, 0],
  started_at_ms: 0,
};

function ignoreFinished(): void {}

/** A unit quad for the terrain's two looks: sunlit surfaces and cliff faces. */
const TERRAIN_QUAD: TerrainQuadCorners = [
  [0, 0, 0],
  [0, 0, 1],
  [1, 0, 0],
  [1, 0, 1],
];

/** One instanced mesh per block type, as `BlocksRenderer` draws them. */
function BlockTypeWarmup({ block_type }: { block_type: BlockType }): ReactElement {
  const material = useMemo(
    (): BlockMaterial => createBlockMaterial(block_type),
    [block_type],
  );
  useEffect(() => (): void => disposeBlockMaterial(material), [material]);
  const geometry = getBlockShapeGeometry(getBlockTypeDefinition(block_type).shape);
  return <instancedMesh args={[geometry, material, 1]} />;
}

/**
 * One of everything that can appear mid-game with materials of its own:
 * every mob model (a garrison's first goblin or wizard), every held item
 * model (a staff equipped, dropped or carried by a mob), every projectile
 * (the first fireball) and impact blast, every block type (the first
 * campfire or totem rune) and both kinds of terrain quad (in case no cliff
 * has streamed in yet). Drawn by `ShaderWarmup` — hidden while it compiles,
 * then shrunk to nothing for a few frames — only long enough for their
 * shaders to be compiled, linked and drawn once.
 */
export default function ShaderWarmupContent(): ReactElement {
  return (
    <>
      {mobTypeIds.map((mob_type_id) => {
        const { Model } = getMobModel(mob_type_id);
        return <Model key={mob_type_id} />;
      })}
      {itemTypeIds.map((item_type_id) => (
        <HeldItemModel key={item_type_id} item_type_id={item_type_id} />
      ))}
      {projectileTypeIds.map((projectile_type_id) => {
        const { Model } = getProjectileModel(projectile_type_id);
        return (
          <ProjectilePreviewContext.Provider
            key={projectile_type_id}
            value={{ ...STILL_PROJECTILE, projectile_type_id }}
          >
            <Model projectile_id={STILL_PROJECTILE.projectile_id} />
          </ProjectilePreviewContext.Provider>
        );
      })}
      <ExplosionEffect effect={SPENT_EFFECT} onFinished={ignoreFinished} />
      {BLOCK_TYPES.map((block_type) => (
        <BlockTypeWarmup key={block_type} block_type={block_type} />
      ))}
      <TerrainQuadMesh corners={TERRAIN_QUAD} color="#ffffff" map={getTerrainTexture("GRASS")} />
      <TerrainQuadMesh
        corners={TERRAIN_QUAD}
        color="#ffffff"
        map={getTerrainTexture("GRASS")}
        doubleSided
      />
    </>
  );
}
