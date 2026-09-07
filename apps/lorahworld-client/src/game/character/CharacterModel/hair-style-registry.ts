import type { HairStyle } from "@lorahworld/common/player";
import { validHairTypes } from "@lorahworld/common/player";
import { BufferGeometry, TorusGeometry, Vector3 } from "three";
import {
  angleFromFace,
  constantRadius,
  createAsymmetricHairline,
  createHairClumpGeometry,
  createHairShellGeometry,
  createHairSkirtGeometry,
  createHairSpikeGeometry,
  createHairStrandGeometry,
  createHairTailGeometry,
  createSymmetricHairline,
  degrees,
  domedRadius,
  forEachRingDirection,
  HAIR_CAP_RADIUS,
  headDirection,
  horizontalDirection,
  type Hairline,
  type HairRing,
  interpolateKeyframes,
  mergeHairParts,
  mirrorX,
  NATURAL_HAIRLINE,
  type ShellRadius,
  signedAngleFromFace,
  UP,
} from "./hair-geometry";

/**
 * How one hair style is drawn. Geometry is authored in head space (see
 * `hair-geometry.ts`): the head is a sphere of radius 0.7 at the origin and
 * +z is the face. The head group scales it with the appearance's head size
 * and the whole rig with its height, so nothing here depends on either.
 *
 * Builders are memoized: one geometry per style is shared by every character
 * wearing it, so the mesh rendering it opts out of react-three-fiber's
 * unmount disposal (`dispose={null}`).
 */
export interface HairStyleDefinition {
  readonly id: HairStyle;
  /** What the character editor's style button says. */
  readonly label: string;
  /** One line for tooltips and docs. */
  readonly description: string;
  /**
   * The style's geometry, coloured with the appearance's hair colour, or
   * null for no hair at all.
   */
  readonly getGeometry: () => BufferGeometry | null;
}

function memoizeGeometry(
  build: () => BufferGeometry,
): () => BufferGeometry {
  let cached: BufferGeometry | null = null;

  return function getGeometry(): BufferGeometry {
    cached ??= build();
    return cached;
  };
}

/** A plain fitted cap with a little volume on top: the base of most cuts. */
const CAP_RADIUS: ShellRadius = domedRadius(HAIR_CAP_RADIUS, 0.05);

/** Hair combed flat to the head (a buzz cut, a slicked-back tail or bun). */
const FLAT_RADIUS: ShellRadius = constantRadius(0.735);

const shortHair: HairStyleDefinition = {
  id: "short",
  label: "Short",
  description: "A neat, short cut with a natural hairline.",
  getGeometry: memoizeGeometry(() =>
    createHairShellGeometry({ radius: CAP_RADIUS, hairline: NATURAL_HAIRLINE }),
  ),
};

/** A buzz cut's hairline sits a touch higher all round than a grown-out cut. */
const BUZZ_HAIRLINE: Hairline = createSymmetricHairline([
  [0, 56],
  [25, 58],
  [45, 72],
  [60, 92],
  [90, 98],
  [130, 106],
  [180, 112],
]);

const buzzHair: HairStyleDefinition = {
  id: "buzz",
  label: "Buzz cut",
  description: "Hair cropped close to the scalp.",
  getGeometry: memoizeGeometry(() =>
    createHairShellGeometry({ radius: FLAT_RADIUS, hairline: BUZZ_HAIRLINE }),
  ),
};

/**
 * A fringe swept from the character's left across the forehead and up to the
 * right: the hairline drops low over the left brow and climbs to a high
 * temple on the right, with the cap thickened where the fringe piles up.
 */
const SWEPT_HAIRLINE: Hairline = createAsymmetricHairline([
  [-180, 116],
  [-130, 108],
  [-90, 98],
  [-60, 90],
  [-45, 74],
  [-25, 66],
  [-5, 64],
  [10, 58],
  [25, 52],
  [40, 62],
  [55, 84],
  [70, 94],
  [90, 98],
  [130, 108],
  [180, 116],
]);

