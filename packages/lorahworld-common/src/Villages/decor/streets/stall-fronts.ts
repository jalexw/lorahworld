import type { IVillagePlan } from "../../VillageLayout";
import { villageBuildingRect, villageFrontDirection } from "../../village-building";
import { rectContainsCell, translateRect } from "../../village-rect";

/** How many cells before a stall's front, past the wares set out on the ground, are left to its customers. */
const CUSTOMER_ROOM = 1 as const satisfies number;

/** Whether a cell lies just before the counter of a market stall. */
export function isBeforeStall({ stalls }: Pick<IVillagePlan, "stalls">, x: number, z: number): boolean {
  return stalls.some((stall) => {
    const [dx, dz] = villageFrontDirection(stall.rotation);
    return rectContainsCell(translateRect(villageBuildingRect(stall), dx * CUSTOMER_ROOM, dz * CUSTOMER_ROOM), x, z);
  });
}
