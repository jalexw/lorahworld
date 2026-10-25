// Whether the camera is under cover (the atmosphere frame's `sheltered`),
// and what the sky sees over a column of the loaded blocks.

export {
  SHELTER_CLEARANCE,
  SHELTER_REACH_CELLS,
  isShelteredInColumn,
  skySurfaceHeight,
} from "./shelter-probe";
export {
  createSolidColumnLookup,
  solidColumnKey,
  solidColumnsOfChunk,
  type TSolidColumnLookup,
} from "./solid-columns";
export { loadedSolidColumnAt } from "./loaded-solid-columns";
export { ShelterProbe } from "./ShelterProbe";
