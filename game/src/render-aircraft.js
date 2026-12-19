// render-aircraft.js — the aircraft herself: a built-looking twin-tail sport
// plane in chase view (swept wings, glossy canopy, lit wingtips, vapor trails,
// engine glow, landing gear) and her cockpit for final approach (glareshield,
// six lit gauges, yoke, nose over the runway). Drawn, but flown-in: panel
// lines, rivets, livery stripe and registration AV-07.

import { PALETTES, clamp } from './world.js';
import { drawGauge } from './render-hud.js';

export function drawChaseAircraft(ctx, state) {
  const { w, h } = state.view;
  const p = state.plane;
  const u = h / 720;
  const cx = w / 2 + Math.sin(p.roll) * w * 0.035;
  const cy = h * 0.665 - p.pitch * h * 0.16 + Math.sin(state.time * 2.1) * 2.2 * u;
  const s = u * (state.camera === 'chase' ? 1 : 1);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(p.roll * 0.88);
  ctx.scale(s, s * (1 - Math.abs(p.pitch) * 0.25));

  drawVaporTrails(ctx, state);
  drawWing(ctx, -1, state);
  drawWing(ctx, 1, state);
  drawTail(ctx, state);
  drawFuselage(ctx, state);
  drawCanopy(ctx, state);
  if (p.gear) drawGear(ctx, state);
  drawNavLights(ctx, state);
  ctx.restore();
  void PALETTES;
}

function hullGradient(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#f4f7fb');
  g.addColorStop(0.45, '#c9d6e6');
  g.addColorStop(0.8, '#7e93ad');
  g.addColorStop(1, '#54687f');
  return g;
}

function drawWing(ctx, side, state) {
  ctx.save();
  ctx.scale(side, 1);
  // Swept main wing with a tapered tip and orange leading-edge accent.
  const wing = ctx.createLinearGradient(0, -10, 330, 60);
  wing.addColorStop(0, '#e8eef6');
  wing.addColorStop(0.55, '#aebfd4');
  wing.addColorStop(1, '#6d829c');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(28, -6);
  ctx.quadraticCurveTo(180, -34, 322, -52);   // leading edge to the tip
  ctx.quadraticCurveTo(338, -50, 334, -34);   // rounded tip
  ctx.quadraticCurveTo(220, 26, 96, 44);      // trailing edge home
  ctx.quadraticCurveTo(40, 40, 28, 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,55,80,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Livery swoosh along the wing.
  ctx.fillStyle = '#ff7a3d';
  ctx.beginPath();
  ctx.moveTo(60, 6);
  ctx.quadraticCurveTo(190, -26, 318, -46);
  ctx.quadraticCurveTo(200, -6, 84, 24);
  ctx.closePath();
  ctx.globalAlpha = 0.92;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#0e7c86';
  ctx.beginPath();
  ctx.moveTo(84, 24);
  ctx.quadraticCurveTo(200, -6, 318, -46);
  ctx.quadraticCurveTo(210, 8, 110, 34);
  ctx.closePath();
  ctx.fill();
  // Aileron hinge line and panel seams.
  ctx.strokeStyle = 'rgba(40,55,80,0.35)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(150, -12); ctx.quadraticCurveTo(240, 8, 322, -30);
  ctx.moveTo(120, -16); ctx.lineTo(128, 34);
  ctx.moveTo(215, -30); ctx.lineTo(222, 16);
  ctx.stroke();
  // Winglet, upturned and striped.
  ctx.fillStyle = '#ff7a3d';
  ctx.beginPath();
  ctx.moveTo(318, -50);
  ctx.quadraticCurveTo(344, -88, 352, -92);
  ctx.quadraticCurveTo(346, -58, 334, -34);
  ctx.closePath();
  ctx.fill();
  // Fuel cap + rivet row for the close look.
  ctx.fillStyle = 'rgba(60,80,110,0.7)';
  ctx.beginPath(); ctx.arc(180, -2, 5, 0, 7); ctx.fill();
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(70 + i * 28, 30 - i * 6.4, 1.4, 0, 7);
    ctx.fill();
  }
  void state;
  ctx.restore();
}

