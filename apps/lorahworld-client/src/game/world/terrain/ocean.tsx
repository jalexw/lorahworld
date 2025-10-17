"use client";

import type { ReactElement } from "react";
import Floor, { FloorProps } from "./floor";

export const DEFAULT_OCEAN_COLOR = "#7CC0CF";

export interface OceanProps extends Omit<FloorProps, "color"> {}

export function Ocean(props: OceanProps): ReactElement {
  return <Floor {...props} color={DEFAULT_OCEAN_COLOR} />;
}

export default Ocean;
