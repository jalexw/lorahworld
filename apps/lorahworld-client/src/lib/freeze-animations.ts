// freeze-animations.ts
//
// Stopping everything that moves inside an element exactly where it is —
// for a screen about to fade out over the game (the loading screen lifting
// off the world as the player arrives). Every element with a running
// animation is a composited layer of its own, and while their parent fades
// the compositor blends each of them again every frame: the title screen's
// twinkling star fields and breathing glows are full-screen layers, and
// fading them over the game cost the arrival's first frames more than the
// game's own drawing did. Stopped, they paint into the fading screen's one
// layer. Each animation's current value is written to its element's style
// before it is cancelled (`commitStyles`), so nothing jumps. The element's
// own animations — the fade itself — keep running. Pure over the slice of
// the Web Animations API it is given.

/** The parts of a running animation this uses. */
export interface IFreezableAnimation {
  /** A `KeyframeEffect`, whose `target` is the animated element. */
  readonly effect: object | null;
  commitStyles(): void;
  cancel(): void;
  play(): void;
}

/** The parts of an element this uses (an `Element` in a browser). */
export interface IFreezableElement {
  getAnimations?: (options?: { subtree?: boolean }) => readonly IFreezableAnimation[];
}

interface IStyledTarget {
  style: { cssText: string };
}

function hasStyle(target: unknown): target is IStyledTarget {
  return typeof target === "object" && target !== null && typeof (target as IStyledTarget).style?.cssText === "string";
}

/**
 * Stop every animation and transition running under `root` (not on `root`
 * itself) where it is. Returns how to undo it: each stopped element's style
 * put back as it was and its animation played from the start. Does nothing
 * where the Web Animations API is missing.
 */
export function freezeAnimationsUnder(root: IFreezableElement): () => void {
  const animations: readonly IFreezableAnimation[] = root.getAnimations?.({ subtree: true }) ?? [];
  const frozen: { animation: IFreezableAnimation; target: IStyledTarget; style: string }[] = [];
  for (const animation of animations) {
    const target: unknown = (animation.effect as { target?: unknown } | null)?.target;
    if (target === root || !hasStyle(target)) {
      continue;
    }
    const style: string = target.style.cssText;
    try {
      animation.commitStyles();
    } catch {
      // Not rendered (display: none): nothing to keep, so nothing to commit
    }
    animation.cancel();
    frozen.push({ animation, target, style });
  }
  return (): void => {
    // Last first: two animations of one element each saw the style the one before left
    for (const { animation, target, style } of [...frozen].reverse()) {
      target.style.cssText = style;
      animation.play();
    }
  };
}
