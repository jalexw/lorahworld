"use client";

import type { ReactElement } from "react";
import Floor, { FloorProps } from "./floor";

export const DEFAULT_GRASS_COLOR = "#00A619";

export interface GrassProps extends Omit<FloorProps, "color"> {}

export function Grass(props: GrassProps): ReactElement {
  return <Floor {...props} color={DEFAULT_GRASS_COLOR} />;
}

export default Grass;
