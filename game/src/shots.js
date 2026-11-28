// The screenshot scenes behind ?shot=start|play|escape|caught. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (hold right, jump when an obstacle is close,
// hide when the farmer is near a haystack), so the frame is what a real game
// looks like and the same seed always gives the same frame. The 'caught'
// pilot stands still and never jumps, the way a doomed turkey does.
import { FIELD, STEP, WORLD } from './config.js';
import { EVENT_ESCAPED, EVENT_OVER, KIND_KNIFE } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 17;
const LIMIT_SECONDS = 400;
const SAMPLE = 1 / 30;

/** The nearest ground obstacle ahead of the turkey, or null. */
function nextObstacle(state) {
  let best = null;
  for (const item of state.obstacles) {
    if (!item.active || item.kind === KIND_KNIFE) continue;
    if (item.x + item.width < state.turkey.x) continue;
    if (best === null || item.x < best.x) best = item;
  }
  return best;
}

function nearHaystack(state) {
  for (const hay of state.haystacks) {
    if (hay.active && Math.abs(hay.x + hay.width / 2 - (state.turkey.x + state.turkey.width / 2)) < 95) return true;
  }
  return false;
}

/** Good play: sprint, jump the fences, bales and ovens, dodge the knives, hide when cornered. */
function autopilot(state, showcase) {
  // In the play screenshot the turkey eases off now and then, so Farmer Jed
  // stays in the frame behind it instead of falling a screen behind.
  const running = showcase ? Math.floor(state.time * 0.7) % 2 === 0 : true;
  const input = { left: false, right: running, jump: false, dash: false, down: false };
  const obstacle = nextObstacle(state);
  // Jump by time to contact, not by pixels: the fences arrive slower when
  // the turkey is not sprinting, so a fixed pixel trigger jumps too early.
  if (obstacle && (obstacle.x - (state.turkey.x + state.turkey.width)) < state.scroll * 0.4 && state.turkey.onGround) {
    input.jump = true;
  }
  // A spinning knife comes from behind, slower than a sprint: outrun it
  // (jumping into its arc is what gets a turkey carved). Dash if it is close.
  for (const item of state.obstacles) {
    if (!item.active || item.kind !== KIND_KNIFE) continue;
    if (item.x > state.turkey.x - 100 && item.x < state.turkey.x + 320) {
      input.right = true;
      if (item.x > state.turkey.x - 40 && item.x < state.turkey.x + 120) input.dash = true;
      break;
    }
  }
  if (state.farmer.gap < 120 && nearHaystack(state) && state.turkey.onGround) {
    input.down = true;
    input.right = false;
  }
  if (state.farmer.gap < 80 && state.turkey.onGround) input.dash = true;
  return input;
}

/** Doomed play: stand still, never jump, never hide. */
function doomedPilot() {
  return { left: false, right: false, jump: false, dash: false, down: false };
}

/**
 * Set `world` to the named scene (start, play, escape or caught; any other
 * name is start) and return the screen to draw over it and the best score.
 */
export function stageShot(name, world) {
  world.reset();
  const idle = { left: false, right: false, jump: false, dash: false, down: false };
  if (name !== 'play' && name !== 'escape' && name !== 'caught') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, idle, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const pilot = name === 'caught' ? doomedPilot : (state) => autopilot(state, name === 'play');
  const limit = LIMIT_SECONDS;
  let over = false;
  let escaped = false;
  for (let i = 0; i < limit / STEP; i += 1) {
    const events = world.step(STEP, pilot(world.state), false);
    if (events & EVENT_OVER) { over = true; break; }
    if (events & EVENT_ESCAPED) { escaped = true; break; }
    if (name === 'play' && world.state.time >= PLAY_SECONDS) break;
  }
  void FIELD;
  void WORLD;
  void SAMPLE;
  if (escaped) return { screen: SCREEN_ESCAPED, best: Math.floor(world.state.score) };
  if (over) return { screen: SCREEN_OVER, best: Math.floor(world.state.score) };
  return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
}
