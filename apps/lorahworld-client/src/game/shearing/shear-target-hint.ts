// shear-target-hint.ts
//
// What the HUD says under the crosshair while shears are in hand and it
// rests on a woolly animal within reach: its name, and how to shear it — a
// right click, or the touch controls' Use button. Pure.

import { getMobTypeDefinition, type MobTypeId } from "@lorahworld/common/Combat";

export interface IShearTargetHint {
  /** "Sheep". */
  title: string;
  /** "Right click to shear". */
  action: string;
}

export function describeShearTarget(mob_type_id: MobTypeId, touch: boolean): IShearTargetHint {
  return {
    title: getMobTypeDefinition(mob_type_id).display_name,
    action: touch ? "Tap Use to shear" : "Right click to shear",
  };
}
