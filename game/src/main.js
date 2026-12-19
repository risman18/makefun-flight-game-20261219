// main.js — Aurora Vale boots here: canvas sizing, the frame loop, screen
// flow (menu → sortie → debrief), system keys, and handing simulation events
// to the sound module. The world, flight model and painters do the rest.

import { createState, startMission, stepFlight } from './flight-model.js';
import { drawWorld } from './render-sky-terrain.js';
import { drawChaseAircraft, drawCockpit } from './render-aircraft.js';
import { drawDebrief, drawHud, drawMenu, drawPause, menuCardRects } from './render-hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
document.getElementById('fallback').remove();

const state = createState();
const audio = createAudio();
const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 4) applyShot(state, shot);

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  state.view = { w: canvas.width, h: canvas.height };
}
window.addEventListener('resize', resize);
resize();

const input = createInput(canvas, onAction);

function onAction(key, at) {
  audio.unlock();
  if (state.shot) return;
  if (key === 'click' && state.mode === 'menu') {
    const px = at.x * state.view.w, py = at.y * state.view.h;
    const rects = menuCardRects(state.view);
    const picked = rects.findIndex((r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
    if (picked >= 0) {
      if (picked === state.missionIndex) startMission(state, picked);
      else state.missionIndex = picked;
    }
    return;
  }
  if (key === 'm') { audio.toggleMute(); return; }
  if (state.mode === 'menu') {
    if (key === '1' || key === '2' || key === '3') state.missionIndex = Number(key) - 1;
    if (key === 'enter' || key === ' ') startMission(state, state.missionIndex);
    return;
  }
  if (state.mode === 'done') {
    if (key === 'enter' || key === 'r') startMission(state, state.missionIndex);
    if (key === 'escape') toMenu();
    return;
  }
  if (key === 'p' || key === 'escape') {
    if (key === 'escape' && state.mode === 'paused') toMenu();
    else state.mode = state.mode === 'paused' ? 'fly' : 'paused';
    return;
  }
  if (state.mode !== 'fly') return;
  if (key === 'g') state.plane.gear = !state.plane.gear;
  if (key === 'f') state.plane.flaps = !state.plane.flaps;
  if (key === 'c') state.camera = state.camera === 'chase' ? 'cockpit' : 'chase';
  if (key === 'r') startMission(state, state.missionIndex);
}

function toMenu() {
  const keep = state.missionIndex;
  Object.assign(state, createState());
  state.missionIndex = keep;
  state.view = { w: canvas.width, h: canvas.height };
}

// Menu attract mode: the valley drifts by under a gently banking aircraft.
function stepMenu(dt) {
  state.time += dt;
  state.plane.roll = Math.sin(state.time * 0.35) * 0.34;
  state.plane.pitch = 0.03 + Math.sin(state.time * 0.5) * 0.02;
  state.pos.dist += 95 * dt;
  state.pos.x = Math.sin(state.time * 0.22) * 260;
  if (state.rings.length === 0) {
    state.rings = [
      { d: 1700, x: 120, alt: 2750, r: 150, state: 'open' },
      { d: 4300, x: -520, alt: 2300, r: 150, state: 'open' },
    ];
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.shot) {
    if (state.mode === 'menu') stepMenu(dt);
    else if (state.mode === 'fly') {
      state.time += dt;
      stepFlight(state, input.read(), dt);
    } else if (state.mode === 'done') {
      state.time += dt;
      state.shake = Math.max(0, state.shake - dt * 1.4);
    }
  }
  for (const event of state.events.splice(0)) audio.event(event);
  audio.update(state);
  render();
  requestAnimationFrame(frame);
}

function render() {
  const { w, h } = state.view;
  ctx.save();
  if (state.shake > 0) {
    const s = state.shake * 9;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawWorld(ctx, state);
  if (state.camera === 'cockpit' && state.mode !== 'menu') drawCockpit(ctx, state);
  else if (state.mode === 'menu') {
    ctx.save();
    ctx.translate(0, -h * 0.185);
    drawChaseAircraft(ctx, state);
    ctx.restore();
  } else drawChaseAircraft(ctx, state);
  ctx.restore();

  // Vignette to seat the scene.
  const v = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(4,6,18,0.34)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);

  if (state.mode === 'menu') drawMenu(ctx, state);
  else {
    drawHud(ctx, state);
    if (state.mode === 'paused') drawPause(ctx, state);
    if (state.mode === 'done') drawDebrief(ctx, state);
  }
}

render();
requestAnimationFrame(frame);