function drawTail(ctx, state) {
  // Twin fins and a tailplane, seen from behind-above.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    const fin = ctx.createLinearGradient(0, 0, 90, -70);
    fin.addColorStop(0, '#dfe8f2');
    fin.addColorStop(1, '#7e93ad');
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(16, 66);
    ctx.quadraticCurveTo(52, 6, 66, -34);
    ctx.quadraticCurveTo(70, -44, 80, -40);
    ctx.quadraticCurveTo(88, 8, 78, 58);
    ctx.quadraticCurveTo(46, 74, 16, 66);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,55,80,0.4)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ff7a3d';
    ctx.beginPath();
    ctx.moveTo(60, -30);
    ctx.quadraticCurveTo(70, -42, 80, -38);
    ctx.quadraticCurveTo(84, -8, 82, 16);
    ctx.quadraticCurveTo(70, -6, 60, -30);
    ctx.fill();
    // Tailplane.
    ctx.fillStyle = '#aebfd4';
    ctx.beginPath();
    ctx.moveTo(10, 74);
    ctx.quadraticCurveTo(90, 58, 138, 50);
    ctx.quadraticCurveTo(146, 58, 132, 68);
    ctx.quadraticCurveTo(70, 88, 14, 88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  void state;
}

function drawFuselage(ctx, state) {
  const p = state.plane;
  // Tapered body from spinner to tail cone.
  ctx.fillStyle = hullGradient(ctx, -46, 0, 46, 0);
  ctx.beginPath();
  ctx.moveTo(0, -118);                       // nose
  ctx.quadraticCurveTo(30, -96, 38, -48);
  ctx.quadraticCurveTo(44, 6, 34, 58);
  ctx.quadraticCurveTo(24, 96, 0, 104);      // tail cone
  ctx.quadraticCurveTo(-24, 96, -34, 58);
  ctx.quadraticCurveTo(-44, 6, -38, -48);
  ctx.quadraticCurveTo(-30, -96, 0, -118);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,55,80,0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Spine highlight and belly shade.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-9, -30, 9, 66, 0.06, 0, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(50,70,100,0.28)';
  ctx.beginPath();
  ctx.ellipse(14, 30, 12, 58, -0.05, 0, 7);
  ctx.fill();
  // Livery stripes sweeping into the tail.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#ff7a3d';
    ctx.beginPath();
    ctx.moveTo(side * 36, -34);
    ctx.quadraticCurveTo(side * 40, 26, side * 20, 84);
    ctx.quadraticCurveTo(side * 30, 30, side * 27, -30);
    ctx.closePath();
    ctx.fill();
  }
  // Registration on the rear fuselage.
  ctx.fillStyle = '#27436e';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AV-07', 0, 78);
  // Exhausts with throttle glow.
  for (const side of [-1, 1]) {
    const glow = ctx.createRadialGradient(side * 30, 92, 0, side * 30, 92, 26 + p.throttle * 30);
    glow.addColorStop(0, `rgba(255,190,110,${0.35 + p.throttle * 0.5})`);
    glow.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(side * 30, 92, 26 + p.throttle * 30, 0, 7); ctx.fill();
    ctx.fillStyle = '#2c3442';
    ctx.beginPath(); ctx.ellipse(side * 30, 90, 6, 8.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = p.throttle > 0.15 ? '#ffb36b' : '#59687c';
    ctx.beginPath(); ctx.ellipse(side * 30, 90, 4.5, 6.5, 0, 0, 7); ctx.fill();
  }
  // Prop arc shimmer at the nose.
  ctx.strokeStyle = `rgba(255,255,255,${0.10 + p.throttle * 0.16})`;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(0, -116, 64, 13, 0, 0, 7);
  ctx.stroke();
}

