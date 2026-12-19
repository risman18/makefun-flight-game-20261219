// shots.js — deterministic screenshot scenes (?shot=1..4). Each one poses the
// real game — same world, aircraft, HUD and physics state — at a moment worth
// showing: sunset chase, cockpit final, coastal slalom, and the menu at dusk.
// Nothing is composited; the browser renders the game's own code.

import { startMission, say, popup } from './flight-model.js';

export function applyShot(state, n) {
  state.shot = n;
  state.time = 12.4;
  if (n === 1) {
    // Cover: sunset chase, banked toward a glowing ring over the river.
    startMission(state, 0);
    pose(state, { alt: 2480, speed: 238, heading: 42, pitch: 0.05, roll: -0.30, throttle: 0.68, fuel: 81 });
    state.ringIndex = 3;
    state.ringsHit = 3;
    state.score = 1450;
    state.combo = 3;
    state.bestCombo = 3;
    state.timeLeft = 187;
    state.pos = { x: -140, dist: 10000 };
    state.gust = 5;
    placeRings(state, [[1400, -50, 2780], [3900, 420, 3100], [6400, -520, 2350], [9200, 180, 2900]]);
    markHit(state, 3);
    state.message = null;
    popup(state, '+500  PERFECT', true);
  } else if (n === 2) {
    // Cockpit final: runway ahead, gear down, PAPI lit, sun on the threshold.
    startMission(state, 0);
    state.palette = 'golden';
    state.camera = 'cockpit';
    pose(state, { alt: 350, speed: 128, heading: 42, pitch: -0.045, roll: 0.06, throttle: 0.34, fuel: 57, gear: true, flaps: true });
    state.phase = 'final';
    state.runwayDist = 1550;
    state.gust = 3;
    state.ringIndex = state.rings.length;
    state.ringsHit = 10;
    state.score = 4680;
    state.combo = 0;
    state.timeLeft = 74;
    state.pos = { x: 40, dist: 34000 };
    markHit(state, 10);
    say(state, 'VALE FIELD AHEAD', 'Gear down, flaps set — land slow and centred.', 99);
  } else if (n === 3) {
    // Coastal slalom: morning light, steep bank, sea on the right wing.
    startMission(state, 1);
    pose(state, { alt: 1960, speed: 264, heading: 118, pitch: 0.03, roll: 0.62, throttle: 0.78, fuel: 73 });
    state.ringIndex = 5;
    state.ringsHit = 5;
    state.score = 2310;
    state.combo = 4;
    state.bestCombo = 4;
    state.timeLeft = 163;
    state.pos = { x: 420, dist: 26000 };
    state.gust = 12;
    placeRings(state, [[1300, 580, 2200], [3600, 60, 1680], [6100, 760, 2400], [8900, -120, 1900]]);
    markHit(state, 5);
    say(state, 'GUSTS OFF THE WATER', 'Keep the bank honest — the sea is not a runway.', 99);
    popup(state, '+400', true);
  } else if (n === 4) {
    // Menu at dusk: title and three sorties over the night valley.
    startMission(state, 2);
    state.mode = 'menu';
    state.missionIndex = 0;
    state.palette = 'night';
    state.terrain = 'night';
    pose(state, { alt: 2900, speed: 205, heading: 42, pitch: 0.04, roll: -0.22, throttle: 0.6, fuel: 46 });
    state.pos = { x: -80, dist: 48000 };
    placeRings(state, [[2100, 520, 3450], [4600, -820, 2750], [7400, 420, 3400]]);
    state.message = null;
    state.popups = [];
  }
  state.events = [];
}

function pose(state, p) {
  Object.assign(state.plane, p);
  state.plane.damage = p.damage ?? 0;
  state.plane.sink = p.sink ?? -120;
  state.plane.stalled = false;
}
function placeRings(state, spots) {
  spots.forEach(([d, x, alt], i) => {
    const ring = state.rings[state.ringIndex + i];
    if (ring) Object.assign(ring, { d, x, alt, state: 'open' });
  });
}
function markHit(state, count) {
  state.rings.forEach((ring, i) => { if (i < count) ring.state = 'hit'; });
}
