/**
 * Filters which mousemove deltas a pointer-locked mouse look applies.
 *
 * Chrome can report the OS cursor's re-centering as the first mousemove
 * after pointer lock engages: hundreds of pixels of movementX/movementY the
 * player never made, slamming the camera pitch to a clamp the moment they
 * click into the game. (Deterministic in headless SwiftShader builds, where
 * it aimed every PR screenshot's third-person spawn shot at the sky — the
 * first-person and multiplayer shots survived only because each view mode
 * keeps its own pitch and the multiplayer capture sets the pitch directly.)
 * Dropping exactly the first post-lock event costs a real look at most one
 * frame of motion.
 */
export class PointerLockLookDeltaFilter {
  private dropNextDelta: boolean = false;

  /** Call when pointer lock engages (a pointerlockchange to locked). */
  public onPointerLockEngaged(): void {
    this.dropNextDelta = true;
  }

  /**
   * Whether the mouse look should apply this mousemove's delta. Consumes the
   * post-lock drop: the first call after {@link onPointerLockEngaged}
   * answers false, every later one true until the lock engages again.
   */
  public shouldApplyDelta(): boolean {
    if (this.dropNextDelta) {
      this.dropNextDelta = false;
      return false;
    }
    return true;
  }
}

export default PointerLockLookDeltaFilter;
