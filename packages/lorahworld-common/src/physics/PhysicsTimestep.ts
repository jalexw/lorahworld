/**
 * Fixed simulation timestep. Every call to updatePlayerPosition advances the
 * player by exactly this much simulated time, so anything driving the
 * simulation (the server tick loop, client-side prediction) must call it once
 * per elapsed 1/60s of real time for simulated time to track real time.
 */
export const PHYSICS_FIXED_TIMESTEP = 1 / 60;
