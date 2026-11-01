import {
  createHairShellGeometry,
  createSymmetricHairline,
  degrees,
  domedRadius,
  type Hairline,
  mergeHairParts,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { buildCurlClumps, type CurlRing } from "./shared";

const AFRO_HAIRLINE: Hairline = createSymmetricHairline([
  [0, 50],
  [30, 54],
  [55, 80],
  [90, 100],
  [130, 110],
  [180, 118],
]);

const AFRO_RINGS: readonly CurlRing[] = [
  { theta: degrees(0), count: 1, curlRadius: 0.22 },
  { theta: degrees(32), count: 7, curlRadius: 0.21 },
  {
    theta: degrees(62),
    count: 10,
    phiOffset: degrees(18),
    frontalGap: degrees(30),
    curlRadius: 0.2,
  },
  { theta: degrees(92), count: 11, frontalGap: degrees(72), curlRadius: 0.19 },
  {
    theta: degrees(114),
    count: 8,
    phiOffset: degrees(22),
    frontalGap: degrees(95),
    curlRadius: 0.17,
  },
];

export const afroHair: HairStyleDefinition = {
  id: "afro",
  label: "Afro",
  description: "A big, rounded halo of tight curls.",
  coversEars: true,
  getGeometry: memoizeGeometry(() =>
    mergeHairParts([
      createHairShellGeometry({
        radius: domedRadius(0.9, 0.05),
        hairline: AFRO_HAIRLINE,
      }),
      ...buildCurlClumps(AFRO_RINGS, 0.86),
    ]),
  ),
};

export default afroHair;