function drawCanopy(ctx, state) {
  // Glossy bubble canopy with a sunset reflection and a pilot silhouette.
  const g = ctx.createLinearGradient(-24, -92, 24, -20);
  g.addColorStop(0, '#bfe9ff');
  g.addColorStop(0.4, '#3d7ea6');
  g.addColorStop(0.75, '#173a5e');
  g.addColorStop(1, '#0d2440');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.quadraticCurveTo(25, -84, 26, -52);
  ctx.quadraticCurveTo(25, -24, 0, -16);
  ctx.quadraticCurveTo(-25, -24, -26, -52);
  ctx.quadraticCurveTo(-25, -84, 0, -96);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,240,255,0.8)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Pilot: helmet and shoulders under the glass.
  ctx.fillStyle = 'rgba(12,20,38,0.85)';
  ctx.beginPath(); ctx.arc(0, -58, 10.5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -36, 15, 10, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff7a3d';
  ctx.beginPath(); ctx.arc(0, -61, 10.5, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  // Glass streak.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(-11, -68, 4.5, 20, 0.35, 0, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,190,120,0.35)';
  ctx.beginPath();
  ctx.ellipse(13, -46, 3.5, 13, -0.3, 0, 7);
  ctx.fill();
  void state;
}

function drawGear(ctx, state) {
  ctx.strokeStyle = '#39465c';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 96, 34);
    ctx.lineTo(side * 104, 78);
    ctx.stroke();
    ctx.fillStyle = '#141a26';
    ctx.beginPath(); ctx.ellipse(side * 104, 88, 13, 17, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#c9d6e6';
    ctx.beginPath(); ctx.arc(side * 104, 88, 5.5, 0, 7); ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(0, -70); ctx.lineTo(0, -34);
  ctx.stroke();
  void state;
}

function drawNavLights(ctx, state) {
  const blink = Math.sin(state.time * 4.4) > 0.55;
  const lights = [
    [-336, -44, '#ff4b4b'], [336, -44, '#39ff88'], [0, 102, '#ffffff'],
  ];
  for (const [x, y, color] of lights) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, 22);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = blink ? 0.95 : 0.45;
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill();
  }
  // Landing light beam on final or at night.
  if (state.phase === 'final' || state.palette === 'night') {
    const beam = ctx.createLinearGradient(0, -110, 0, -330);
    beam.addColorStop(0, 'rgba(255,244,200,0.34)');
    beam.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-16, -108);
    ctx.lineTo(-120, -340);
    ctx.lineTo(120, -340);
    ctx.lineTo(16, -108);
    ctx.closePath();
    ctx.fill();
  }
}

