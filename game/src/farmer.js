// Farmer Jed, the chaser. He runs behind the turkey and closes in whenever
// the turkey dawdles; when he gets close enough he grabs. If the turkey hides
// in a haystack he stops, scratches his head and searches — and the gap
// opens again. He also hurls carving knives at the turkey when he is close
// enough to throw. Pure rules, no drawing here.
import { FARMER } from './config.js';

export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';
export const FARMER_GRAB = 'grab';

export function createFarmer() {
  const farmer = {
    gap: 320,
    mode: FARMER_CHASE,
    searchTime: 0,
    throwTimer: FARMER.throwInterval,
    anim: 0,
    spotted: false,
  };

  function reset() {
    farmer.gap = 320;
    farmer.mode = FARMER_CHASE;
    farmer.searchTime = 0;
    farmer.throwTimer = FARMER.throwInterval;
    farmer.anim = 0;
    farmer.spotted = false;
  }

  /**
   * Advance the farmer one step. `scroll` is how fast the world is moving
   * away from him, `hiding` whether the turkey is under hay, `turkeyX` the
   * turkey's screen x. Returns true when a knife throw should spawn.
   */
  function step(dt, scroll, hiding, turkeyX) {
    farmer.anim += dt;
    farmer.throwTimer -= dt;
    let threw = false;
    if (hiding) {
      if (farmer.mode !== FARMER_SEARCH) {
        farmer.mode = FARMER_SEARCH;
        farmer.searchTime = 0;
        farmer.spotted = false;
      }
      farmer.searchTime += dt;
      farmer.gap = Math.min(420, farmer.gap + FARMER.searchSpeed * dt);
      if (farmer.searchTime > 2.6) {
        farmer.mode = FARMER_CHASE;
        farmer.searchTime = 0;
      }
      return false;
    }
    if (farmer.mode === FARMER_SEARCH) farmer.mode = FARMER_CHASE;
    // He gains when the turkey is slow, loses ground when it sprints.
    const closing = FARMER.baseSpeed - scroll + FARMER.catchup * Math.max(0, 320 - scroll);
    farmer.gap -= closing * dt * 0.55;
    farmer.gap = Math.max(30, Math.min(560, farmer.gap));
    farmer.spotted = farmer.gap < 170;
    if (farmer.gap < FARMER.throwRange && farmer.throwTimer <= 0) {
      farmer.throwTimer = FARMER.throwInterval;
      threw = true;
    }
    void turkeyX;
    return threw;
  }

  function grab() {
    farmer.mode = FARMER_GRAB;
    farmer.gap = 300;
  }

  return { farmer, reset, step, grab };
}
