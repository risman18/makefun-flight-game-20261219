// render-hud.js — instruments that look flown: heading tape, speed and
// altitude tapes, a lit gauge cluster, mission card with route map, score,
// reticle, warnings, and the menu / pause / debrief screens. Big numbers,
// glass panels, amber and cyan light — readable at a glance, even shrunk.

import { MISSIONS, PALETTES, clamp } from './world.js';

const FONT = 'system-ui, "Segoe UI", Roboto, sans-serif';

function glass(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = 'rgba(10,16,34,0.62)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,210,255,0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#eef6ff', weight = 700, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

// One round lit gauge: bezel, tick ring, needle, digital window, label.
export function drawGauge(ctx, cx, cy, r, label, unit, value, lo, hi, color, state) {
  const face = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
  face.addColorStop(0, '#2a3854');
  face.addColorStop(0.75, '#141d31');
  face.addColorStop(1, '#0a101f');
  ctx.fillStyle = '#05080f';
  ctx.beginPath(); ctx.arc(cx, cy, r * 1.06, 0, 7); ctx.fill();
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,150,0.5)';
  ctx.lineWidth = Math.max(1.2, r * 0.03);
  ctx.stroke();
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  for (let i = 0; i <= 10; i++) {
    const a = a0 + (a1 - a0) * (i / 10);
    const inner = i % 5 === 0 ? r * 0.74 : r * 0.82;
    ctx.strokeStyle = i % 5 === 0 ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = i % 5 === 0 ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  const frac = clamp((value - lo) / (hi - lo), 0, 1);
  const na = a0 + (a1 - a0) * frac;
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.lineWidth = Math.max(2.4, r * 0.055);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(na) * r * 0.16, cy - Math.sin(na) * r * 0.16);
  ctx.lineTo(cx + Math.cos(na) * r * 0.8, cy + Math.sin(na) * r * 0.8);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e8eef6';
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.11, 0, 7); ctx.fill();
  // Digital window and label.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(cx - r * 0.52, cy + r * 0.34, r * 1.04, r * 0.34, r * 0.07);
  ctx.fill();
  text(ctx, `${Math.round(value)}${unit}`, cx, cy + r * 0.585, r * 0.30, color, 800, 'center');
  text(ctx, label, cx, cy - r * 0.44, r * 0.20, 'rgba(230,242,255,0.85)', 700, 'center');
  void state;
}

export function drawHud(ctx, state) {
  const { w, h } = state.view;
  const u = h / 720;
  const pal = PALETTES[state.palette];
  drawHeadingTape(ctx, state, u);
  drawTape(ctx, state, u, 'left');
  drawTape(ctx, state, u, 'right');
  drawMissionCard(ctx, state, u, pal);
  drawScoreCard(ctx, state, u, pal);
  drawReticle(ctx, state, u, pal);
  if (state.camera === 'chase') drawInstrumentBar(ctx, state, u);
  drawBanner(ctx, state, u, pal);
  drawWarnings(ctx, state, u);
  text(ctx, 'Mouse / WASD fly · Shift·Ctrl throttle · G gear · F flaps · C camera · P pause',
    w / 2, h - 10 * u, 12.5 * u, 'rgba(238,246,255,0.55)', 600, 'center');
}

function drawHeadingTape(ctx, state, u) {
  const { w } = state.view;
  const tw = 430 * u, th = 40 * u, x = w / 2 - tw / 2, y = 14 * u;
  glass(ctx, x, y, tw, th, 10 * u);
  const heading = state.plane.heading;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 3, tw - 8, th - 6, 8 * u);
  ctx.clip();
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -70; d <= 70; d += 5) {
    const deg = ((Math.round(heading / 5) * 5 + d) % 360 + 360) % 360;
    const px = w / 2 + (d - (heading % 5)) * 3.1 * u;
    const major = deg % 45 === 0;
    ctx.strokeStyle = major ? '#ffd166' : 'rgba(255,255,255,0.55)';
    ctx.lineWidth = major ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(px, y + th - 6 * u);
    ctx.lineTo(px, y + th - (major ? 16 : 11) * u);
    ctx.stroke();
    if (major) text(ctx, names[deg], px, y + 19 * u, 15 * u, '#ffd166', 800, 'center');
    else if (deg % 30 === 0) text(ctx, String(deg / 10).padStart(2, '0'), px, y + 18 * u, 11 * u, 'rgba(238,246,255,0.8)', 600, 'center');
  }
  ctx.restore();
  // Lubber line and digital heading.
  ctx.fillStyle = '#ff7a3d';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 7 * u, y - 1);
  ctx.lineTo(w / 2 + 7 * u, y - 1);
  ctx.lineTo(w / 2, y + 9 * u);
  ctx.closePath();
  ctx.fill();
  text(ctx, `${String(Math.round(heading)).padStart(3, '0')}°`, w / 2, y + th + 22 * u, 19 * u, '#ffffff', 800, 'center');
}

