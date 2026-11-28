// The game's rules and state, with no drawing and no browser in it: the
// turkey, Farmer Jed, the scrolling farm, the obstacles, the pickups and the
// haystacks to hide in. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react (sound, announcements)
// without the world knowing about screens or sound. Nothing here allocates
// after createWorld returns.
import { FIELD, FARMER, SPAWN, TURKEY, WORLD } from './config.js';
import { createFarmer, FARMER_GRAB } from './farmer.js';

export const KIND_FENCE = 'fence';
export const KIND_BALE = 'bale';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_CORN = 'corn';
export const KIND_PIE = 'pie';
export const KIND_FEATHER = 'feather';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_STAGE = 16;
export const EVENT_HIDE = 32;
export const EVENT_DASH = 64;
export const EVENT_SPOTTED = 128;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY.homeX, y: FIELD.groundY - TURKEY.height, vx: 0, vy: 0,
    width: TURKEY.width, height: TURKEY.height,
    onGround: true, hiding: false, invuln: 0, dashTime: 0, dashCooldown: 0, runPhase: 0,
  };
  const farmerApi = createFarmer();
  const obstacles = [];
  for (let i = 0; i < 24; i += 1) {
    obstacles.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, vx: 0, vy: 0, rot: 0, passed: false });
  }
  const pickups = [];
  for (let i = 0; i < 16; i += 1) {
    pickups.push({ active: false, kind: KIND_CORN, x: 0, y: 0, width: 30, height: 30, bob: 0 });
  }
  const haystacks = [];
  for (let i = 0; i < 6; i += 1) haystacks.push({ active: false, x: 0, width: 110 });
  const particles = [];
  for (let i = 0; i < 60; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, color: '#fff', size: 4 });
  }
  const state = {
    turkey, farmer: farmerApi.farmer, obstacles, pickups, haystacks, particles,
    distance: 0, score: 0, lives: WORLD.maxLives, stage: 1, time: 0,
    scroll: 0, message: '', messageTime: 0, over: false, escaped: false,
    obstacleTimer: 1.2, cornTimer: 0.8, hayTimer: 3.5, best: 0,
  };

  function reset() {
    turkey.x = TURKEY.homeX;
    turkey.y = FIELD.groundY - turkey.height;
    turkey.vx = 0; turkey.vy = 0;
    turkey.onGround = true; turkey.hiding = false;
    turkey.invuln = 0; turkey.dashTime = 0; turkey.dashCooldown = 0; turkey.runPhase = 0;
    farmerApi.reset();
    for (const o of obstacles) o.active = false;
    for (const p of pickups) p.active = false;
    for (const h of haystacks) h.active = false;
    for (const p of particles) p.active = false;
    state.distance = 0; state.score = 0; state.lives = WORLD.maxLives;
    state.stage = 1; state.time = 0; state.scroll = 0;
    state.message = ''; state.messageTime = 0;
    state.over = false; state.escaped = false;
    state.obstacleTimer = 1.4; state.cornTimer = 0.9; state.hayTimer = 3.0;
  }

  function free(list) {
    for (let i = 0; i < list.length; i += 1) if (!list[i].active) return list[i];
    return null;
  }

  function burst(x, y, color, count, speed) {
    let made = 0;
    for (const p of particles) {
      if (made >= count) break;
      if (p.active) continue;
      p.active = true;
      p.x = x; p.y = y;
      p.vx = (random() - 0.5) * speed;
      p.vy = -random() * speed * 0.8;
      p.max = 0.5 + random() * 0.5;
      p.life = p.max;
      p.color = color;
      p.size = 3 + random() * 5;
      made += 1;
    }
  }

  function spawnObstacle() {
    const item = free(obstacles);
    if (!item) return;
    const roll = random();
    let kind = KIND_FENCE;
    if (state.stage === 3 && roll < 0.34) kind = KIND_OVEN;
    else if (roll < 0.55) kind = KIND_BALE;
    item.active = true;
    item.kind = kind;
    item.passed = false;
    item.rot = 0;
    item.vx = 0; item.vy = 0;
    if (kind === KIND_FENCE) { item.width = 26; item.height = 74; }
    else if (kind === KIND_BALE) { item.width = 72; item.height = 62; }
    else { item.width = 88; item.height = 84; }
    item.x = FIELD.width + 60;
    item.y = FIELD.groundY - item.height;
  }

  function spawnPickup() {
    const item = free(pickups);
    if (!item) return;
    const roll = random();
    item.active = true;
    item.kind = roll < SPAWN.pieChance ? KIND_PIE : roll < SPAWN.pieChance + SPAWN.featherChance ? KIND_FEATHER : KIND_CORN;
    item.width = item.kind === KIND_CORN ? 30 : 34;
    item.height = item.kind === KIND_CORN ? 30 : 34;
    item.x = FIELD.width + 60;
    item.y = FIELD.groundY - 130 - random() * 130;
    item.bob = random() * 6.28;
  }

  function spawnHaystack() {
    const hay = free(haystacks);
    if (!hay) return;
    hay.active = true;
    hay.x = FIELD.width + 80;
    hay.width = 110;
  }

  function throwKnife() {
    const item = free(obstacles);
    if (!item) return;
    const farmerX = turkey.x - state.farmer.gap;
    item.active = true;
    item.kind = KIND_KNIFE;
    item.width = 46; item.height = 14;
    item.x = farmerX + FARMER.width;
    item.y = FIELD.groundY - 210 - random() * 50;
    item.vx = 640 + random() * 140;
    item.vy = -40 - random() * 90;
    item.rot = 0;
    item.passed = false;
  }

  function loseLife(events) {
    state.lives -= 1;
    turkey.invuln = TURKEY.invulnerable;
    turkey.hiding = false;
    burst(turkey.x + 30, turkey.y + 20, '#e8a33d', 14, 320);
    if (state.lives <= 0) {
      state.over = true;
      return events | EVENT_HIT | EVENT_OVER;
    }
    return events | EVENT_HIT;
  }

  function stageOf(distance) {
    return Math.min(3, 1 + Math.floor(distance / WORLD.stageLength));
  }

  /**
   * One fixed step. `input` is {left, right, jump, dash, down} booleans.
   * With `harmless` set (the title screen's backdrop) the world scrolls but
   * nothing can hurt the turkey and nothing scores.
   */
  function step(dt, input, harmless) {
    let events = 0;
    state.time += dt;
    if (state.messageTime > 0) state.messageTime -= dt;

    const wantRun = input.right && !input.left;
    const wantSlow = input.left && !input.right;
    let scroll = WORLD.baseScroll + (state.stage - 1) * 22;
    if (wantRun) scroll += WORLD.runBonus;
    if (wantSlow) scroll -= WORLD.slowPenalty;
    if (turkey.hiding) scroll = WORLD.baseScroll * 0.35;
    scroll = Math.max(WORLD.minScroll, scroll);
    state.scroll = scroll;

    // Turkey horizontal movement.
    const targetVx = turkey.hiding ? 0 : wantRun ? TURKEY.maxRun : wantSlow ? -TURKEY.maxRun * 0.7 : 0;
    const accel = TURKEY.runAccel * dt;
    if (turkey.vx < targetVx) turkey.vx = Math.min(targetVx, turkey.vx + accel);
    else if (turkey.vx > targetVx) turkey.vx = Math.max(targetVx, turkey.vx - accel);
    turkey.x = Math.min(TURKEY.maxX, Math.max(TURKEY.minX, turkey.x + turkey.vx * dt));
    if (turkey.dashTime > 0) {
      turkey.dashTime -= dt;
      turkey.x = Math.min(TURKEY.maxX, turkey.x + TURKEY.dashSpeed * dt);
    }
    if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
    if (input.dash && turkey.dashCooldown <= 0 && !turkey.hiding) {
      turkey.dashTime = TURKEY.dashTime;
      turkey.dashCooldown = TURKEY.dashCooldown;
      turkey.invuln = Math.max(turkey.invuln, 0.45);
      events |= EVENT_DASH;
    }

    // Hiding in a haystack: only on the ground, only beside one.
    let nearHay = false;
    for (const hay of haystacks) {
      if (hay.active && Math.abs(hay.x + hay.width / 2 - (turkey.x + turkey.width / 2)) < 95) nearHay = true;
    }
    if (input.down && nearHay && turkey.onGround && !turkey.hiding) {
      turkey.hiding = true;
      events |= EVENT_HIDE;
    } else if (turkey.hiding && (!input.down || !nearHay)) {
      turkey.hiding = false;
    }

    // Jump + gravity.
    if (input.jump && turkey.onGround && !turkey.hiding) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.onGround = false;
    }
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= FIELD.groundY - turkey.height) {
      turkey.y = FIELD.groundY - turkey.height;
      turkey.vy = 0;
      turkey.onGround = true;
    }
    if (turkey.invuln > 0) turkey.invuln = Math.max(0, turkey.invuln - dt);
    turkey.runPhase += dt * (4 + scroll / 60);

    // The farmer.
    const threw = farmerApi.step(dt, scroll, turkey.hiding, turkey.x);
    if (threw && !harmless) throwKnife();
    if (state.farmer.mode === FARMER_GRAB) state.farmer.mode = 'chase';
    if (state.farmer.spotted && !state.farmer.spottedBefore) events |= EVENT_SPOTTED;
    state.farmer.spottedBefore = state.farmer.spotted;
    if (!harmless && state.farmer.gap <= FARMER.grabRange && turkey.invuln === 0) {
      farmerApi.grab();
      turkey.x = Math.min(TURKEY.maxX, turkey.x + 170);
      events = loseLife(events);
      if (state.over) return events;
    }

    // Spawning.
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      const base = SPAWN.obstacleEvery[state.stage - 1];
      state.obstacleTimer = base + random() * SPAWN.obstacleJitter;
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnPickup();
      state.cornTimer = SPAWN.cornEvery + random() * SPAWN.cornJitter;
    }
    state.hayTimer -= dt;
    if (state.hayTimer <= 0) {
      spawnHaystack();
      state.hayTimer = SPAWN.hayEvery + random() * 3;
    }

    // Obstacles move with the world; knives fly and spin.
    for (const item of obstacles) {
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE) {
        item.vy += 380 * dt;
        item.x += (item.vx - scroll) * dt;
        item.y += item.vy * dt;
        item.rot += dt * 9;
        if (item.y > FIELD.groundY + 30 || item.x > FIELD.width + 80) item.active = false;
      } else {
        item.x -= scroll * dt;
        if (item.x + item.width < -40) item.active = false;
      }
      if (!item.active || harmless) continue;
      if (!item.passed && item.x + item.width < turkey.x) {
        item.passed = true;
        if (item.kind !== KIND_KNIFE) {
          state.score += WORLD.dodgeScore;
          events |= 0;
        }
      }
      if (turkey.hiding || turkey.invuln > 0) continue;
      const box = { x: turkey.x + 12, y: turkey.y + 8, width: turkey.width - 24, height: turkey.height - 10 };
      if (overlaps(item, box)) {
        item.active = false;
        if (item.kind === KIND_KNIFE) burst(item.x, item.y, '#dfe6ee', 8, 200);
        events = loseLife(events);
        if (state.over) return events;
      }
    }

    // Pickups drift left and bob; collecting them scores.
    for (const item of pickups) {
      if (!item.active) continue;
      item.x -= scroll * dt;
      item.bob += dt * 4;
      item.y += Math.sin(item.bob) * 12 * dt;
      if (item.x + item.width < -40) { item.active = false; continue; }
      if (harmless || turkey.hiding) continue;
      const box = { x: turkey.x, y: turkey.y - 6, width: turkey.width, height: turkey.height + 6 };
      if (overlaps(item, box)) {
        item.active = false;
        if (item.kind === KIND_CORN) {
          state.score += WORLD.cornScore;
          burst(item.x, item.y, '#ffd23d', 8, 160);
        } else if (item.kind === KIND_PIE) {
          state.lives = Math.min(WORLD.maxLives, state.lives + 1);
          state.score += WORLD.cornScore;
          burst(item.x, item.y, '#c96a1e', 10, 180);
        } else {
          state.score += WORLD.featherScore;
          burst(item.x, item.y, '#fff6e0', 12, 220);
        }
        events |= EVENT_CORN;
      }
    }

    // Haystacks drift left.
    for (const hay of haystacks) {
      if (!hay.active) continue;
      hay.x -= scroll * dt;
      if (hay.x + hay.width < -40) hay.active = false;
    }

    // Particles fade.
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
    }

    // Distance, score, stage, escape.
    if (!harmless) {
      state.distance += (scroll * dt) / 50;
      state.score += (scroll * dt) / 50 * WORLD.meterScore;
    }
    const nextStage = stageOf(state.distance);
    if (!harmless && nextStage !== state.stage) {
      state.stage = nextStage;
      state.message = nextStage === 2 ? 'STAGE 2 — THE BARN' : 'STAGE 3 — THE KITCHEN';
      state.messageTime = 2.6;
      events |= EVENT_STAGE;
    }
    if (!harmless && state.distance >= WORLD.escapeDistance) {
      state.escaped = true;
      for (let i = 0; i < 3; i += 1) burst(300 + random() * 600, 200 + random() * 200, ['#e8a33d', '#7fc94f', '#c94f3d'][i], 12, 260);
      return events | EVENT_ESCAPED;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
