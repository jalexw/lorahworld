// Village decor — the passes that dress a planned village, one kind of
// decor each, and the context they work through.

export type {
  IVillageDecorBlock,
  IVillageDecorContext,
  IVillageDecorPass,
  IVillageLaidDecorBlock,
  TVillageOpenGround,
} from "./VillageDecor";
export { VILLAGE_OVERHEAD_CLEARANCE, villageFreeGround } from "./decor-context";
export { decorateVillage } from "./decorate-village";
export { VILLAGE_DECOR_PASSES } from "./registry";
export { DOOR_PATHS_PASS } from "./door-paths";
export { LAMP_POSTS_PASS, LAMP_POSTS_PASS_ID } from "./lamp-posts";
export { YARD_BOUNDARIES_PASS, YARD_CLUTTER_PASS, YARD_GARDENS_PASS } from "./yards";
export * from "./streets";
export * from "./greenery";
