// flight-model.js — how the aircraft flies: throttle, lift, stall, fuel,
// damage, rings, the final approach and the landing grade. Pure simulation
// over the state object; rendering and sound only read what happens here.

import { MISSIONS, clamp, makeCourse } from './world.js';

export function createState() {
  return {
    mode: 'menu', // menu | fly | paused | done
    missionIndex: 0,
    palette: 'sunset',
    terrain: 'vale',
    camera: 'chase', // chase | cockpit
    view: { w: 1280, h: 720 },
    time: 0,
    plane: {
      alt: 2600, speed: 210, heading: 42, pitch: 0.02, roll: -0.18,
      throttle: 0.62, fuel: 100, damage: 0, gear: false, flaps: false,
      sink: 0, stalled: false,
    },
    pos: { x: 0, dist: 0 },
    rings: [], ringIndex: 0, ringsHit: 0,
    phase: 'rings', // rings | final | landed
    runwayDist: 5200,
    score: 0, combo: 0, bestCombo: 0,
    timeLeft: 240, elapsed: 0,
    wind: 4, gust: 0,
    message: null, popups: [], events: [],
    result: null, shake: 0, shot: 0,
  };
}

export function startMission(state, index) {
  const m = MISSIONS[index];
  state.missionIndex = index;
  state.palette = m.palette;
  state.terrain = m.terrain;
  state.mode = 'fly';
  state.camera = 'chase';
  state.plane = {
    alt: m.startAlt, speed: m.startSpeed, heading: 42, pitch: 0.02, roll: 0,
    throttle: 0.62, fuel: m.fuel, damage: 0, gear: false, flaps: false,
    sink: 0, stalled: false,
  };
  state.pos = { x: 0, dist: 0 };
  state.rings = makeCourse(m);
  state.ringIndex = 0;
  state.ringsHit = 0;
  state.phase = 'rings';
  state.runwayDist = 5200;
  state.score = 0;
  state.combo = 0;
  state.bestCombo = 0;
  state.timeLeft = m.minutes * 60;
  state.elapsed = 0;
  state.wind = m.wind;
  state.popups = [];
  state.result = null;
  say(state, m.name.toUpperCase(), m.brief, 4.5);
  state.events.push('start');
}

export function say(state, text, sub, seconds = 3) {
  state.message = { text, sub, until: state.time + seconds };
}
export function popup(state, text, good = true) {
  state.popups.push({ text, good, born: state.time });
  if (state.popups.length > 3) state.popups.shift();
}

// One simulation step. input: {pitch, roll, throttleDelta, boost} in -1..1.
export function stepFlight(state, input, dt) {
  const p = state.plane;
  state.elapsed += dt;
  state.timeLeft -= dt;

  // Controls answer at every speed, but a slow wing answers softly.
  const authority = clamp(p.speed / 200, 0.35, 1.25);
  p.roll += ((input.roll * 0.95) - p.roll) * Math.min(1, dt * 3.2 * authority);
  p.pitch += ((input.pitch * 0.34) - p.pitch) * Math.min(1, dt * 2.6 * authority);
  p.throttle = clamp(p.throttle + input.throttleDelta * dt * 0.55, 0, 1);

  // Engine, drag, gravity along the flight path, gear and flap drag.
  const thrust = p.fuel > 0 ? p.throttle * 46 : 0;
  const drag = 0.00062 * p.speed * p.speed + (p.gear ? 7 : 0) + (p.flaps ? 5 : 0);
  const gravity = -Math.sin(p.pitch) * 58;
  p.speed = clamp(p.speed + (thrust - drag + gravity) * dt * 1.9, 40, 470);

  // Lift and the stall: slow and nose-high, the wing lets go.
  const liftSpeed = p.flaps ? 88 : 104;
  p.stalled = p.speed < liftSpeed && p.pitch > -0.05;
  const climbFpm = Math.sin(p.pitch) * p.speed * 101;
  const sinkFpm = p.stalled ? 2600 : Math.max(0, (liftSpeed - p.speed)) * 14;
  p.sink = sinkFpm - climbFpm;
  p.alt += ((climbFpm - sinkFpm) / 60) * dt;
  if (p.stalled && Math.random() < dt * 2) state.events.push('stall');

  // Turning: banked lift swings the nose and slides the aircraft sideways.
  const turn = Math.sin(p.roll) * clamp(p.speed / 190, 0.4, 1.4);
  p.heading = (p.heading + turn * dt * 16 + 360) % 360;
  state.gust = Math.sin(state.time * 0.7) * state.wind + Math.sin(state.time * 2.3) * state.wind * 0.35;
  state.pos.x += (Math.sin(p.roll) * p.speed * 0.42 + state.gust * 0.55) * dt * 2.1;
  state.pos.x = clamp(state.pos.x, -3400, 3400);
  const metresPerSecond = p.speed * 0.514;
  state.pos.dist += metresPerSecond * dt;

  // Fuel burns with the square of throttle: cruising is cheap, firewalling is not.
  if (p.fuel > 0) p.fuel = Math.max(0, p.fuel - (0.05 + p.throttle * p.throttle * 0.30) * dt);
  if (p.fuel <= 0 && !state.warnedFuel) {
    state.warnedFuel = true;
    say(state, 'TANK DRY', 'Glide her home — trade altitude for speed.', 4);
    state.events.push('warn');
  }
  // Overspeed flutter and ring clips cost hull.
  if (p.speed > 425) p.damage = clamp(p.damage + dt * 2.2, 0, 100);

  if (state.phase === 'rings') stepRings(state, metresPerSecond * dt);
  else if (state.phase === 'final') stepFinal(state, metresPerSecond * dt);

  if (p.alt <= 0 && state.phase !== 'landed') groundContact(state);
  if (state.timeLeft <= 0 && state.mode === 'fly') finish(state, false, 'Out of time — the vale keeps its rings tonight.');
  if (p.damage >= 100 && state.mode === 'fly') finish(state, false, 'The airframe gave up. She deserved gentler hands.');
}

