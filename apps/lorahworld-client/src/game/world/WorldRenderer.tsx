import type { ReactElement } from "react";
import Grass from "./terrain/grass";

function WorldRenderer(): ReactElement {
  return (
    <>
      <Grass cornerOne={[-10, 0, -10]} cornerTwo={[10, 0, 10]} />
    </>
  );
}

export { WorldRenderer, WorldRenderer as default };
