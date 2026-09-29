"use client";
// WorldRenderer.tsx

import type { ReactElement } from "react";
import WorldOriginPositionHelper from "./WorldOriginPositionHelper";
import useShouldRenderGridLinesStore from "@/stores/useShouldRenderGridLinesStore";
import TerrainRenderer from "./terrain";
import {
  BlocksRenderer,
  BlockPlacementPreview,
  BlockBreakingOverlay,
  CampfireLights,
} from "./blocks";
import { BeeSwarms } from "./effects/bees";

function WorldRenderer(): ReactElement {
  const { grid } = useShouldRenderGridLinesStore();

  return (
    <>
      <TerrainRenderer />
      <BlocksRenderer />
      <BlockPlacementPreview />
      <BlockBreakingOverlay />
      <CampfireLights />
      <BeeSwarms />
      {grid && <WorldOriginPositionHelper />}
    </>
  );
}

export { WorldRenderer, WorldRenderer as default };
