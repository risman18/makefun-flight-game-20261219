// render-sky-terrain.js — the painted world: gradient sky and sun, snow-capped
// ridges, patchwork fields scrolling in perspective, the river and the coast,
// clouds, birds, village lights, glowing target rings and Vale Field runway.
// The whole scene rolls gently with the aircraft so the camera never fights.

import { PALETTES, clamp, coastLineX, hash2, horizonY, lakeAt, lerp, project, riverCenterX } from './world.js';

export function drawWorld(ctx, state) {
  const pal = PALETTES[state.palette];
  const { w, h } = state.view;
  ctx.save();
  // Camera roll: the horizon tilts against the bank, softened.
  ctx.translate(w / 2, h * 0.52);
  ctx.rotate(-state.plane.roll * 0.32);
  ctx.translate(-w / 2, -h * 0.52);
  const bleed = Math.max(w, h) * 0.22;
  drawSky(ctx, state, pal, -bleed, -bleed, w + bleed * 2, h + bleed * 2);
  drawRidges(ctx, state, pal);
  drawGround(ctx, state, pal);
  if (state.phase === 'final' || state.phase === 'landed') drawRunway(ctx, state, pal);
  drawRings(ctx, state, pal);
  drawClouds(ctx, state, pal);
  drawBirds(ctx, state, pal);
  ctx.restore();
}