const SWEPT_RADIUS: ShellRadius = (theta: number, phi: number): number => {
  const fromFace: number = (signedAngleFromFace(phi) * 180) / Math.PI;
  const thetaDegrees: number = (theta * 180) / Math.PI;
  // The fringe is fullest over the left brow and fades out around the sides
  // and up toward the crown.
  const across: number = interpolateKeyframes(fromFace, [
    [-70, 0],
    [-30, 1],
    [0, 0.8],
    [35, 0],
  ]);
  const down: number = interpolateKeyframes(thetaDegrees, [
    [20, 0],
    [55, 1],
    [70, 1],
  ]);
  return CAP_RADIUS(theta, phi) + 0.05 * across * down;
};

const sweptHair: HairStyleDefinition = {
  id: "swept",
  label: "Side swept",
  description: "Short hair with a fringe swept across to one side.",
  getGeometry: memoizeGeometry(() =>
    createHairShellGeometry({ radius: SWEPT_RADIUS, hairline: SWEPT_HAIRLINE }),
  ),
};

/** Spikes are rooted inside the head so only the tapered tips show. */
const SPIKE_ROOT_RADIUS: number = 0.66;
/** Spikes lean toward straight up rather than following the head normal. */
const SPIKE_UPWARD_LEAN: number = 0.45;

const SPIKE_RINGS: readonly (HairRing & {
  length: number;
  baseRadius: number;
})[] = [
  { theta: degrees(0), count: 1, length: 0.5, baseRadius: 0.18 },
  {
    theta: degrees(34),
    count: 6,
    phiOffset: degrees(30),
    length: 0.55,
    baseRadius: 0.19,
  },
  {
    theta: degrees(62),
    count: 8,
    phiOffset: degrees(22.5),
    frontalGap: degrees(35),
    length: 0.5,
    baseRadius: 0.17,
  },
  {
    theta: degrees(88),
    count: 8,
    phiOffset: degrees(22.5),
    frontalGap: degrees(60),
    length: 0.38,
    baseRadius: 0.14,
  },
];

const spikyHair: HairStyleDefinition = {
  id: "spiky",
  label: "Spiky",
  description: "Short hair gelled up into messy spikes.",
  getGeometry: memoizeGeometry(() => {
    const parts: BufferGeometry[] = [
      createHairShellGeometry({
        radius: constantRadius(0.745),
        hairline: NATURAL_HAIRLINE,
      }),
    ];

    for (const ring of SPIKE_RINGS) {
      forEachRingDirection(ring, (normal, _phi, index) => {
        // Alternate the spike length so the ring reads as messy hair rather
        // than as an evenly pointed crown.
        const length: number = ring.length * (index % 2 === 0 ? 1 : 0.72);
        const direction: Vector3 = normal
          .clone()
          .addScaledVector(UP, SPIKE_UPWARD_LEAN)
          .normalize();
        const root: Vector3 = normal.clone().multiplyScalar(SPIKE_ROOT_RADIUS);
        parts.push(
          createHairSpikeGeometry(root, direction, length, ring.baseRadius),
        );
      });
    }

    return mergeHairParts(parts);
  }),
};

/** Curls are centred on the head's surface so they bulge out of the cap. */
const CURL_SHELL_RADIUS: number = 0.7;