function drawTape(ctx, state, u, side) {
  const { w, h } = state.view;
  const isSpeed = side === 'left';
  const value = isSpeed ? state.plane.speed : state.plane.alt;
  const step = isSpeed ? 20 : 200;
  const tw = 86 * u, th = 300 * u;
  const x = isSpeed ? 18 * u : w - 18 * u - tw;
  const y = h * 0.30;
  glass(ctx, x, y, tw, th, 12 * u);
  text(ctx, isSpeed ? 'SPEED kt' : 'ALT ft', x + tw / 2, y + 24 * u, 13 * u, 'rgba(190,220,255,0.9)', 800, 'center');
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 32 * u, tw - 6, th - 64 * u, 8 * u);
  ctx.clip();
  const base = Math.round(value / step) * step;
  for (let k = -3; k <= 3; k++) {
    const v = base + k * step;
    if (v < 0) continue;
    const py = y + th / 2 - (v - value) / step * 32 * u;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (isSpeed) { ctx.moveTo(x + tw - 16 * u, py); ctx.lineTo(x + tw - 5 * u, py); }
    else { ctx.moveTo(x + 5 * u, py); ctx.lineTo(x + 16 * u, py); }
    ctx.stroke();
    text(ctx, String(v), x + tw / 2 + (isSpeed ? -6 : 6) * u, py + 5 * u, 14.5 * u, 'rgba(238,246,255,0.85)', 600, 'center');
  }
  ctx.restore();
  // Current value bug.
  ctx.fillStyle = isSpeed ? '#57e6d9' : '#ffb36b';
  ctx.beginPath();
  ctx.roundRect(x + 6 * u, y + th / 2 - 17 * u, tw - 12 * u, 34 * u, 7 * u);
  ctx.fill();
  text(ctx, String(Math.round(value)), x + tw / 2, y + th / 2 + 7 * u, 21 * u, '#0b1428', 900, 'center');
  const sub = isSpeed ? `THR ${Math.round(state.plane.throttle * 100)}%` : `${state.plane.sink > 0 ? '▼' : '▲'} ${Math.abs(Math.round(state.plane.sink))} fpm`;
  text(ctx, sub, x + tw / 2, y + th - 12 * u, 12.5 * u, 'rgba(190,220,255,0.9)', 700, 'center');
}

function drawMissionCard(ctx, state, u, pal) {
  const m = MISSIONS[state.missionIndex];
  const x = 18 * u, y = 14 * u, w = 292 * u, h = 118 * u;
  glass(ctx, x, y, w, h, 14 * u);
  ctx.fillStyle = pal.accent;
  ctx.beginPath(); ctx.roundRect(x, y, 7 * u, h, 3 * u); ctx.fill();
  text(ctx, m.name.toUpperCase(), x + 20 * u, y + 32 * u, 21 * u, '#ffffff', 900);
  const objective = state.phase === 'rings'
    ? `RING ${Math.min(state.ringIndex + 1, state.rings.length)} / ${state.rings.length}`
    : state.phase === 'final' ? 'LAND AT VALE FIELD' : 'LANDED';
  text(ctx, objective, x + 20 * u, y + 58 * u, 16 * u, pal.accent2, 800);
  const mins = Math.max(0, Math.floor(state.timeLeft / 60));
  const secs = Math.max(0, Math.floor(state.timeLeft % 60));
  text(ctx, state.phase === 'final' ? `⏱ ${mins}:${String(secs).padStart(2, '0')}   RWY ${Math.max(0, Math.round(state.runwayDist))} m` : `⏱ ${mins}:${String(secs).padStart(2, '0')}   WIND ${Math.round(Math.abs(state.gust))} kt`,
    x + 20 * u, y + 84 * u, 14.5 * u, 'rgba(238,246,255,0.85)', 600);
  // Route map: rings as dots, the aircraft climbing the strip.
  const mx = x + 196 * u, my = y + 16 * u, mw = 78 * u, mh = 86 * u;
  ctx.strokeStyle = 'rgba(160,210,255,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 8 * u); ctx.stroke();
  state.rings.forEach((ring, i) => {
    const rx = mx + mw / 2 + ring.x / 2600 * mw;
    const ry = my + mh - 8 * u - (i / Math.max(1, state.rings.length - 1)) * (mh - 22 * u);
    ctx.fillStyle = ring.state === 'hit' ? '#39ff88' : ring.state === 'missed' ? '#ff5b5b'
      : i === state.ringIndex ? '#ffb84d' : 'rgba(140,230,225,0.8)';
    ctx.beginPath(); ctx.arc(rx, ry, i === state.ringIndex ? 4.4 * u : 3 * u, 0, 7); ctx.fill();
  });
  const py = my + mh - 8 * u - (state.ringIndex / Math.max(1, state.rings.length)) * (mh - 22 * u);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(mx + mw / 2 + state.pos.x / 2600 * mw, py - 6 * u);
  ctx.lineTo(mx + mw / 2 + state.pos.x / 2600 * mw - 5 * u, py + 5 * u);
  ctx.lineTo(mx + mw / 2 + state.pos.x / 2600 * mw + 5 * u, py + 5 * u);
  ctx.closePath(); ctx.fill();
  text(ctx, `COMBO ×${Math.max(1, state.combo)}`, x + 20 * u, y + 106 * u, 13.5 * u,
    state.combo >= 3 ? '#ffd166' : 'rgba(238,246,255,0.6)', 800);
}

