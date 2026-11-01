import {
  createHairShellGeometry,
  degrees,
  mergeHairParts,
  NATURAL_HAIRLINE,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { buildCurlClumps, CAP_RADIUS, type CurlRing } from "./shared";

/** Curls are centred on the head's surface so they bulge out of the cap. */
const CURL_SHELL_RADIUS: number = 0.7;

const CURL_RINGS: readonly CurlRing[] = [
  { theta: degrees(0), count: 1, curlRadius: 0.27 },
  { theta: degrees(30), count: 6, curlRadius: 0.25 },
  { theta: degrees(48), count: 10, phiOffset: degrees(18), curlRadius: 0.22 },
  { theta: degrees(76), count: 12, frontalGap: degrees(42), curlRadius: 0.22 },
  {
    theta: degrees(98),
    count: 12,
    phiOffset: degrees(15),
    frontalGap: degrees(64),
    curlRadius: 0.2,
  },
  { theta: degrees(116), count: 10, frontalGap: degrees(86), curlRadius: 0.17 },
];

export const curlyHair: HairStyleDefinition = {
  id: "curly",
  label: "Curly",
  description: "A full head of tight, bouncy curls.",
  coversEars: true,
  getGeometry: memoizeGeometry(() =>
    mergeHairParts([
      createHairShellGeometry({ radius: CAP_RADIUS, hairline: NATURAL_HAIRLINE }),
      ...buildCurlClumps(CURL_RINGS, CURL_SHELL_RADIUS),
    ]),
  ),
};

export default curlyHair;
