// region-geometry-messages.ts
//
// What the main thread and the terrain worker (`region-geometry.worker.ts`)
// say to each other: rebuild a region from its pieces (by handle, see
// `region-piece-sync.ts`) or forget it; and back, the merged geometry —
// its arrays transferred, not copied — or why it could not be built.

import type { IRegionGeometry } from "./region-geometry";
import type { IRegionPieceEntry } from "./region-piece-sync";

export interface IBuildRegionMessage {
  type: "build";
  /** Matches the reply to the request. */
  id: number;
  region: string;
  pieces: IRegionPieceEntry[];
}

export interface IReleaseRegionMessage {
  type: "release";
  region: string;
}

export type RegionGeometryRequest = IBuildRegionMessage | IReleaseRegionMessage;

export interface IRegionBuiltMessage {
  type: "built";
  id: number;
  geometry: IRegionGeometry;
  /** How long the worker spent building and merging it. */
  build_ms: number;
}

export interface IRegionFailedMessage {
  type: "failed";
  id: number;
  message: string;
}

export type RegionGeometryReply = IRegionBuiltMessage | IRegionFailedMessage;
