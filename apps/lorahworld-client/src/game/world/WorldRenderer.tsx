"use client";
// WorldRenderer.tsx

import type { ReactElement } from "react";
import Grass from "./terrain/grass";
import WorldOriginPositionHelper from "./WorldOriginPositionHelper";
import useShouldRenderGridLinesStore from "@/stores/useShouldRenderGridLinesStore";

function WorldRenderer(): ReactElement {
  const { grid } = useShouldRenderGridLinesStore();

  return (
    <>
      <Grass cornerOne={[-10, 0, -10]} cornerTwo={[10, 0, 10]} />
      {grid && <WorldOriginPositionHelper />}
    </>
  );
}

export { WorldRenderer, WorldRenderer as default };