function drawScoreCard(ctx, state, u, pal) {
  const { w } = state.view;
  const cw = 210 * u, ch = 86 * u, x = w - 18 * u - cw, y = 14 * u;
  glass(ctx, x, y, cw, ch, 14 * u);
  text(ctx, 'SCORE', x + cw - 18 * u, y + 28 * u, 13 * u, 'rgba(190,220,255,0.9)', 800, 'right');
  text(ctx, state.score.toLocaleString('en-US'), x + cw - 18 * u, y + 62 * u, 34 * u, '#ffffff', 900, 'right');
  ctx.fillStyle = pal.accent;
  ctx.beginPath(); ctx.roundRect(x + cw - 7 * u, y, 7 * u, ch, 3 * u); ctx.fill();
}

function drawReticle(ctx, state, u, pal) {
  const { w, h } = state.view;
  const cx = w / 2, cy = h * 0.455 + state.plane.pitch * h * 0.55;
  ctx.strokeStyle = 'rgba(140,255,240,0.85)';
  ctx.lineWidth = 2 * u;
  ctx.beginPath(); ctx.arc(cx, cy, 17 * u, 0, 7); ctx.stroke();
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * 24 * u, cy + dy * 24 * u);
    ctx.lineTo(cx + dx * 40 * u, cy + dy * 40 * u);
    ctx.stroke();
  }
  ctx.fillStyle = '#8cfff0';
  ctx.beginPath(); ctx.arc(cx, cy, 2.6 * u, 0, 7); ctx.fill();
  // Pointer toward the next ring when it sits off-centre.
  const ring = state.rings[state.ringIndex];
  if (state.phase === 'rings' && ring) {
    const dx = ring.x - state.pos.x, dy = ring.alt - state.plane.alt;
    if (Math.abs(dx) > 260 || Math.abs(dy) > 420) {
      const a = Math.atan2(-dy * 0.55, dx);
      const px = cx + Math.cos(a) * 74 * u, py = cy + Math.sin(a) * 74 * u;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a);
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.moveTo(13 * u, 0); ctx.lineTo(-8 * u, -8 * u); ctx.lineTo(-8 * u, 8 * u);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
}

