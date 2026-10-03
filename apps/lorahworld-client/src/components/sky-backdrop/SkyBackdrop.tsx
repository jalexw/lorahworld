import type { CSSProperties, ReactElement } from "react";
import {
  RIDGE_VIEWBOX_HEIGHT,
  RIDGE_VIEWBOX_WIDTH,
} from "./horizon-ridge";
import {
  HORIZON_RIDGES,
  SKY_GLOW_LAYERS,
  SKY_GRADIENT,
  STAR_LAYERS,
  type AnimatedSkyLayer,
  type HorizonRidgeLayer,
} from "./sky-backdrop-layers";

function animatedLayerStyle(layer: AnimatedSkyLayer): CSSProperties {
  return {
    backgroundImage: layer.backgroundImage,
    animationDuration: `${layer.durationSeconds}s`,
    animationDelay: `${layer.delaySeconds}s`,
  };
}

/**
 * The title screen's sky: the overworld at nightfall, with a sunset glow and
 * faint auroras slowly breathing in and out, twinkling stars, and hills on
 * the horizon. Shared by the homepage, the connect page and the loading
 * screen so the way into the game looks like the game.
 *
 * Purely decorative and fixed behind the page: put it inside an `isolate`d
 * wrapper so its negative z-index stays under that page's content. Every
 * animation is an opacity loop (compositor-only) and stops for
 * `prefers-reduced-motion`, leaving the sky at rest mid-glow.
 */
export default function SkyBackdrop(): ReactElement {
  return (
    <div
      aria-hidden="true"
      data-slot="sky-backdrop"
      className="pointer-events-none fixed inset-0 -z-10 select-none overflow-hidden"
      style={{ backgroundImage: SKY_GRADIENT }}
    >
      {SKY_GLOW_LAYERS.map(
        (layer: AnimatedSkyLayer): ReactElement => (
          <div
            key={layer.id}
            className="absolute inset-0 opacity-60 animate-sky-glow motion-reduce:animate-none"
            style={animatedLayerStyle(layer)}
          />
        ),
      )}
      {STAR_LAYERS.map(
        (layer: AnimatedSkyLayer): ReactElement => (
          <div
            key={layer.id}
            className="absolute inset-0 animate-twinkle motion-reduce:animate-none"
            style={animatedLayerStyle(layer)}
          />
        ),
      )}
      <svg
        className="absolute inset-x-0 bottom-0 h-[34vh] min-h-40 w-full"
        viewBox={`0 0 ${RIDGE_VIEWBOX_WIDTH} ${RIDGE_VIEWBOX_HEIGHT}`}
        preserveAspectRatio="none"
      >
        {HORIZON_RIDGES.map(
          (ridge: HorizonRidgeLayer): ReactElement => (
            <path key={ridge.id} d={ridge.path} fill={ridge.fill} />
          ),
        )}
      </svg>
      {/* Darken the corners so the eye settles on the middle of the page. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.55)_100%)]" />
    </div>
  );
}
