// The castle dungeons: rolled castles on a moated island in a cavern.

export type { ICastleDungeonLayoutSpec } from "./CastleLayoutSpec";
export { generateCastleDungeonLayout } from "./castle-dungeon-layout";
export {
  CASTLE_WALL_THICKNESS,
  CASTLE_GATE_WIDTH,
  MIN_CASTLE_WARD_DEPTH,
  MIN_CASTLE_KEEP_FLANK,
  planCastle,
  type ICastlePlan,
  type ICastleWardPlan,
} from "./castle-plan";
export { CASTLE_DRAWBRIDGE_WIDTH, CASTLE_MOAT_STEP_SPACING } from "./castle-furnishings";
export type { ICastleRampartsSpec } from "./castle-ramparts";
export {
  castleEdgeDistance,
  isCastleWallWalkTile,
  planWallWalkFlights,
  wallCourses,
  wallWalkFlightTiles,
  type IWallWalkFlight,
} from "./castle-wall-walk";
export type { ITileRect } from "./castle-geometry";