function drawInstrumentBar(ctx, state, u) {
  const { w, h } = state.view;
  const p = state.plane;
  const bw = 760 * u, bh = 104 * u, x = w / 2 - bw / 2, y = h - bh - 26 * u;
  glass(ctx, x, y, bw, bh, 16 * u);
  const gy = y + bh / 2, gr = 40 * u;
  drawGauge(ctx, x + 74 * u, gy, gr, 'SPEED', '', p.speed, 0, 320, '#57e6d9', state);
  drawGauge(ctx, x + 196 * u, gy, gr, 'ALT', '', p.alt, 0, 6000, '#ffb36b', state);
  drawGauge(ctx, x + 318 * u, gy, gr, 'HDG', '°', p.heading, 0, 360, '#ffd166', state);
  drawGauge(ctx, x + 440 * u, gy, gr, 'FUEL', '%', p.fuel, 0, 100, p.fuel < 18 ? '#ff5b5b' : '#8dff9a', state);
  // Throttle and hull bars with gear/flap lamps.
  const bx = x + 522 * u, bw2 = 206 * u;
  text(ctx, `THROTTLE ${Math.round(p.throttle * 100)}%`, bx, y + 50 * u, 14 * u, 'rgba(238,246,255,0.9)', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(bx, y + 56 * u, bw2, 11 * u, 5 * u); ctx.fill();
  const tg = ctx.createLinearGradient(bx, 0, bx + bw2, 0);
  tg.addColorStop(0, '#57e6d9'); tg.addColorStop(0.7, '#ffd166'); tg.addColorStop(1, '#ff7a3d');
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.roundRect(bx, y + 56 * u, bw2 * p.throttle, 11 * u, 5 * u); ctx.fill();
  text(ctx, `HULL ${Math.round(100 - p.damage)}%`, bx, y + 84 * u, 14 * u, 'rgba(238,246,255,0.9)', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(bx + 92 * u, y + 75 * u, bw2 - 92 * u, 10 * u, 5 * u); ctx.fill();
  ctx.fillStyle = p.damage > 60 ? '#ff5b5b' : '#8dff9a';
  ctx.beginPath(); ctx.roundRect(bx + 92 * u, y + 75 * u, (bw2 - 92 * u) * (1 - p.damage / 100), 10 * u, 5 * u); ctx.fill();
  const lamps = [['GEAR', p.gear, '#39ff88'], ['FLAPS', p.flaps, '#ffd166']];
  lamps.forEach(([label, on, color], i) => {
    const lx = x + bw - 196 * u + i * 92 * u;
    ctx.fillStyle = on ? color : 'rgba(255,255,255,0.12)';
    ctx.shadowColor = color;
    ctx.shadowBlur = on ? 12 : 0;
    ctx.beginPath(); ctx.roundRect(lx, y + 9 * u, 84 * u, 21 * u, 6 * u); ctx.fill();
    ctx.shadowBlur = 0;
    text(ctx, label, lx + 42 * u, y + 24 * u, 12.5 * u,
      on ? '#10182c' : 'rgba(238,246,255,0.5)', 800, 'center');
  });
}

function drawBanner(ctx, state, u, pal) {
  const { w, h } = state.view;
  if (state.message && state.time < state.message.until) {
    const fade = clamp((state.message.until - state.time) / 0.6, 0, 1);
    ctx.globalAlpha = fade;
    text(ctx, state.message.text, w / 2, h * 0.185, 40 * u, '#ffffff', 900, 'center');
    ctx.fillStyle = pal.accent;
    ctx.fillRect(w / 2 - 90 * u, h * 0.185 + 12 * u, 180 * u, 3.5 * u);
    text(ctx, state.message.sub, w / 2, h * 0.185 + 40 * u, 17.5 * u, 'rgba(238,246,255,0.92)', 600, 'center');
    ctx.globalAlpha = 1;
  }
  state.popups.forEach((pop, i) => {
    const age = state.time - pop.born;
    if (age > 2.2) return;
    ctx.globalAlpha = clamp(1 - age / 2.2, 0, 1);
    text(ctx, pop.text, w / 2, h * 0.255 - age * 26 * u + i * 30 * u, 27 * u,
      pop.good ? '#ffd166' : '#ff8a8a', 900, 'center');
    ctx.globalAlpha = 1;
  });
}

function drawWarnings(ctx, state, u) {
  const { w, h } = state.view;
  const p = state.plane;
  const warnings = [];
  if (p.stalled) warnings.push(['STALL', '#ff4b4b']);
  if (p.fuel < 18 && p.fuel > 0) warnings.push(['LOW FUEL', '#ffb36b']);
  if (p.speed > 425) warnings.push(['OVERSPEED', '#ff4b4b']);
  if (state.phase === 'final' && !p.gear && state.runwayDist < 2600) warnings.push(['GEAR UP — PRESS G', '#ffb36b']);
  warnings.forEach(([label, color], i) => {
    if (Math.sin(state.time * 6) < -0.4 && label === 'STALL') return;
    const y = h * 0.245 + i * 40 * u;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 118 * u, y - 24 * u, 236 * u, 34 * u, 8 * u);
    ctx.fill();
    ctx.shadowBlur = 0;
    text(ctx, label, w / 2, y, 19 * u, '#14100a', 900, 'center');
  });
}

// ---- Screens ---------------------------------------------------------------

export function menuCardRects(view) {
  const { w, h } = view;
  const u = h / 720;
  const cw = 330 * u, ch = 172 * u, gap = 26 * u;
  const total = cw * 3 + gap * 2;
  return MISSIONS.map((_, i) => ({
    x: w / 2 - total / 2 + i * (cw + gap),
    y: h * 0.545,
    w: cw, h: ch,
  }));
}

export function drawMenu(ctx, state) {
  const { w, h } = state.view;
  const u = h / 720;
  const pal = PALETTES[state.palette];
  // Title block over the live valley.
  text(ctx, 'AURORA VALE', w / 2, h * 0.155, 74 * u, '#ffffff', 900, 'center');
  text(ctx, 'R I N G   R U N N E R', w / 2, h * 0.155 + 44 * u, 25 * u, pal.accent, 800, 'center');
  text(ctx, 'Thread the rings. Mind the fuel. Bring her home to Vale Field.',
    w / 2, h * 0.155 + 78 * u, 18 * u, 'rgba(238,246,255,0.92)', 600, 'center');
  const rects = menuCardRects(state.view);
  MISSIONS.forEach((m, i) => {
    const r = rects[i];
    const selected = i === state.missionIndex;
    glass(ctx, r.x, r.y, r.w, r.h, 16 * u);
    if (selected) {
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 16 * u); ctx.stroke();
    }
    text(ctx, `${i + 1}`, r.x + 26 * u, r.y + 46 * u, 34 * u, pal.accent, 900);
    text(ctx, m.name, r.x + 62 * u, r.y + 44 * u, 25 * u, '#ffffff', 900);
    wrapText(ctx, m.brief, r.x + 26 * u, r.y + 78 * u, r.w - 52 * u, 21 * u, 15.5 * u, 'rgba(238,246,255,0.88)');
    text(ctx, `◎ ${m.rings} rings   ⏱ ${m.minutes} min   ⛽ ${m.fuel}%`,
      r.x + 26 * u, r.y + r.h - 24 * u, 15 * u, pal.accent2, 800);
  });
  text(ctx, 'Click a sortie or press 1 · 2 · 3, then ENTER to fly',
    w / 2, h * 0.545 + 172 * u + 44 * u, 19 * u, '#ffffff', 800, 'center');
  text(ctx, 'Mouse / WASD / arrows fly · Shift·Ctrl or wheel throttle · G gear · F flaps · C camera · P pause · M sound',
    w / 2, h - 26 * u, 14.5 * u, 'rgba(238,246,255,0.75)', 600, 'center');
}

