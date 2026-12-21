// The decor of a village's lots: what bounds its yards, what grows in them
// and what stands about against its walls.

export { YARD_BOUNDARIES_PASS } from "./boundaries";
export { YARD_GARDENS_PASS } from "./gardens";
export { YARD_CLUTTER_PASS } from "./clutter";
export { CLUTTER_KITS, CLUTTER_PIECES, type IClutterKit, type IClutterPiece } from "./clutter-kits";
export { villageLotFrame, isPlainWall, type IVillageLotFrame } from "./lot-frame";
export { isVillageHome } from "./yard-kinds";
