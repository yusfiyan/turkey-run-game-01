// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred. All art is
// drawn from code — a Thanksgiving farm in three stages (farmyard, barn,
// kitchen) with an autumn palette, a running turkey with a fanned tail,
// Farmer Jed with his pitchfork, the oven, spinning carving knives, corn,
// haystacks to hide in, and a HUD that reads at a glance.
import { FIELD, FONT, PALETTE, STAGE_HINTS, STAGE_NAMES, TURKEY, WORLD } from './config.js';
import { KIND_BALE, KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_KNIFE, KIND_OVEN, KIND_PIE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const PANEL = { width: 660, line: 32 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) { value = next; text = prefix + next; }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const distLabel = cachedLabel('');
  const finalLabel = cachedLabel('SCORE ');
  const bestLabel = cachedLabel('BEST ');
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, bold) {
    const key = size + (bold ? 'b' : '');
    if (!fonts.has(key)) fonts.set(key, `${bold ? 'bold ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function drawSky(state) {
    const grad = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.55, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    circle(1080, 110, 52, PALETTE.sun);
    circle(1080, 110, 66, 'rgba(255,243,196,0.35)');
    // Clouds drift with the world.
    const off = (state.distance * 14) % 1400;
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 360 - off) % 1400 + 1400) % 1400 - 60;
      const cy = 70 + i * 38;
      context.fillStyle = PALETTE.cloud;
      context.beginPath();
      context.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
      context.ellipse(cx + 34, cy + 6, 44, 16, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Parallax hills and trees.
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      context.lineTo(x, FIELD.groundY - 70 - Math.sin((x + state.distance * 8) * 0.004) * 34);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.hillNear;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      context.lineTo(x, FIELD.groundY - 26 - Math.sin((x + state.distance * 22) * 0.006) * 18);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
  }

  function drawStageBackdrop(state) {
    if (state.stage === 1) {
      // Red barn and a fence line on the horizon.
      context.fillStyle = PALETTE.barn;
      context.fillRect(880, 420, 220, 200);
      context.fillStyle = PALETTE.barnRoof;
      context.beginPath();
      context.moveTo(860, 420); context.lineTo(990, 330); context.lineTo(1120, 420);
      context.closePath(); context.fill();
      context.fillStyle = '#fff6e0';
      context.fillRect(960, 470, 60, 60);
      context.strokeStyle = PALETTE.barnRoof; context.lineWidth = 4;
      context.strokeRect(960, 470, 60, 60);
      context.beginPath(); context.moveTo(960, 500); context.lineTo(1020, 500);
      context.moveTo(990, 470); context.lineTo(990, 530); context.stroke();
      context.fillStyle = PALETTE.fence;
      for (let x = 0; x < FIELD.width; x += 90) context.fillRect(x, 560, 8, 60);
      context.fillRect(0, 572, FIELD.width, 8);
      context.fillRect(0, 596, FIELD.width, 8);
    } else if (state.stage === 2) {
      // Barn interior: wooden beams and hanging lanterns.
      context.fillStyle = 'rgba(90, 52, 19, 0.35)';
      context.fillRect(0, 0, FIELD.width, FIELD.groundY);
      context.fillStyle = PALETTE.fence;
      for (let x = 60; x < FIELD.width; x += 240) context.fillRect(x, 0, 26, FIELD.groundY);
      context.fillRect(0, 120, FIELD.width, 18);
      for (let i = 0; i < 3; i += 1) {
        const lx = 260 + i * 380;
        context.fillStyle = '#3d2a12';
        context.fillRect(lx - 2, 138, 4, 26);
        circle(lx, 182, 16, PALETTE.fire);
        circle(lx, 182, 24, 'rgba(255,176,42,0.3)');
      }
    } else {
      // Farmhouse kitchen: window, checked curtains, the big oven on the wall.
      context.fillStyle = PALETTE.house;
      context.fillRect(0, 0, FIELD.width, FIELD.groundY);
      context.fillStyle = '#bfe3f0';
      context.fillRect(120, 120, 200, 220);
      context.strokeStyle = PALETTE.houseRoof; context.lineWidth = 8;
      context.strokeRect(120, 120, 200, 220);
      context.beginPath(); context.moveTo(220, 120); context.lineTo(220, 340);
      context.moveTo(120, 230); context.lineTo(320, 230); context.stroke();
      context.fillStyle = PALETTE.oven;
      context.fillRect(980, 300, 220, 320);
      context.fillStyle = PALETTE.ovenHot;
      context.fillRect(1010, 360, 160, 120);
      context.fillStyle = PALETTE.fire;
      context.beginPath();
      context.moveTo(1030, 470); context.lineTo(1060, 400); context.lineTo(1090, 470);
      context.lineTo(1120, 410); context.lineTo(1150, 470);
      context.closePath(); context.fill();
      text('HOT!', 1090, 340, 26, PALETTE.text, 'center', true);
      text('THANKSGIVING DINNER  ·  6 PM', 640, 90, 24, '#8a4a2e', 'center', true);
    }
  }

  function drawGround(state) {
    context.fillStyle = state.stage === 3 ? '#c9a06a' : PALETTE.grass;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.dirt;
    context.fillRect(0, FIELD.groundY + 34, FIELD.width, FIELD.height - FIELD.groundY - 34);
    context.fillStyle = PALETTE.dirtDark;
    for (let i = 0; i < 14; i += 1) {
      const x = ((i * 173 - state.distance * 46) % 1400 + 1400) % 1400 - 60;
      context.beginPath();
      context.ellipse(x, FIELD.groundY + 66, 26, 6, 0, 0, Math.PI * 2);
      context.fill();
    }
    if (state.stage !== 3) {
      context.fillStyle = PALETTE.grass;
      for (let x = 0; x < FIELD.width; x += 26) {
        const sway = Math.sin((x + state.distance * 30) * 0.02) * 3;
        context.beginPath();
        context.moveTo(x, FIELD.groundY);
        context.lineTo(x + 4 + sway, FIELD.groundY - 12);
        context.lineTo(x + 8, FIELD.groundY);
        context.closePath(); context.fill();
      }
    }
  }

  function drawHaystack(hay) {
    const cx = hay.x + hay.width / 2;
    const base = FIELD.groundY;
    context.fillStyle = PALETTE.hayDark;
    context.beginPath();
    context.moveTo(hay.x, base);
    context.quadraticCurveTo(cx - 40, base - 110, cx, base - 118);
    context.quadraticCurveTo(cx + 40, base - 110, hay.x + hay.width, base);
    context.closePath(); context.fill();
    context.fillStyle = PALETTE.hay;
    context.beginPath();
    context.moveTo(hay.x + 8, base);
    context.quadraticCurveTo(cx - 30, base - 92, cx, base - 100);
    context.quadraticCurveTo(cx + 30, base - 92, hay.x + hay.width - 8, base);
    context.closePath(); context.fill();
    context.strokeStyle = PALETTE.hayDark; context.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      context.beginPath();
      context.moveTo(cx + i * 16, base - 96);
      context.lineTo(cx + i * 20, base - 30);
      context.stroke();
    }
  }

  function drawFence(item) {
    context.fillStyle = PALETTE.fence;
    context.fillRect(item.x, item.y + 8, 6, item.height - 8);
    context.fillRect(item.x + item.width - 6, item.y + 8, 6, item.height - 8);
    context.fillRect(item.x - 8, item.y + 18, item.width + 16, 9);
    context.fillRect(item.x - 8, item.y + 42, item.width + 16, 9);
  }

  function drawBale(item) {
    circle(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, PALETTE.hay);
    context.strokeStyle = PALETTE.hayDark; context.lineWidth = 3;
    context.beginPath(); context.arc(item.x + item.width / 2, item.y + item.height / 2, item.width / 4, 0, Math.PI * 2); context.stroke();
    context.beginPath(); context.arc(item.x + item.width / 2, item.y + item.height / 2, item.width / 2 - 6, 0.4, Math.PI * 1.4); context.stroke();
  }

  function drawOven(item) {
    context.fillStyle = PALETTE.oven;
    context.fillRect(item.x, item.y, item.width, item.height);
    context.fillStyle = PALETTE.ovenHot;
    context.fillRect(item.x + 14, item.y + 22, item.width - 28, 40);
    context.fillStyle = PALETTE.fire;
    context.beginPath();
    context.moveTo(item.x + 22, item.y + 58); context.lineTo(item.x + 34, item.y + 30);
    context.lineTo(item.x + 48, item.y + 58); context.lineTo(item.x + 62, item.y + 32);
    context.lineTo(item.x + 74, item.y + 58);
    context.closePath(); context.fill();
    context.fillStyle = '#2b2b33';
    context.fillRect(item.x + 8, item.y + item.height - 12, item.width - 16, 8);
    text('OVEN', item.x + item.width / 2, item.y - 8, 16, PALETTE.danger, 'center', true);
  }

  function drawKnife(item) {
    context.save();
    context.translate(item.x + item.width / 2, item.y + item.height / 2);
    context.rotate(item.rot);
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(-26, -4, 18, 8);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(-8, -6); context.lineTo(24, -3); context.lineTo(28, 0);
    context.lineTo(24, 3); context.lineTo(-8, 6); context.closePath(); context.fill();
    context.fillStyle = PALETTE.knifeEdge;
    context.fillRect(-8, 4, 32, 2);
    context.restore();
  }

  function drawPickup(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    if (item.kind === KIND_CORN) {
      context.fillStyle = PALETTE.cornLeaf;
      context.beginPath(); context.ellipse(cx - 12, cy + 8, 10, 5, -0.6, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.ellipse(cx + 12, cy + 8, 10, 5, 0.6, 0, Math.PI * 2); context.fill();
      context.fillStyle = PALETTE.corn;
      context.beginPath(); context.ellipse(cx, cy, 11, 15, 0, 0, Math.PI * 2); context.fill();
      context.fillStyle = '#e8a33d';
      for (let r = -1; r <= 1; r += 1) { context.fillRect(cx - 7, cy + r * 8, 14, 2); }
    } else if (item.kind === KIND_PIE) {
      context.fillStyle = '#e8c88a';
      context.beginPath(); context.moveTo(cx - 16, cy + 10); context.lineTo(cx + 16, cy + 10); context.lineTo(cx, cy - 14); context.closePath(); context.fill();
      context.fillStyle = PALETTE.pie;
      context.beginPath(); context.moveTo(cx - 12, cy + 8); context.lineTo(cx + 12, cy + 8); context.lineTo(cx, cy - 10); context.closePath(); context.fill();
      circle(cx - 3, cy + 2, 3, '#7a2e1e');
    } else if (item.kind === KIND_FEATHER) {
      context.save();
      context.translate(cx, cy);
      context.rotate(-0.5);
      context.fillStyle = '#ffe9a8';
      context.beginPath(); context.ellipse(0, 0, 7, 17, 0, 0, Math.PI * 2); context.fill();
      context.strokeStyle = '#e8a33d'; context.lineWidth = 2;
      context.beginPath(); context.moveTo(0, -16); context.lineTo(0, 18); context.stroke();
      context.restore();
    }
  }

  /** The turkey: fanned tail, brown body, grey head, red wattle, running legs. */
  function drawTurkey(t) {
    const cx = t.x + t.width / 2;
    const base = t.y + t.height;
    const legSwing = t.onGround ? Math.sin(t.runPhase * 2.4) * 10 : 6;
    const blink = t.invuln > 0 && Math.floor(t.invuln * 10) % 2 === 0;
    if (blink) return;
    // Legs.
    context.strokeStyle = PALETTE.leg; context.lineWidth = 5; context.lineCap = 'round';
    context.beginPath(); context.moveTo(cx - 8, base - 8); context.lineTo(cx - 8 + legSwing, base + 2); context.stroke();
    context.beginPath(); context.moveTo(cx + 8, base - 8); context.lineTo(cx + 8 - legSwing, base + 2); context.stroke();
    // Tail fan.
    const tails = [PALETTE.tailC, PALETTE.tailA, PALETTE.tailB, PALETTE.tailA, PALETTE.tailC];
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.42;
      const len = 46 - Math.abs(i - 2) * 6;
      context.fillStyle = tails[i];
      context.beginPath();
      context.ellipse(cx + Math.cos(angle) * len * 0.55, base - 22 + Math.sin(angle) * len * 0.55, 13, len / 2, angle + Math.PI / 2, 0, Math.PI * 2);
      context.fill();
    }
    // Body.
    context.fillStyle = PALETTE.turkey;
    context.beginPath();
    context.ellipse(cx, base - 24, 30, 24, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(cx - 4, base - 16, 20, 12, 0, 0, Math.PI * 2);
    context.fill();
    // Wing.
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(cx + 2, base - 26, 16, 10, t.onGround ? -0.3 : -1.1, 0, Math.PI * 2);
    context.fill();
    // Head, beak, wattle, eye.
    circle(cx + 22, base - 52, 11, PALETTE.head);
    context.fillStyle = PALETTE.beak;
    context.beginPath(); context.moveTo(cx + 30, base - 54); context.lineTo(cx + 44, base - 50); context.lineTo(cx + 30, base - 46); context.closePath(); context.fill();
    context.fillStyle = PALETTE.wattle;
    context.beginPath(); context.ellipse(cx + 28, base - 40, 4, 7, 0.2, 0, Math.PI * 2); context.fill();
    circle(cx + 25, base - 55, 2.4, '#1c1c1c');
  }

  /** Farmer Jed: straw hat, beard, red shirt, blue overalls, pitchfork. */
  function drawFarmer(state) {
    const f = state.farmer;
    const fx = state.turkey.x - f.gap - 58;
    if (fx < -120 || fx > FIELD.width + 40) return;
    const base = FIELD.groundY;
    const swing = Math.sin(f.anim * 9) * 8;
    const searching = f.mode === 'search';
    // Legs.
    context.strokeStyle = PALETTE.farmerOveralls; context.lineWidth = 9; context.lineCap = 'round';
    context.beginPath(); context.moveTo(fx + 22, base - 42); context.lineTo(fx + 22 + swing, base); context.stroke();
    context.beginPath(); context.moveTo(fx + 38, base - 42); context.lineTo(fx + 38 - swing, base); context.stroke();
    // Body: overalls + shirt.
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(fx + 12, base - 78, 38, 40);
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(fx + 14, base - 52, 34, 52);
    context.fillStyle = '#d9b45b';
    context.fillRect(fx + 14, base - 52, 34, 6);
    // Head + beard + hat.
    circle(fx + 31, base - 88, 13, PALETTE.farmerSkin);
    context.fillStyle = PALETTE.farmerBeard;
    context.beginPath(); context.ellipse(fx + 33, base - 78, 11, 8, 0, 0, Math.PI); context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.fillRect(fx + 14, base - 104, 34, 6);
    context.fillRect(fx + 20, base - 116, 22, 14);
    // Eyes: angry when chasing, puzzled when searching.
    context.fillStyle = '#1c1c1c';
    if (searching) {
      circle(fx + 28, base - 90, 2, '#1c1c1c');
      circle(fx + 38, base - 90, 2, '#1c1c1c');
      text('?', fx + 58, base - 108, 26, PALETTE.text, 'center', true);
    } else {
      context.fillRect(fx + 26, base - 94, 6, 3);
      context.fillRect(fx + 36, base - 94, 6, 3);
    }
    // Pitchfork.
    context.strokeStyle = '#8a6a3a'; context.lineWidth = 4;
    context.beginPath(); context.moveTo(fx + 52, base - 96); context.lineTo(fx + 56, base - 8); context.stroke();
    context.strokeStyle = '#c9c9c9'; context.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      context.beginPath(); context.moveTo(fx + 52 + i * 5, base - 96); context.lineTo(fx + 52 + i * 5, base - 112); context.stroke();
    }
    if (f.spotted) text('GOBBLE?!', fx + 30, base - 128, 20, PALETTE.danger, 'center', true);
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      context.globalAlpha = Math.max(0, p.life / p.max);
      context.fillStyle = p.color;
      context.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    context.globalAlpha = 1;
  }

  function drawHud(state) {
    context.fillStyle = PALETTE.hudBar;
    context.fillRect(0, 0, FIELD.width, 64);
    context.textBaseline = 'top';
    text(scoreLabel(Math.floor(state.score)), 24, 16, 30, PALETTE.text, 'left', true);
    text(STAGE_NAMES[state.stage - 1], 24, 44, 15, PALETTE.muted, 'left');
    // Distance progress bar to freedom.
    const barX = 420; const barW = 440; const barY = 22;
    context.fillStyle = 'rgba(0,0,0,0.4)';
    context.fillRect(barX, barY, barW, 16);
    context.fillStyle = PALETTE.good;
    context.fillRect(barX, barY, barW * Math.min(1, state.distance / WORLD.escapeDistance), 16);
    context.strokeStyle = PALETTE.text; context.lineWidth = 2;
    context.strokeRect(barX, barY, barW, 16);
    for (let s = 1; s < 3; s += 1) {
      const tx = barX + (barW * s) / 3;
      context.beginPath(); context.moveTo(tx, barY - 3); context.lineTo(tx, barY + 19); context.stroke();
    }
    const tx = barX + barW * Math.min(1, state.distance / WORLD.escapeDistance);
    circle(tx, barY + 8, 7, PALETTE.turkey);
    circle(tx + 4, barY + 2, 4, PALETTE.head);
    text('FREEDOM', barX + barW + 10, barY - 1, 15, PALETTE.text, 'left', true);
    text(distLabel(`${Math.floor(state.distance)}m / ${WORLD.escapeDistance}m`), 640, 44, 15, PALETTE.muted, 'center');
    // Lives as feathers.
    text('LIVES', FIELD.width - 150, 16, 18, PALETTE.text, 'left', true);
    for (let i = 0; i < WORLD.maxLives; i += 1) {
      const lx = FIELD.width - 150 + i * 34;
      context.save();
      context.translate(lx + 12, 48);
      context.rotate(-0.4);
      context.fillStyle = i < state.lives ? '#ffe9a8' : 'rgba(255,255,255,0.18)';
      context.beginPath(); context.ellipse(0, 0, 6, 13, 0, 0, Math.PI * 2); context.fill();
      context.restore();
    }
    // Farmer proximity warning.
    if (state.farmer.spotted && !state.turkey.hiding) {
      const flash = Math.floor(state.time * 6) % 2 === 0;
      if (flash) text('! FARMER CLOSE — RUN !', 640, 76, 26, PALETTE.danger, 'center', true);
    }
    if (state.turkey.hiding) text('HIDDEN IN THE HAY — HOLD STILL…', 640, 76, 22, PALETTE.good, 'center', true);
    if (state.messageTime > 0) {
      context.fillStyle = PALETTE.panel;
      context.fillRect(340, 300, 600, 64);
      context.strokeStyle = PALETTE.panelEdge; context.lineWidth = 3;
      context.strokeRect(340, 300, 600, 64);
      text(state.message, 640, 318, 28, PALETTE.text, 'center', true);
    }
    context.textBaseline = 'alphabetic';
  }

  function drawPanel(title, lines, prompt, accent) {
    const height = 120 + lines.length * PANEL.line + 66;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = accent || PALETTE.panelEdge; context.lineWidth = 4;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 72, 52, PALETTE.text, 'center', true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 122 + i * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 26, 23, PALETTE.corn, 'center', true);
  }

  function drawField(state) {
    drawSky(state);
    drawStageBackdrop(state);
    drawGround(state);
    for (const hay of state.haystacks) if (hay.active) drawHaystack(hay);
    for (const item of state.obstacles) {
      if (!item.active) continue;
      if (item.kind === KIND_FENCE) drawFence(item);
      else if (item.kind === KIND_BALE) drawBale(item);
      else if (item.kind === KIND_OVEN) drawOven(item);
      else if (item.kind === KIND_KNIFE) drawKnife(item);
    }
    for (const item of state.pickups) if (item.active) drawPickup(item);
    drawTurkey(state.turkey);
    // Haystacks in front hide the turkey when it ducks behind one.
    for (const hay of state.haystacks) {
      if (!hay.active) continue;
      const near = Math.abs(hay.x + hay.width / 2 - (state.turkey.x + state.turkey.width / 2)) < 95;
      if (state.turkey.hiding && near) drawHaystack(hay);
    }
    drawFarmer(state);
    drawParticles(state);
  }

  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('GOBBLE DASH', [
        'The Great Turkey Escape — Thanksgiving is coming,',
        'and Farmer Jed has picked YOU for dinner.',
        'Run, jump, dash and hide your way to the Freedom Woods!',
        '← → run   ·   SPACE / click jump   ·   SHIFT dash',
        '↓ hide in haystacks   ·   P pause   ·   M mute',
        STAGE_NAMES[0] + '  →  ' + STAGE_NAMES[1] + '  →  ' + STAGE_NAMES[2],
        best > 0 ? bestLabel(best) : 'No best escape yet — be the first!',
      ], 'Press SPACE or click to run for your life!');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The farmer waits. The oven stays hot.', 'Take a breath, turkey.'], 'Press P or click to keep running');
    } else if (screen === SCREEN_OVER) {
      drawPanel('CAUGHT FOR DINNER!', [
        'Farmer Jed finally got his turkey.',
        finalLabel(Math.floor(state.score)) + '   ·   ' + bestLabel(best),
        `You ran ${Math.floor(state.distance)}m of ${WORLD.escapeDistance}m to freedom.`,
        'The oven was already warm. Better luck next Thanksgiving!',
      ], 'Press SPACE or click to escape again', PALETTE.danger);
    } else if (screen === SCREEN_ESCAPED) {
      drawPanel('ESCAPED!', [
        'You made it to the Freedom Woods —',
        'no oven, no carving knife, no Farmer Jed!',
        finalLabel(Math.floor(state.score)) + '   ·   ' + bestLabel(best),
        `A full ${WORLD.escapeDistance}m escape through farm, barn and kitchen.`,
      ], 'Press SPACE or click to run it again', PALETTE.good);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
