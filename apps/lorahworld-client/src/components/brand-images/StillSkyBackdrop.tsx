import type { ReactElement } from "react";
import {
  RIDGE_VIEWBOX_HEIGHT,
  RIDGE_VIEWBOX_WIDTH,
} from "@/components/sky-backdrop/horizon-ridge";
import {
  HORIZON_RIDGES,
  SKY_GLOW_LAYERS,
  SKY_GRADIENT,
  STAR_FIELDS,
  type AnimatedSkyLayer,
  type HorizonRidgeLayer,
} from "@/components/sky-backdrop/sky-backdrop-layers";
import {
  placeStillSkyStars,
  STILL_SKY_GLOW_OPACITY,
  type StillSkyStar,
} from "./still-sky";

export interface StillSkyBackdropProps {
  width: number;
  height: number;
  /** How far up the picture the hills reach, as a share of its height. */
  hillsShare: number;
  /** Multiplier on the stars' radii (see `placeStillSkyStars`). */
  starScale: number;
}

const STARLIGHT = "rgb(255, 246, 224)";

/**
 * The title screen's sky (`components/sky-backdrop/SkyBackdrop`) as a still
 * picture for `next/og`: the same night gradient, sunset and aurora glows,
 * stars and terrain-noise hills, drawn from the same layer data, with the
 * animation frozen. Positioned absolutely over its parent, which must be
 * `width` × `height`.
 */
export default function StillSkyBackdrop({
  width,
  height,
  hillsShare,
  starScale,
}: StillSkyBackdropProps): ReactElement {
  const fill = { position: "absolute", top: 0, left: 0, width, height } as const;
  const hillsHeight: number = Math.round(height * hillsShare);
  const stars: StillSkyStar[] = STAR_FIELDS.flatMap((field) =>
    placeStillSkyStars(field, width, height, starScale),
  );
  return (
    <div style={{ ...fill, display: "flex", backgroundImage: SKY_GRADIENT }}>
      {SKY_GLOW_LAYERS.map(
        (layer: AnimatedSkyLayer): ReactElement => (
          <div
            key={layer.id}
            style={{
              ...fill,
              backgroundImage: layer.background.backgroundImage,
              opacity: STILL_SKY_GLOW_OPACITY,
            }}
          />
        ),
      )}
      <svg style={fill} width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <radialGradient id="star">
            <stop offset="0" stopColor={STARLIGHT} />
            <stop offset="1" stopColor={STARLIGHT} stopOpacity={0} />
          </radialGradient>
        </defs>
        {stars.map(
          (star: StillSkyStar, index: number): ReactElement => (
            <circle key={index} {...star} fill="url(#star)" />
          ),
        )}
      </svg>
      <svg
        style={{ position: "absolute", left: 0, bottom: 0 }}
        width={width}
        height={hillsHeight}
        viewBox={`0 0 ${RIDGE_VIEWBOX_WIDTH} ${RIDGE_VIEWBOX_HEIGHT}`}
        preserveAspectRatio="none"
      >
        {HORIZON_RIDGES.map(
          (ridge: HorizonRidgeLayer): ReactElement => (
            <path key={ridge.id} d={ridge.path} fill={ridge.fill} />
          ),
        )}
      </svg>
      {/* Darken the corners, as the title screen does. */}
      <div
        style={{
          ...fill,
          backgroundImage:
            "radial-gradient(ellipse at center, rgba(0, 0, 0, 0) 55%, rgba(0, 0, 0, 0.55) 100%)",
        }}
      />
    </div>
  );
}
