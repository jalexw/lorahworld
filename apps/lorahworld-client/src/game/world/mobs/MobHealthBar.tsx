"use client";

import type { ReactElement } from "react";
import BillboardHealthBar from "@/game/world/BillboardHealthBar";

export interface MobHealthBarProps {
  health: number;
  maxHealth: number;
  /** Height above the mob's base to float the bar at. */
  heightAboveBase: number;
}

/**
 * A camera-facing health bar floating above a mob — the shared billboard
 * health bar, which remote players' overhead bars also render.
 */
export default function MobHealthBar(props: MobHealthBarProps): ReactElement {
  return <BillboardHealthBar {...props} />;
}