function drawVaporTrails(ctx, state) {
  const strength = clamp((state.plane.speed - 150) / 220, 0, 1) * (0.35 + Math.abs(state.plane.roll));
  if (strength <= 0.03) return;
  for (const side of [-1, 1]) {
    const g = ctx.createLinearGradient(side * 330, -44, side * 390, 260);
    g.addColorStop(0, `rgba(255,255,255,${0.5 * strength})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(side * 330, -46);
    ctx.quadraticCurveTo(side * 368, 90, side * 398, 268);
    ctx.quadraticCurveTo(side * 356, 96, side * 322, -36);
    ctx.closePath();
    ctx.fill();
  }
}

// Cockpit view: pillars, glareshield, six lit gauges, yoke and the nose.
// The runway stays framed above the panel on final approach.
export function drawCockpit(ctx, state) {
  const { w, h } = state.view;
  const p = state.plane;
  const u = h / 720;
  ctx.save();
  ctx.translate(w / 2, h * 0.55);
  ctx.rotate(-p.roll * 0.55);
  ctx.translate(-w / 2, -h * 0.55);

  // Nose and spinner low in the frame.
  const nose = ctx.createLinearGradient(0, h * 0.60, 0, h * 0.86);
  nose.addColorStop(0, '#dfe8f2');
  nose.addColorStop(1, '#7e93ad');
  ctx.fillStyle = nose;
  ctx.beginPath();
  ctx.moveTo(w * 0.435, h * 0.86);
  ctx.quadraticCurveTo(w * 0.478, h * 0.62, w * 0.5, h * 0.605);
  ctx.quadraticCurveTo(w * 0.522, h * 0.62, w * 0.565, h * 0.86);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff7a3d';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.63, 7 * u, 16 * u, 0, 0, 7);
  ctx.fill();
  ctx.strokeStyle = `rgba(255,255,255,${0.12 + p.throttle * 0.18})`;
  ctx.lineWidth = 9 * u;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.62, w * 0.052, h * 0.02, 0, 0, 7);
  ctx.stroke();

  // Windshield pillars and header.
  ctx.fillStyle = '#131a2a';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    const x0 = w / 2 + side * w * 0.30;
    ctx.moveTo(x0, -h * 0.05);
    ctx.lineTo(x0 + side * w * 0.10, -h * 0.05);
    ctx.lineTo(w / 2 + side * w * 0.52, h * 0.80);
    ctx.lineTo(w / 2 + side * w * 0.44, h * 0.80);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(-w * 0.1, -h * 0.06, w * 1.2, h * 0.075);

  // Instrument panel: dark leather, stitched edge, warm backlight.
  const panelY = h * 0.735;
  const panel = ctx.createLinearGradient(0, panelY, 0, h * 1.05);
  panel.addColorStop(0, '#232c42');
  panel.addColorStop(0.25, '#161e30');
  panel.addColorStop(1, '#0a0f1e');
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.moveTo(-w * 0.05, h * 1.05);
  ctx.lineTo(-w * 0.05, panelY + h * 0.05);
  ctx.quadraticCurveTo(w * 0.5, panelY - h * 0.055, w * 1.05, panelY + h * 0.05);
  ctx.lineTo(w * 1.05, h * 1.05);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,110,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-w * 0.05, panelY + h * 0.05);
  ctx.quadraticCurveTo(w * 0.5, panelY - h * 0.055, w * 1.05, panelY + h * 0.05);
  ctx.stroke();

  // Six-pack of lit gauges.
  const gy = h * 0.862, gr = h * 0.078;
  const gauges = [
    ['SPEED', 'kt', p.speed, 0, 320, '#57e6d9'],
    ['ATTITUDE', '', p.pitch * 57, -30, 30, '#ffb36b'],
    ['ALT', 'ft', p.alt, 0, 6000, '#57e6d9'],
    ['HEADING', '°', p.heading, 0, 360, '#ffd166'],
    ['FUEL', '%', p.fuel, 0, 100, p.fuel < 18 ? '#ff5b5b' : '#8dff9a'],
    ['THROTTLE', '%', p.throttle * 100, 0, 100, '#ffb36b'],
  ];
  gauges.forEach(([label, unit, value, lo, hi, color], i) => {
    const gx = w * (0.235 + i * 0.106);
    drawGauge(ctx, gx, gy, gr, label, unit, value, lo, hi, color, state);
  });

  // Annunciators: gear, flaps, stall.
  const lamps = [
    ['GEAR', p.gear, '#39ff88'], ['FLAPS', p.flaps, '#ffd166'], ['STALL', p.stalled, '#ff4b4b'],
  ];
  lamps.forEach(([label, on, color], i) => {
    const lx = w * 0.815 + i * w * 0.052, ly = h * 0.80;
    ctx.fillStyle = on ? color : 'rgba(255,255,255,0.12)';
    ctx.shadowColor = color;
    ctx.shadowBlur = on ? 14 : 0;
    ctx.beginPath();
    ctx.roundRect(lx - 24 * u, ly - 12 * u, 48 * u, 24 * u, 5 * u);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = on ? '#10182c' : 'rgba(255,255,255,0.45)';
    ctx.font = `800 ${11 * u}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(label, lx, ly + 4 * u);
  });

  ctx.restore();
}