function stepRings(state, travelled) {
  const p = state.plane;
  for (const ring of state.rings) ring.d -= travelled;
  const ring = state.rings[state.ringIndex];
  if (!ring) return;
  if (ring.d <= 0) {
    const dx = Math.abs(state.pos.x - ring.x);
    const dy = Math.abs(p.alt - ring.alt);
    const off = Math.hypot(dx, dy * 0.55);
    if (off < ring.r) {
      ring.state = 'hit';
      ring.perfect = off < ring.r * 0.38;
      state.ringsHit++;
      state.combo++;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      const points = (ring.perfect ? 500 : 300) + (state.combo - 1) * 50;
      state.score += points;
      popup(state, `+${points}${ring.perfect ? '  PERFECT' : ''}`, true);
      state.events.push(ring.perfect ? 'perfect' : 'ring');
    } else {
      ring.state = 'missed';
      if (off < ring.r * 1.35) {
        p.damage = clamp(p.damage + 6, 0, 100);
        state.shake = 0.5;
        popup(state, 'CLIPPED THE RING  −6 HULL', false);
        state.events.push('clip');
      } else {
        popup(state, 'RING MISSED', false);
        state.events.push('miss');
      }
      state.combo = 0;
    }
    state.ringIndex++;
    if (state.ringIndex >= state.rings.length) {
      state.phase = 'final';
      state.runwayDist = 5200;
      state.pos.x *= 0.35;
      say(state, 'VALE FIELD AHEAD', 'Gear down (G), flaps (F), land slow and centred.', 5);
      state.events.push('final');
    }
  }
}

function stepFinal(state, travelled) {
  state.runwayDist -= travelled;
  if (state.runwayDist < -1400 && state.mode === 'fly') {
    // Overshot the field: one go-around, at a price.
    state.runwayDist = 5200;
    state.score = Math.max(0, state.score - 250);
    say(state, 'GO AROUND', 'You floated past Vale Field. −250, once more with feeling.', 4);
    state.events.push('warn');
  }
}

function groundContact(state) {
  const p = state.plane;
  p.alt = 0;
  if (state.phase === 'final' && state.runwayDist < 900 && state.runwayDist > -900) {
    const centred = Math.abs(state.pos.x);
    if (!p.gear) return finish(state, false, 'Belly landing. The sparks were beautiful; the bill will not be.');
    if (p.speed > 185) return finish(state, false, 'Too hot — she ran out of runway and ideas at the same time.');
    if (centred > 130) return finish(state, false, 'Off the edge of the strip and into the daisies.');
    const grade = centred < 35 && p.speed < 140 ? 'GREASED IT' : centred < 80 ? 'SMOOTH ARRIVAL' : 'FIRM, BUT HOME';
    const landingPoints = Math.round(1000 - centred * 4 - Math.max(0, p.speed - 120) * 4);
    state.score += Math.max(150, landingPoints);
    state.phase = 'landed';
    return finish(state, true, `${grade} — ${state.ringsHit}/${state.rings.length} rings, hull ${Math.round(100 - p.damage)}%, fuel ${Math.round(p.fuel)}% left.`);
  }
  finish(state, false, 'Terrain wins again. The valley is lovely from above; stay there.');
}

function finish(state, won, detail) {
  if (state.mode === 'done') return;
  const timeBonus = won ? Math.round(Math.max(0, state.timeLeft) * 2) : 0;
  state.score += timeBonus;
  state.result = { won, detail, timeBonus };
  state.mode = 'done';
  state.events.push(won ? 'landed' : 'crashed');
  if (!won) state.shake = 1;
}