function wrapText(ctx, str, x, y, maxWidth, lineHeight, size, color) {
  ctx.font = `600 ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  const words = str.split(' ');
  let line = '', ly = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, ly);
      line = word;
      ly += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, ly);
}

export function drawPause(ctx, state) {
  const { w, h } = state.view;
  const u = h / 720;
  ctx.fillStyle = 'rgba(6,10,24,0.55)';
  ctx.fillRect(0, 0, w, h);
  text(ctx, 'PAUSED', w / 2, h * 0.44, 54 * u, '#ffffff', 900, 'center');
  text(ctx, 'P to resume · R to restart the sortie · Esc for the menu',
    w / 2, h * 0.44 + 42 * u, 18 * u, 'rgba(238,246,255,0.9)', 600, 'center');
}

export function drawDebrief(ctx, state) {
  const { w, h } = state.view;
  const u = h / 720;
  const pal = PALETTES[state.palette];
  const r = state.result;
  ctx.fillStyle = 'rgba(6,10,24,0.45)';
  ctx.fillRect(0, 0, w, h);
  const cw = 640 * u, ch = 330 * u, x = w / 2 - cw / 2, y = h * 0.27;
  glass(ctx, x, y, cw, ch, 20 * u);
  text(ctx, r.won ? 'SORTIE COMPLETE' : 'SORTIE OVER', w / 2, y + 66 * u, 42 * u,
    r.won ? '#8dff9a' : '#ff8a8a', 900, 'center');
  wrapText(ctx, r.detail, x + 48 * u, y + 108 * u, cw - 96 * u, 26 * u, 18 * u, 'rgba(238,246,255,0.92)');
  const rows = [
    ['Rings', `${state.ringsHit} / ${state.rings.length}`],
    ['Best combo', `×${Math.max(1, state.bestCombo)}`],
    ['Time bonus', `+${r.timeBonus}`],
    ['Final score', state.score.toLocaleString('en-US')],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 168 * u + i * 34 * u;
    text(ctx, label, x + 64 * u, ry, 18 * u, 'rgba(190,220,255,0.9)', 700);
    text(ctx, value, x + cw - 64 * u, ry, 20 * u, i === 3 ? pal.accent : '#ffffff', 900, 'right');
  });
  text(ctx, 'ENTER fly again · Esc menu', w / 2, y + ch - 22 * u, 16 * u, 'rgba(238,246,255,0.85)', 700, 'center');
}