function drawSky(ctx, state, pal, x, y, w, h) {
  const g = ctx.createLinearGradient(0, y, 0, y + h * 0.72);
  pal.sky.forEach((c, i) => g.addColorStop(i / (pal.sky.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  const { w: vw, h: vh } = state.view;
  // Stars fade in as the sky darkens.
  if (pal.stars > 0) {
    for (let i = 0; i < 150; i++) {
      const sx = hash2(i, 3) * vw * 1.3 - vw * 0.15;
      const sy = hash2(i, 9) * vh * 0.42;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 1.4 + i));
      ctx.fillStyle = `rgba(255,255,255,${(pal.stars * tw * (1 - sy / (vh * 0.5))).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, hash2(i, 5) * 1.5 + 0.4, 0, 7);
      ctx.fill();
    }
  }

  // Sun (or moon) with a wide glow and soft god-rays.
  const sunX = vw * pal.sunX - (state.plane.heading - 42) * vw * 0.004;
  const sunY = vh * pal.sunY + state.plane.pitch * vh * 0.4;
  const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, vh * 0.85);
  glow.addColorStop(0, pal.sunGlow + '0.85)');
  glow.addColorStop(0.25, pal.sunGlow + '0.38)');
  glow.addColorStop(1, pal.sunGlow + '0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.translate(sunX, sunY);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.35 + Math.sin(state.time * 0.05) * 0.02;
    ctx.rotate(a);
    const ray = ctx.createLinearGradient(0, 0, vh * 1.15, 0);
    ray.addColorStop(0, pal.sunGlow + '0.13)');
    ray.addColorStop(1, pal.sunGlow + '0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(vh * 1.15, -vh * 0.045);
    ctx.lineTo(vh * 1.15, vh * 0.045);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(-a);
  }
  ctx.restore();
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, vh * 0.052, 0, 7);
  ctx.fill();
  if (state.palette === 'night') { // moon craters
    ctx.fillStyle = 'rgba(160,175,220,0.5)';
    for (const [dx, dy, r] of [[-0.3, -0.2, 0.16], [0.25, 0.3, 0.12], [0.1, -0.45, 0.09]]) {
      ctx.beginPath();
      ctx.arc(sunX + dx * vh * 0.052, sunY + dy * vh * 0.052, r * vh * 0.052, 0, 7);
      ctx.fill();
    }
  }
}

// Layered ridges: seeded sine sums, nearer layers darker and taller, snow on
// the high crests, haze between layers for depth.
function ridgeHeight(seed, t) {
  return (
    Math.sin(t * 1.9 + seed) * 0.42 +
    Math.sin(t * 4.7 + seed * 2.3) * 0.27 +
    Math.sin(t * 10.3 + seed * 4.1) * 0.16 +
    Math.sin(t * 23.0 + seed * 7.7) * 0.08
  );
}
function drawRidges(ctx, state, pal) {
  const { w, h } = state.view;
  const horizon = horizonY(state);
  const layers = [
    { seed: 1.7, amp: h * 0.20, base: horizon + h * 0.012, color: pal.ridges[0], par: 0.35, snow: 0.62 },
    { seed: 4.2, amp: h * 0.26, base: horizon + h * 0.045, color: pal.ridges[1], par: 0.7, snow: 0.7 },
    { seed: 8.9, amp: h * 0.17, base: horizon + h * 0.10, color: pal.ridges[2], par: 1.25, snow: 0.85 },
  ];
  for (const layer of layers) {
    const shift = (state.plane.heading - 42) * layer.par * 3.2 + state.pos.x * layer.par * 0.012;
    const pts = [];
    for (let sx = -w * 0.25; sx <= w * 1.25; sx += 14) {
      const t = (sx + shift) / (w * 0.55);
      const lift = Math.max(0, ridgeHeight(layer.seed, t) + 0.55);
      pts.push([sx, layer.base - lift * layer.amp, lift]);
    }
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(-w * 0.25, horizon + h * 0.16);
    for (const [sx, sy] of pts) ctx.lineTo(sx, sy);
    ctx.lineTo(w * 1.25, horizon + h * 0.16);
    ctx.closePath();
    ctx.fill();
    // Snow caps: short bright strokes along the highest crests.
    ctx.strokeStyle = pal.snow;
    ctx.lineCap = 'round';
    for (let i = 1; i < pts.length - 1; i++) {
      if (pts[i][2] > layer.snow && pts[i][2] >= pts[i - 1][2] && pts[i][2] >= pts[i + 1][2]) {
        ctx.lineWidth = 3 + (pts[i][2] - layer.snow) * 16;
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.moveTo(pts[i][0] - 16, pts[i][1] + 7);
        ctx.lineTo(pts[i][0], pts[i][1] + 1);
        ctx.lineTo(pts[i][0] + 16, pts[i][1] + 7);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    // Atmospheric haze veil over this layer.
    const hz = ctx.createLinearGradient(0, layer.base - layer.amp, 0, layer.base + h * 0.06);
    hz.addColorStop(0, pal.haze + '0)');
    hz.addColorStop(1, pal.haze + '0.20)');
    ctx.fillStyle = hz;
    ctx.fillRect(-w * 0.25, layer.base - layer.amp, w * 1.5, layer.amp + h * 0.08);
  }
}

// The ground: perspective bands of patchwork fields rushing under the wing,
// cut by the river (or the sea, on the coast) with sun glint on the water.
function drawGround(ctx, state, pal) {
  const { w, h } = state.view;
  const horizon = horizonY(state);
  const bottom = h * 1.22;
  const bands = 30;
  const cell = 430; // metres per field
  ctx.fillStyle = pal.fields[4];
  ctx.fillRect(-w * 0.3, horizon, w * 1.6, bottom - horizon);
  for (let i = bands - 1; i >= 0; i--) {
    const z0 = 260 * Math.pow(1.34, i * 0.92);       // near edge distance
    const z1 = 260 * Math.pow(1.34, (i + 1) * 0.92); // far edge distance
    // Screen rows: far bands hug the horizon, near bands stretch to the bottom.
    const rowY = (z) => horizon + (bottom - horizon) * Math.pow(260 / (z + 260), 0.85);
    const yFar = rowY(z1), yBot = i === 0 ? bottom : rowY(z0);
    const worldZ = state.pos.dist + (z0 + z1) / 2;
    const halfWidth = 2600 + z1 * 1.15; // metres visible across this band
    const cols = 34;
    for (let c = 0; c < cols; c++) {
      const fx0 = c / cols, fx1 = (c + 1) / cols;
      const wx = state.pos.x + (fx0 + fx1 - 1) * halfWidth;
      const spread = (fx, y) => {
        const depth = (y - horizon) / (bottom - horizon);
        return w / 2 + (fx - 0.5) * w * (1.25 + depth * 1.5);
      };
      let color;
      const river = Math.abs(wx - riverCenterX(worldZ)) < 300 || (lakeAt(worldZ) && Math.abs(wx - riverCenterX(worldZ)) < 820);
      const sea = state.terrain === 'coast' && wx > coastLineX(worldZ);
      const beach = state.terrain === 'coast' && !sea && wx > coastLineX(worldZ) - 260;
      let glint = false;
      if (river || sea) {
        glint = hash2(Math.floor(worldZ / 90), c * 3 + i) > 0.86;
        color = pal.water;
      } else if (beach) {
        color = pal.shore;
      } else {
        const cx = Math.floor(wx / cell), cz = Math.floor(worldZ / cell);
        color = pal.fields[Math.floor(hash2(cx, cz) * pal.fields.length) % pal.fields.length];
        if (hash2(cx * 3, cz * 7) > 0.93) color = pal.shore; // a farm track / pale field
      }
      // Distance haze: far fields melt into the horizon light.
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(spread(fx0, yFar), yFar);
      ctx.lineTo(spread(fx1, yFar), yFar);
      ctx.lineTo(spread(fx1, yBot), yBot + 1);
      ctx.lineTo(spread(fx0, yBot), yBot + 1);
      ctx.closePath();
      ctx.fill();
      if ((river || sea) && hash2(c * 5, Math.floor(worldZ / 430)) > 0.55) {
        ctx.globalAlpha = 0.15;
        ctx.fillStyle = pal.waterGlint;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (glint) {
        ctx.globalAlpha = 0.38;
        ctx.fillStyle = pal.waterGlint;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (i > bands - 9) {
        ctx.fillStyle = pal.haze + `${(0.5 * (i - (bands - 9)) / 9).toFixed(3)})`;
        ctx.fill();
      }
      // Night village: warm windows sprinkled on the near fields.
      if (state.terrain === 'night' && i < 16 && hash2(c * 11, Math.floor(worldZ / 300)) > 0.86) {
        ctx.fillStyle = 'rgba(255,196,110,0.95)';
        const lx = spread((fx0 + fx1) / 2, yBot), ly = (yFar + yBot) / 2;
        ctx.beginPath(); ctx.arc(lx, ly, 2.2, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,180,90,0.25)';
        ctx.beginPath(); ctx.arc(lx, ly, 6, 0, 7); ctx.fill();
      }
    }
  }
  // Hedgerow shadows and a road ribbon for scale near the bottom.
  ctx.strokeStyle = 'rgba(20,40,25,0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const y = horizon + (bottom - horizon) * (0.25 + i * 0.12);
    ctx.beginPath(); ctx.moveTo(-w * 0.2, y); ctx.lineTo(w * 1.2, y + h * 0.01); ctx.stroke();
  }
}

// Vale Field: a lit strip growing ahead on final, threshold bars, edge lights,
// PAPI boxes and a windsock. Alignment is readable at a glance.
function drawRunway(ctx, state, pal) {
  const { h } = state.view;
  const d = Math.max(120, state.runwayDist);
  const altM = state.plane.alt * 0.3048;
  const near = project(state, d, -state.pos.x, -altM);
  const far = project(state, d + 2400, -state.pos.x, -altM);
  const halfNear = 46 * near.s * 1.9, halfFar = 46 * far.s * 1.9;
  ctx.fillStyle = '#2c2f38';
  ctx.beginPath();
  ctx.moveTo(near.x - halfNear, near.y);
  ctx.lineTo(near.x + halfNear, near.y);
  ctx.lineTo(far.x + halfFar, far.y);
  ctx.lineTo(far.x - halfFar, far.y);
  ctx.closePath();
  ctx.fill();
  // Centreline dashes converging to the far end.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 9; i++) {
    const t = i / 9, t2 = t + 0.045;
    const y1 = lerp(near.y, far.y, t), y2 = lerp(near.y, far.y, t2);
    const x1 = lerp(near.x, far.x, t), x2 = lerp(near.x, far.x, t2);
    const ww = lerp(halfNear, halfFar, t) * 0.07;
    ctx.beginPath();
    ctx.moveTo(x1 - ww, y1); ctx.lineTo(x1 + ww, y1);
    ctx.lineTo(x2 + ww * 0.8, y2); ctx.lineTo(x2 - ww * 0.8, y2);
    ctx.closePath(); ctx.fill();
  }
  // Threshold piano keys.
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const bx = near.x + i * halfNear * 0.24;
    ctx.fillRect(bx - halfNear * 0.055, near.y - h * 0.012, halfNear * 0.11, h * 0.012);
  }
  // Edge lights and approach strobes, lit like a necklace.
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const y = lerp(near.y, far.y, t), x = lerp(near.x, far.x, t);
    const hw = lerp(halfNear, halfFar, t);
    for (const side of [-1, 1]) {
      ctx.fillStyle = 'rgba(255,220,150,0.35)';
      ctx.beginPath(); ctx.arc(x + side * hw, y, 7 - t * 4, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath(); ctx.arc(x + side * hw, y, 2.6 - t * 1.2, 0, 7); ctx.fill();
    }
  }
  const strobe = (Math.floor(state.time * 2.4) % 5) / 5;
  const sy = lerp(near.y + h * 0.10, near.y, strobe);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.arc(near.x, sy, 4, 0, 7); ctx.fill();
  // PAPI: two white, two red when on the glidepath.
  const glide = state.plane.alt - state.runwayDist * 0.172;
  for (let i = 0; i < 4; i++) {
    const white = glide > (i - 1.5) * 90;
    ctx.fillStyle = white ? '#ffffff' : '#ff4b4b';
    ctx.beginPath();
    ctx.arc(near.x - halfNear - 16 - i * 13, near.y - 4, 4.5, 0, 7);
    ctx.fill();
  }
  void pal;
}

// Target rings: glowing torus with a pulsing halo, chevrons pointing through,
// the next ring bright, the ones behind it dimmer promises.
function drawRings(ctx, state, pal) {
  const altM = state.plane.alt * 0.3048;
  const upcoming = state.rings.slice(state.ringIndex, state.ringIndex + 4).reverse();
  for (const ring of upcoming) {
    if (ring.d < 60) continue;
    const isNext = ring === state.rings[state.ringIndex];
    const c = project(state, ring.d, ring.x - state.pos.x, ring.alt * 0.3048 - altM);
    const r = Math.max(6, ring.r * c.s * 1.9);
    const pulse = 1 + Math.sin(state.time * 3.2) * 0.03;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(pulse, pulse);
    const halo = ctx.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.45);
    halo.addColorStop(0, 'rgba(255,190,90,0)');
    halo.addColorStop(0.75, isNext ? 'rgba(255,190,90,0.35)' : 'rgba(120,230,220,0.16)');
    halo.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.45, 0, 7); ctx.fill();
    ctx.lineWidth = Math.max(3, r * 0.11);
    ctx.strokeStyle = isNext ? '#ffb84d' : 'rgba(110,235,225,0.55)';
    ctx.shadowColor = isNext ? '#ff9a3d' : '#57e6d9';
    ctx.shadowBlur = isNext ? 26 : 12;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(1.5, r * 0.035);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.93, 0, 7); ctx.stroke();
    // Orbiting chevrons show the way through.
    ctx.fillStyle = isNext ? '#ffe2ae' : 'rgba(190,255,250,0.8)';
    for (let i = 0; i < 4; i++) {
      const a = state.time * 0.9 + (i * Math.PI) / 2;
      const cx = Math.cos(a) * r, cy = Math.sin(a) * r;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a + Math.PI / 2);
      const s = Math.max(4, r * 0.09);
      ctx.beginPath();
      ctx.moveTo(0, -s); ctx.lineTo(s * 0.8, s * 0.7); ctx.lineTo(-s * 0.8, s * 0.7);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    if (isNext && r > 26) {
      ctx.fillStyle = 'rgba(255,240,214,0.95)';
      ctx.font = `700 ${Math.max(12, r * 0.22)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(ring.d)} m`, 0, r * 0.82);
    }
    ctx.restore();
  }
  void pal;
}

// Puffball clouds with lit tops and shaded bellies; a few drift past the wing.
function drawClouds(ctx, state, pal) {
  const { w, h } = state.view;
  for (let i = 0; i < 11; i++) {
    const seed = i * 17.3;
    const drift = (state.pos.dist * 0.004 + state.time * 6) * (0.4 + hash2(i, 1));
    const cx = ((hash2(i, 2) * w * 1.5 - drift + state.pos.x * 0.05) % (w * 1.5) + w * 1.5) % (w * 1.5) - w * 0.25;
    const cy = h * (0.05 + hash2(i, 4) * 0.26) + state.plane.pitch * h * 0.3;
    const s = h * (0.028 + hash2(i, 6) * 0.052);
    drawCloud(ctx, cx, cy, s, pal, 0.34 + hash2(i, 8) * 0.3);
  }
  // Foreground wisps streaking past sell the speed.
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 10; i++) {
    const speed = state.plane.speed / 240;
    const t = (hash2(i, 21) + state.time * 0.35 * speed) % 1;
    const side = i % 2 ? 1 : -1;
    const x = w / 2 + side * (w * 0.18 + t * w * 0.42);
    const y = h * (0.25 + hash2(i, 22) * 0.55);
    ctx.lineWidth = 2 + t * 5;
    ctx.globalAlpha = (1 - t) * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + side * (30 + t * 130) * speed, y + 6);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function drawCloud(ctx, cx, cy, s, pal, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const puffs = [[0, 0, 1], [-0.9, 0.18, 0.72], [0.95, 0.15, 0.78], [-0.4, -0.32, 0.66], [0.45, -0.36, 0.7], [0, 0.28, 0.85]];
  for (const [dx, dy, r] of puffs) {
    const g = ctx.createRadialGradient(cx + dx * s, cy + dy * s - r * s * 0.4, r * s * 0.1, cx + dx * s, cy + dy * s, r * s);
    g.addColorStop(0, pal.cloudLit);
    g.addColorStop(1, pal.cloudShade);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.35, r * s * 0.62, 0, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

function drawBirds(ctx, state, pal) {
  if (state.palette === 'night') return;
  const { w, h } = state.view;
  ctx.strokeStyle = 'rgba(30,30,60,0.65)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = ((hash2(i, 31) * w + state.time * (14 + i * 2)) % (w * 1.2)) - w * 0.1;
    const by = h * (0.16 + hash2(i, 32) * 0.16) + Math.sin(state.time * 2 + i) * 4;
    const flap = Math.sin(state.time * 7 + i * 1.7) * 5;
    const s = 7 + hash2(i, 33) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - s, by + flap);
    ctx.quadraticCurveTo(bx - s * 0.4, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + s * 0.4, by - 3, bx + s, by + flap);
    ctx.stroke();
  }
  void pal;
  void clamp;
}
