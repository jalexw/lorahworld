// portcullis-geometry.ts
//
// The iron portcullis (`portcullis` shape): a grating upright across the
// middle of its cell, its front to the south (+z) before its facing turns
// it — five wrought bars standing on spikes at its foot, three cross bars
// standing proud of them (full width, so a row of portcullises reads as
// one grating), rust gathered where they cross. Vertex-coloured boxes and
// cones merged into one geometry, inside the cell on its floor. Pure.

import { ConeGeometry, type BufferGeometry } from "three";
import { box, merge, placed } from "../cottage-decor/decor-parts";

export const PORTCULLIS_BAR_COLOR = "#4E5058";
export const PORTCULLIS_CROSS_BAR_COLOR = "#3A3B42";
export const PORTCULLIS_RUST_COLOR = "#5A463E";
export const PORTCULLIS_SPIKE_COLOR = "#8E9098";

/** Where the upright bars stand across the cell, and where the cross bars run up it. */
export const PORTCULLIS_BAR_XS = [-0.4, -0.2, 0, 0.2, 0.4] as const;
export const PORTCULLIS_CROSS_BAR_YS = [0.3, 0.6, 0.9] as const;
/** How tall the spikes at the foot of the bars are: the bars stand on them. */
export const PORTCULLIS_SPIKE_HEIGHT = 0.12 as const satisfies number;

const BAR = 0.06;
const CROSS_BAR = 0.06;

export function createPortcullisGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (const x of PORTCULLIS_BAR_XS) {
    parts.push(box([x - BAR / 2, PORTCULLIS_SPIKE_HEIGHT, -BAR / 2], [x + BAR / 2, 1, BAR / 2], PORTCULLIS_BAR_COLOR));
    // A spike, pointing down, its point on the floor
    const spike = new ConeGeometry(BAR * 0.7, PORTCULLIS_SPIKE_HEIGHT, 4);
    spike.rotateX(Math.PI);
    spike.rotateY(Math.PI / 4);
    parts.push(placed(spike, [x, PORTCULLIS_SPIKE_HEIGHT / 2, 0], PORTCULLIS_SPIKE_COLOR));
  }
  for (const y of PORTCULLIS_CROSS_BAR_YS) {
    parts.push(box([-0.5, y - CROSS_BAR / 2, -0.045], [0.5, y + CROSS_BAR / 2, 0.045], PORTCULLIS_CROSS_BAR_COLOR));
    for (const x of PORTCULLIS_BAR_XS) {
      // A rusted rivet's head on either face where a bar crosses
      parts.push(box([x - 0.032, y - 0.032, -0.055], [x + 0.032, y + 0.032, 0.055], PORTCULLIS_RUST_COLOR));
    }
  }
  return merge(parts, "portcullis");
}
