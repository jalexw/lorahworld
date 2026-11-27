// read-gamepads.ts
//
// The pads the browser reports this frame — `navigator.getGamepads()`,
// holes and all — or none where there is no Gamepad API (a server render,
// an old browser) or the permissions policy denies it.

export default function readGamepads(): ReadonlyArray<Gamepad | null> {
  if (typeof navigator === "undefined" || typeof navigator.getGamepads !== "function") {
    return [];
  }
  try {
    return navigator.getGamepads();
  } catch {
    // A document the permissions policy denies the gamepads throws
    return [];
  }
}
