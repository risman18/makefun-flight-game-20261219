// world.js — Aurora Vale's places and palettes: three missions over one valley,
// a winding river, a coast, a night village, target rings and Vale Field runway.
// Everything here is data and pure helpers; flight-model.js moves the aircraft,
// the render modules paint what this file describes.

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;

// Deterministic hash so terrain, fields and village lights are stable frame to frame.
export function hash2(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// One palette per time of day. Sky, sun, ridges, fields and water share a family
// of colours so terrain and sky read as one painted place.
export const PALETTES = {
  sunset: {
    sky: ['#1d2a5e', '#4b3a7d', '#9c4a7c', '#e06a5a', '#ffb36b'],
    sun: '#fff3c4', sunGlow: 'rgba(255,166,88,', sunX: 0.36, sunY: 0.40,
    stars: 0.55, haze: 'rgba(255,170,110,',
    ridges: ['#6d5a9e', '#4c3f7d', '#332a5c'],
    snow: '#ffe9dd',
    fields: ['#4a7a52', '#648c50', '#8a9a4e', '#b39a55', '#3d6b54', '#77924c'],
    water: '#2e6f9e', waterGlint: '#ffd9a0', shore: '#e8c98f',
    cloudLit: '#ffe3d0', cloudShade: '#a888b8',
    accent: '#ffb36b', accent2: '#57e6d9',
  },
  morning: {
    sky: ['#2a6db0', '#4f9fd8', '#8fd0e8', '#cdeef2', '#fff3d6'],
    sun: '#fffbe8', sunGlow: 'rgba(255,240,190,', sunX: 0.78, sunY: 0.20,
    stars: 0, haze: 'rgba(210,240,250,',
    ridges: ['#7fa8c8', '#4f7fa8', '#33597e'],
    snow: '#ffffff',
    fields: ['#4c9a62', '#6cb264', '#93c06a', '#cdb968', '#3f8a6b', '#7fb45a'],
    water: '#1f8fb8', waterGlint: '#eafcff', shore: '#f2dfae',
    cloudLit: '#ffffff', cloudShade: '#b8d4e8',
    accent: '#ffd166', accent2: '#0e7c86',
  },
  golden: {
    sky: ['#27436e', '#5d5a94', '#b4658a', '#f08a5d', '#ffd08a'],
    sun: '#fff6d8', sunGlow: 'rgba(255,190,100,', sunX: 0.50, sunY: 0.43,
    stars: 0.25, haze: 'rgba(255,196,130,',
    ridges: ['#7a639e', '#54457f', '#3a3060'],
    snow: '#ffedd8',
    fields: ['#477a45', '#6a9a49', '#9ab04a', '#cfa855', '#386e50', '#86a244'],
    water: '#35779e', waterGlint: '#ffe2ae', shore: '#eed09a',
    cloudLit: '#ffe3c4', cloudShade: '#9678a8',
    accent: '#ffc46b', accent2: '#5ee8d9',
  },
  night: {
    sky: ['#05081f', '#0d1440', '#1d2a63', '#33448a', '#5a5f9e'],
    sun: '#f4f6ff', sunGlow: 'rgba(190,205,255,', sunX: 0.80, sunY: 0.16,
    stars: 1, haze: 'rgba(120,140,220,',
    ridges: ['#2c3568', '#1e2650', '#141b3c'],
    snow: '#cdd8ff',
    fields: ['#17351f', '#1d4226', '#26502c', '#3a5a2c', '#14301f', '#224a2a'],
    water: '#16365e', waterGlint: '#bcd2ff', shore: '#4a5878',
    cloudLit: '#8fa3d8', cloudShade: '#39477e',
    accent: '#ffd166', accent2: '#6ef2e2',
  },
};

// Three sorties, three decisions: thread the vale at sunset, slalom the coast
// in the morning, or carry the night mail home on a tight tank.
export const MISSIONS = [
  {
    id: 'vale', name: 'Ring Vale', palette: 'sunset', terrain: 'vale',
    brief: 'Thread 12 rings down the river valley, then land at Vale Field.',
    rings: 12, minutes: 4.5, fuel: 100, wind: 4, startAlt: 2600, startSpeed: 210,
  },
  {
    id: 'coast', name: 'Coastal Slalom', palette: 'morning', terrain: 'coast',
    brief: 'Slalom 14 rings where the fields meet the sea. Gusts off the water.',
    rings: 14, minutes: 4.5, fuel: 92, wind: 11, startAlt: 2200, startSpeed: 235,
  },
  {
    id: 'mail', name: 'Night Mail', palette: 'night', terrain: 'night',
    brief: 'Eight rings by moonlight on half a tank. Throttle discipline pays.',
    rings: 8, minutes: 3.5, fuel: 46, wind: 6, startAlt: 3000, startSpeed: 200,
  },
];

// The river bends through the vale; the coast curves the other way. Both are
// functions of distance flown so the ground can be painted strip by strip.
export const riverCenterX = (worldZ) => 850 * Math.sin(worldZ * 0.00032) + 380 * Math.sin(worldZ * 0.0011 + 1.7);
export const coastLineX = (worldZ) => 1500 + 700 * Math.sin(worldZ * 0.00021 + 0.6);
export const lakeAt = (worldZ) => Math.abs(((worldZ % 26000) + 26000) % 26000 - 13000) < 2600;

// A course of rings: each one offset from the last so the pilot must bank and
// climb, never just hold the stick still. Altitudes stay clear of the hills.
export function makeCourse(mission, seed = 7) {
  const rnd = seeded(seed * 7919 + mission.rings * 131);
  const rings = [];
  let x = 0, alt = mission.startAlt, d = 1900;
  for (let i = 0; i < mission.rings; i++) {
    x = clamp(x + (rnd() - 0.5) * 1500, -1250, 1250);
    alt = clamp(alt + (rnd() - 0.5) * 1500, 1100, 4300);
    rings.push({ d, x, alt, r: 150, state: 'open', perfect: false });
    d += 1250 + rnd() * 450;
  }
  return rings;
}

// Perspective: a point dAhead metres in front, dx metres right and dy metres
// above the aircraft, lands here on screen. One projector for rings, runway,
// village lights and birds keeps the whole scene in one space.
export function project(state, dAhead, dx, dy) {
  const { w, h } = state.view;
  const f = h * 1.15;
  const s = f / Math.max(60, dAhead + f * 0.35);
  return {
    x: w / 2 + dx * s * 1.9,
    y: horizonY(state) - dy * s * 1.9,
    s,
  };
}
export function horizonY(state) {
  const { h } = state.view;
  return h * 0.455 + state.plane.pitch * h * 0.55;
}