const CURL_RINGS: readonly (HairRing & { curlRadius: number })[] = [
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

function buildCurlClumps(
  rings: readonly (HairRing & { curlRadius: number })[],
  shellRadius: number,
): BufferGeometry[] {
  const parts: BufferGeometry[] = [];
  for (const ring of rings) {
    forEachRingDirection(ring, (direction, _phi, index) => {
      // Alternate the clump size a little so the cluster doesn't read as a
      // regular grid of identical bumps.
      const radius: number = ring.curlRadius * (index % 2 === 0 ? 1 : 0.88);
      parts.push(
        createHairClumpGeometry(direction.multiplyScalar(shellRadius), radius),
      );
    });
  }
  return parts;
}

const curlyHair: HairStyleDefinition = {
  id: "curly",
  label: "Curly",
  description: "A full head of tight, bouncy curls.",
  getGeometry: memoizeGeometry(() =>
    mergeHairParts([
      createHairShellGeometry({ radius: CAP_RADIUS, hairline: NATURAL_HAIRLINE }),
      ...buildCurlClumps(CURL_RINGS, CURL_SHELL_RADIUS),
    ]),
  ),
};

const AFRO_HAIRLINE: Hairline = createSymmetricHairline([
  [0, 50],
  [30, 54],
  [55, 80],
  [90, 100],
  [130, 110],
  [180, 118],
]);

const AFRO_RINGS: readonly (HairRing & { curlRadius: number })[] = [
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

const afroHair: HairStyleDefinition = {
  id: "afro",
  label: "Afro",
  description: "A big, rounded halo of tight curls.",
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

/** Where the hanging locks of the dreadlocks style are rooted. */
const DREADLOCK_ROOT_RADIUS: number = 0.72;

interface LockRing extends HairRing {
  length: number;
  /** How far the lock leans away from the head before it hangs down. */
  outwardLean: number;
  /** How much of the direction is straight down (negative up). */
  droop: number;
}

const DREADLOCK_RINGS: readonly LockRing[] = [
  {
    theta: degrees(28),
    count: 8,
    phiOffset: degrees(22.5),
    frontalGap: degrees(30),
    length: 0.62,
    outwardLean: 0.5,
    droop: 0.85,
  },
  {
    theta: degrees(58),
    count: 12,
    frontalGap: degrees(40),
    length: 0.75,
    outwardLean: 0.3,
    droop: 1,
  },
  {
    theta: degrees(86),
    count: 16,
    phiOffset: degrees(11),
    frontalGap: degrees(48),
    length: 0.85,
    outwardLean: 0.15,
    droop: 1,
  },
];

const dreadlocks: HairStyleDefinition = {
  id: "dreads",
  label: "Dreadlocks",
  description: "Thick locks falling from the crown around the sides and back.",
  getGeometry: memoizeGeometry(() => {
    const parts: BufferGeometry[] = [
      createHairShellGeometry({ radius: CAP_RADIUS, hairline: NATURAL_HAIRLINE }),
    ];

    for (const ring of DREADLOCK_RINGS) {
      forEachRingDirection(ring, (normal, phi, index) => {
        const length: number = ring.length * (index % 2 === 0 ? 1 : 0.85);
        const direction: Vector3 = horizontalDirection(phi)
          .multiplyScalar(ring.outwardLean)
          .addScaledVector(UP, -ring.droop)
          .normalize();
        const root: Vector3 = normal.multiplyScalar(DREADLOCK_ROOT_RADIUS);
        parts.push(createHairStrandGeometry(root, direction, length, 0.08, 0.065));
      });
    }

    return mergeHairParts(parts);
  }),
};

/** The mohawk's strip runs from the forehead over the crown to the nape. */
const MOHAWK_FRONT_THETA: number = degrees(56);
const MOHAWK_BACK_THETA: number = degrees(112);
/** Half-width of the strip of stubble under the spikes, in azimuth. */
const MOHAWK_STRIP_HALF_WIDTH: number = degrees(13);
const MOHAWK_SPIKE_COUNT: number = 11;

const mohawk: HairStyleDefinition = {
  id: "mohawk",
  label: "Mohawk",
  description: "Shaved sides with a crest of spikes down the middle.",
  getGeometry: memoizeGeometry(() => {
    const stripRadius: ShellRadius = constantRadius(0.73);
    const parts: BufferGeometry[] = [
      // The strip is two narrow shells meeting at the crown: one down the
      // front of the head to the forehead, one down the back to the nape.
      createHairShellGeometry({
        radius: stripRadius,
        hairline: (): number => MOHAWK_FRONT_THETA,
        arc: { from: -MOHAWK_STRIP_HALF_WIDTH, to: MOHAWK_STRIP_HALF_WIDTH },
        columns: 4,
      }),
      createHairShellGeometry({
        radius: stripRadius,
        hairline: (): number => MOHAWK_BACK_THETA,
        arc: {
          from: Math.PI - MOHAWK_STRIP_HALF_WIDTH,
          to: Math.PI + MOHAWK_STRIP_HALF_WIDTH,
        },
        columns: 4,
      }),
    ];

    // Walk the centre line from the forehead (a negative angle tilts toward
    // the face) over the top to the nape.
    for (let index = 0; index < MOHAWK_SPIKE_COUNT; index++) {
      const t: number = index / (MOHAWK_SPIKE_COUNT - 1);
      const tilt: number = -MOHAWK_FRONT_THETA + t * (MOHAWK_FRONT_THETA + MOHAWK_BACK_THETA);
      const normal: Vector3 = tilt >= 0
        ? headDirection(tilt, Math.PI)
        : headDirection(-tilt, 0);
      // Longest over the crown, shorter toward both ends.
      const length: number = 0.38 + 0.32 * Math.sin(Math.PI * t);
      const direction: Vector3 = normal
        .clone()
        .addScaledVector(UP, 0.7)
        .normalize();
      const root: Vector3 = normal.clone().multiplyScalar(0.6);
      parts.push(createHairSpikeGeometry(root, direction, length, 0.16));
    }

    return mergeHairParts(parts);
  }),
};

/**
 * A bob has straight bangs across the forehead; the hairline drops around
 * the temples to where the skirt takes over at the sides.
 */
const BOB_HAIRLINE: Hairline = createSymmetricHairline([
  [0, 62],
  [22, 62],
  [36, 66],
  [50, 84],
  [70, 96],
  [100, 100],
  [180, 102],
]);
const BOB_SKIRT_FROM_FACE: number = degrees(50);
const BOB_RADIUS: number = 0.77;

const bobHair: HairStyleDefinition = {
  id: "bob",
  label: "Bob",
  description: "Chin-length hair with straight bangs.",
  getGeometry: memoizeGeometry(() =>
    mergeHairParts([
      createHairShellGeometry({
        radius: domedRadius(BOB_RADIUS, 0.04),
        hairline: BOB_HAIRLINE,
      }),
      createHairSkirtGeometry({
        fromFace: BOB_SKIRT_FROM_FACE,
        topTheta: BOB_HAIRLINE,
        topRadius: BOB_RADIUS,
        bottomY: (phi: number): number =>
          // A touch longer at the front so the ends frame the chin.
          -0.62 - 0.1 * (1 - angleFromFace(phi) / Math.PI),
        bottomRadius: (): number => 0.68,
        bulge: 0.02,
      }),
    ]),
  ),
};

const LONG_SKIRT_FROM_FACE: number = degrees(54);

const longHair: HairStyleDefinition = {
  id: "long",
  label: "Long",
  description: "Long, straight hair falling past the shoulders.",
  getGeometry: memoizeGeometry(() =>
    mergeHairParts([
      createHairShellGeometry({ radius: CAP_RADIUS, hairline: NATURAL_HAIRLINE }),
      createHairSkirtGeometry({
        fromFace: LONG_SKIRT_FROM_FACE,
        topTheta: NATURAL_HAIRLINE,
        topRadius: HAIR_CAP_RADIUS,
        bottomY: (phi: number): number => {
          // Longest down the back, a little shorter where it frames the face.
          const back: number = angleFromFace(phi) / Math.PI;
          return -1.15 - 0.2 * back;
        },
        bottomRadius: (): number => 0.62,
        bulge: 0.06,
        rows: 10,
      }),
    ]),
  ),
};

/** A tail gathered high at the back of the head. */
const PONYTAIL_HAIRLINE: Hairline = createSymmetricHairline([
  [0, 55],
  [25, 57],
  [45, 72],
  [60, 92],
  [90, 100],
  [130, 108],
  [180, 114],
]);

const ponytail: HairStyleDefinition = {
  id: "ponytail",
  label: "Ponytail",
  description: "Hair pulled back into a high ponytail.",
  getGeometry: memoizeGeometry(() => {
    const base: Vector3 = headDirection(degrees(50), Math.PI).multiplyScalar(0.76);
    const tie: BufferGeometry = new TorusGeometry(0.15, 0.05, 6, 12)
      .rotateX(Math.PI / 2)
      .rotateX(degrees(-40))
      .translate(base.x, base.y, base.z);

    return mergeHairParts([
      createHairShellGeometry({ radius: FLAT_RADIUS, hairline: PONYTAIL_HAIRLINE }),
      tie,
      createHairTailGeometry(
        [
          base,
          new Vector3(0, 0.36, -0.86),
          new Vector3(0, -0.05, -0.92),
          new Vector3(0, -0.5, -0.82),
          new Vector3(0, -0.92, -0.7),
        ],
        0.2,
        0.09,
        11,
      ),
    ]);
  }),
};

/** Where each pigtail is gathered: low on the side, a little behind the ear. */
const PIGTAIL_BASE: Vector3 = headDirection(degrees(72), degrees(112)).multiplyScalar(0.74);

const pigtails: HairStyleDefinition = {
  id: "pigtails",
  label: "Pigtails",
  description: "Two tails tied low on either side.",
  getGeometry: memoizeGeometry(() => {
    const rightTailPoints: readonly Vector3[] = [
      PIGTAIL_BASE,
      new Vector3(0.9, 0.05, -0.34),
      new Vector3(0.92, -0.35, -0.34),
      new Vector3(0.84, -0.78, -0.3),
      new Vector3(0.76, -1.08, -0.26),
    ];
    const tie = (center: Vector3): BufferGeometry =>
      new TorusGeometry(0.13, 0.045, 6, 12)
        .rotateY(Math.PI / 2)
        .rotateZ(degrees(20))
        .translate(center.x, center.y, center.z);

    return mergeHairParts([
      createHairShellGeometry({ radius: CAP_RADIUS, hairline: NATURAL_HAIRLINE }),
      tie(PIGTAIL_BASE),
      tie(mirrorX(PIGTAIL_BASE)),
      createHairTailGeometry(rightTailPoints, 0.18, 0.08, 10),
      createHairTailGeometry(rightTailPoints.map(mirrorX), 0.18, 0.08, 10),
    ]);
  }),
};

const bun: HairStyleDefinition = {
  id: "bun",
  label: "Bun",
  description: "Hair swept back into a bun on the crown.",
  getGeometry: memoizeGeometry(() => {
    const center: Vector3 = headDirection(degrees(36), Math.PI).multiplyScalar(0.86);
    return mergeHairParts([
      createHairShellGeometry({ radius: FLAT_RADIUS, hairline: PONYTAIL_HAIRLINE }),
      createHairClumpGeometry(center, 0.3, 12),
      // A wrap of hair around the base of the bun.
      new TorusGeometry(0.26, 0.06, 6, 16)
        .rotateX(Math.PI / 2 - degrees(36))
        .translate(center.x, center.y, center.z),
    ]);
  }),
};

const bald: HairStyleDefinition = {
  id: "bald",
  label: "Bald",
  description: "No hair at all.",
  getGeometry: (): null => null,
};

/**
 * Every hair style, keyed by the shared schema's ids. The `Record` keeps it
 * exhaustive: a new id in `validHairTypes` is a type error here until it has
 * a definition.
 */
export const HAIR_STYLE_REGISTRY: Readonly<Record<HairStyle, HairStyleDefinition>> = {
  short: shortHair,
  buzz: buzzHair,
  swept: sweptHair,
  spiky: spikyHair,
  curly: curlyHair,
  afro: afroHair,
  dreads: dreadlocks,
  mohawk,
  bob: bobHair,
  long: longHair,
  ponytail,
  pigtails,
  bun,
  bald,
};

export function getHairStyle(hairStyle: HairStyle): HairStyleDefinition {
  return HAIR_STYLE_REGISTRY[hairStyle];
}

/** The styles in the order the schema lists them (the editor's button order). */
export const HAIR_STYLES: readonly HairStyleDefinition[] = validHairTypes.map(
  (hairStyle: HairStyle): HairStyleDefinition => HAIR_STYLE_REGISTRY[hairStyle],
);

export default HAIR_STYLE_REGISTRY;
