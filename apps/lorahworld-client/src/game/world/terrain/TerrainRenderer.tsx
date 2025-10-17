"use client";

import useTerrainStore from "@/game/stores/useTerrainStore";
import { TerrainDefinition } from "@lorahworld/common/world/Terrain";
import { ReactElement } from "react";
import Grass from "./grass";
import Ocean from "./ocean";

function FlatTerrainTile({
  terrain,
}: {
  terrain: TerrainDefinition;
}): ReactElement {
  const cornerOne: [number, number, number] = [
    terrain.origin[0],
    terrain.origin[1],
    terrain.origin[2],
  ];
  const cornerTwo: [number, number, number] = [
    terrain.origin[0] + terrain.width,
    terrain.origin[1],
    terrain.origin[2] + terrain.length,
  ];
  if (terrain.terrain_type === "GRASS") {
    return <Grass cornerOne={cornerOne} cornerTwo={cornerTwo} />;
  } else if (terrain.terrain_type === "OCEAN") {
    return <Ocean cornerOne={cornerOne} cornerTwo={cornerTwo} />;
  } else {
    throw new TypeError("Unhandled 'terrain_type' in terrain definition!");
  }
}

function TerrainRenderer(): ReactElement {
  const { terrain_map } = useTerrainStore();
  const terrains: readonly TerrainDefinition[] = Object.values(terrain_map);
  return (
    <>
      {terrains.map((terrain) => (
        <FlatTerrainTile terrain={terrain} key={terrain.id} />
      ))}
    </>
  );
}

export { TerrainRenderer, TerrainRenderer as default };
