import type { BufferGeometry } from "three";
import type { HairStyle } from "@lorahworld/common/player";
import { createBandGeometry, type IBandOptions } from "./band-geometry";
import { fitHeadArc, type IHeadArc } from "./accessory-seats";

/**
 * The pieces worn as a band over the head (see `accessory-seats.ts`): a
 * headband — an Alice band, padded and smooth, a little forward of the
 * crown so a ponytail or a bun stays behind it — and a ribbon tied over the
 * hair, flat satin, with a bow above the left ear (`HairRibbonModel`).
 */
export interface IBandPiece {
  readonly arc: IHeadArc;
  readonly band: IBandOptions;
}

export const HEADBAND: IBandPiece = {
  arc: { tilt: -0.2, reach: 1.22, clearance: 0.04 },
  band: { halfWidth: 0.056, halfThickness: 0.03 },
};

export const HAIR_RIBBON: IBandPiece = {
  arc: { tilt: -0.05, reach: 1.16, clearance: 0.024 },
  band: { halfWidth: 0.075, halfThickness: 0.012, tipShare: 0.04 },
};

const BANDS = new Map<string, BufferGeometry>();

/** A band piece's geometry laid over a hair style, built once and shared. */
export function getBandPieceGeometry(piece: IBandPiece, hairStyle: HairStyle): BufferGeometry {
  const key: string = `${hairStyle}|${piece.arc.tilt}|${piece.band.halfWidth}`;
  let geometry: BufferGeometry | undefined = BANDS.get(key);
  if (!geometry) {
    geometry = createBandGeometry(fitHeadArc(piece.arc, hairStyle), piece.band);
    BANDS.set(key, geometry);
  }
  return geometry;
}
