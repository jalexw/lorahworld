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
  BlockLights,
  FenceRails,
} from "./blocks";
import { BeeSwarms } from "./effects/bees";
import { PrefabPlacementPreview, TerrainBrushPreview } from "./map-editor";
import { ShelterProbe } from "./atmosphere/shelter";

function WorldRenderer(): ReactElement {
  const { grid } = useShouldRenderGridLinesStore();

  return (
    <>
      <TerrainRenderer />
      <BlocksRenderer />
      {/** The rails joining each fence post to the fences and walls beside it */}
      <FenceRails />
      <BlockPlacementPreview />
      {/** The map editor's prefab ghost and terrain brush ring */}
      <PrefabPlacementPreview />
      <TerrainBrushPreview />
      <BlockBreakingOverlay />
      {/** The glow of the nearest campfires and lanterns */}
      <BlockLights />
      <BeeSwarms />
      {/** Whether the camera is under a roof (the atmosphere frame's `sheltered`) */}
      <ShelterProbe />
      {grid && <WorldOriginPositionHelper />}
    </>
  );
}

export { WorldRenderer, WorldRenderer as default };
