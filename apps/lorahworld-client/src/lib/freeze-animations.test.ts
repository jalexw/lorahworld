import { describe, expect, it } from "bun:test";
import { freezeAnimationsUnder, type IFreezableAnimation, type IFreezableElement } from "./freeze-animations";

interface IFakeElement {
  style: { cssText: string };
}

/** An animation that, when committed, writes `committed` onto its element's style. */
function fakeAnimation(target: unknown, committed: string, log: string[]): IFreezableAnimation {
  return {
    effect: { target },
    commitStyles: (): void => {
      const element = target as IFakeElement;
      element.style.cssText = `${element.style.cssText} ${committed}`.trim();
      log.push(`commit ${committed}`);
    },
    cancel: (): void => {
      log.push(`cancel ${committed}`);
    },
    play: (): void => {
      log.push(`play ${committed}`);
    },
  };
}

function rootWith(animations: (root: IFreezableElement) => IFreezableAnimation[]): IFreezableElement {
  const root: IFreezableElement & IFakeElement = { style: { cssText: "" } };
  const list = animations(root);
  root.getAnimations = (options): readonly IFreezableAnimation[] => {
    expect(options).toEqual({ subtree: true });
    return list;
  };
  return root;
}

describe("freezeAnimationsUnder", () => {
  it("commits and cancels every animation under the root, keeping the root's own", () => {
    const log: string[] = [];
    const star: IFakeElement = { style: { cssText: "animation-delay: -2s;" } };
    const root = rootWith((self) => [
      fakeAnimation(self, "opacity: 0.4;", log),
      fakeAnimation(star, "opacity: 0.7;", log),
    ]);
    freezeAnimationsUnder(root);
    expect(log).toEqual(["commit opacity: 0.7;", "cancel opacity: 0.7;"]);
    expect(star.style.cssText).toBe("animation-delay: -2s; opacity: 0.7;");
  });

  it("undoes it: the styles put back and the animations played again", () => {
    const log: string[] = [];
    const star: IFakeElement = { style: { cssText: "animation-delay: -2s;" } };
    const root = rootWith(() => [fakeAnimation(star, "opacity: 0.7;", log), fakeAnimation(star, "transform: none;", log)]);
    const undo = freezeAnimationsUnder(root);
    expect(star.style.cssText).toBe("animation-delay: -2s; opacity: 0.7; transform: none;");
    undo();
    expect(star.style.cssText).toBe("animation-delay: -2s;");
    expect(log.filter((entry) => entry.startsWith("play"))).toEqual(["play transform: none;", "play opacity: 0.7;"]);
  });

  it("still cancels an animation whose styles cannot be committed", () => {
    const log: string[] = [];
    const hidden: IFakeElement = { style: { cssText: "" } };
    const animation: IFreezableAnimation = {
      ...fakeAnimation(hidden, "opacity: 1;", log),
      commitStyles: (): void => {
        throw new DOMException("Target element is not rendered.", "InvalidStateError");
      },
    };
    freezeAnimationsUnder(rootWith(() => [animation]));
    expect(log).toEqual(["cancel opacity: 1;"]);
  });

  it("skips animations without a styled target, and does nothing without the API", () => {
    const log: string[] = [];
    freezeAnimationsUnder(rootWith(() => [fakeAnimation(null, "opacity: 1;", log)]));
    expect(log).toEqual([]);
    expect(() => freezeAnimationsUnder({})()).not.toThrow();
  });
});
