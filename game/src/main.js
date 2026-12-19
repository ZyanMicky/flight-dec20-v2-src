// Ember Skies Courier — game loop, flight model, missions and input.
// Fly the lane: thread sequential rings, drop cargo on harbour pads, dodge
// towers, birds and storm cells, mind fuel and hull, land on the runway.
import { PLANES, ROUTES, MODES, WEATHERS, planeById, modeById, routeTimeLimit } from './config.js';
import { buildWorld, clamp, lerp } from './world.js';
import { drawSky, drawSea, drawWorld, drawPlane, drawHUD, vignette } from './render.js';
import { drawCover, drawHangar, drawPause, drawEnd, hit } from './screens.js';
import { SoundBank } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 20261220);

const store = {
  get(k, d) { try { const v = localStorage.getItem('ember-skies-' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('ember-skies-' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

const g = {
  W: 1280, H: 720, t: 0, horizon: 372, screen: 'cover', shot: !!shot,
  routeIndex: 0, route: ROUTES[0], mode: MODES[0], plane: PLANES[0],
  weatherName: 'sunset', weather: WEATHERS.sunset, world: null,
  px: 0, py: 120, pz: 0, vx: 0, vy: 0, roll: 0, pitch: 0, heading: 42,
  speed: 0, throttle: 0.62, fuel: 100, hull: 100, score: 0, combo: 1,
  ringsDone: 0, cargoDone: 0, cratesLeft: 6, crates: [], particles: [],
  timeLeft: 120, elapsed: 0, message: '', messageUntil: 0, lowWarn: '',
  flash: 0, shake: 0, won: false, endReason: '', ui: {}, hover: '',
  best: store.get('best', 0), lifetime: store.get('lifetime', 0),
  keys: {}, pointer: null, musicAt: 0, landed: false,
};
const sound = new SoundBank();

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  canvas.style.width = innerWidth + 'px';
  canvas.style.height = innerHeight + 'px';
}
addEventListener('resize', resize); resize();

function say(msg, secs = 2.4) { g.message = msg; g.messageUntil = g.t + secs; statusEl.textContent = msg; }

function setupWorld(routeIndex, mode, weatherOverride) {
  g.routeIndex = clamp(routeIndex, 0, ROUTES.length - 1);
  g.route = ROUTES[g.routeIndex];
  g.mode = mode;
  g.weatherName = weatherOverride || (mode.id === 'storm' ? 'storm' : g.route.weather);
  g.weather = WEATHERS[g.weatherName];
  g.world = buildWorld(g.route, mode, seed + g.routeIndex * 131);
}
setupWorld(0, MODES[0]);

function startSortie() {
  setupWorld(g.routeIndex, g.mode);
  g.px = 0; g.py = 118; g.pz = 0; g.vx = 0; g.vy = 0; g.roll = 0; g.pitch = 0;
  g.heading = 38 + g.routeIndex * 7;
  g.throttle = 0.62; g.speed = 118 * g.plane.speed;
  g.fuel = g.plane.fuel; g.hull = g.plane.hull;
  g.score = 0; g.combo = 1; g.ringsDone = 0; g.cargoDone = 0;
  g.cratesLeft = Math.min(g.plane.cargo, g.world.cargoCount + 2);
  g.crates = []; g.particles = []; g.elapsed = 0; g.flash = 0; g.landed = false;
  g.timeLeft = routeTimeLimit(g.route, g.mode);
  g.screen = 'play';
  say('◎ Thread the gold rings — SPACE drops cargo!', 3.2);
  sound.ensure(); sound.click();
}

function endSortie(won, reason) {
  g.won = won; g.endReason = reason; g.screen = 'end';
  if (won) {
    const bonus = Math.round(g.hull * 4 + g.fuel * 3 + Math.max(0, g.timeLeft) * 12 + g.route.reward * 0.25);
    g.score += bonus;
    say('Route bonus +' + bonus, 3);
    sound.fanfare();
  } else sound.hit();
  g.lifetime += g.score;
  g.best = Math.max(g.best, g.score);
  store.set('lifetime', g.lifetime); store.set('best', g.best);
  sound.setEngine(0, false);
  statusEl.textContent = reason + ' Score ' + g.score;
}

function burst(x, y, color, n = 22) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 190;
    g.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, r: 2.5 + Math.random() * 4, life: 1, color });
  }
}

function dropCargo() {
  if (g.screen !== 'play' || g.cratesLeft <= 0) { if (g.cratesLeft <= 0) say('▣ No crates left aboard!', 1.6); return; }
  g.cratesLeft--;
  g.crates.push({ x: g.px, y: g.py - 8, z: g.pz + 30, vy: 0, vz: g.speed * 0.55 });
  sound.drop();
  say('▣ Cargo away! ' + g.cratesLeft + ' left', 1.4);
}

function damage(amount, why) {
  g.hull -= amount; g.flash = 1; g.shake = Math.min(16, g.shake + amount * 0.5);
  g.combo = 1; sound.hit();
  burst(g.W / 2, g.H * 0.68, '#ff9e57', 26);
  say('⚠ ' + why + '  Hull ' + Math.max(0, Math.round(g.hull)), 2);
  if (g.hull <= 0) endSortie(false, 'Hull gone — the courier ditched in the Ember Sea.');
}

function updatePlay(dt) {
  const k = g.keys, agility = g.plane.agility;
  const turn = (k.left ? -1 : 0) + (k.right ? 1 : 0) + (g.pointer ? g.pointer.dx : 0);
  const climb = (k.up ? 1 : 0) + (k.down ? -1 : 0) + (g.pointer ? -g.pointer.dy : 0);
  g.roll = lerp(g.roll, clamp(turn, -1, 1) * 0.85, 1 - Math.pow(0.001, dt));
  g.pitch = lerp(g.pitch, clamp(climb, -1, 1) * 0.5, 1 - Math.pow(0.001, dt));
  if (k.throttleUp) g.throttle = clamp(g.throttle + dt * 0.55, 0.12, 1);
  if (k.throttleDown) g.throttle = clamp(g.throttle - dt * 0.55, 0.12, 1);
  const boost = k.boost ? 1.35 : 1;
  const targetSpeed = (52 + g.throttle * 168) * g.plane.speed * boost;
  g.speed = lerp(g.speed, targetSpeed, 1 - Math.pow(0.01, dt));
  // Stall: too slow and the nose drops, altitude bleeds.
  const stalling = g.speed < 78;
  g.vx = lerp(g.vx, turn * 118 * agility, 1 - Math.pow(0.002, dt));
  g.vy = lerp(g.vy, climb * 86 * agility - (stalling ? 52 : 0) - Math.abs(g.roll) * 14, 1 - Math.pow(0.002, dt));
  const prevZ = g.pz;
  g.px = clamp(g.px + g.vx * dt, -330, 330);
  g.py += g.vy * dt;
  g.pz += g.speed * 0.62 * dt;
  g.heading = (g.heading + g.roll * 26 * dt + 360) % 360;
  g.elapsed += dt;
  if (g.mode.id === 'storm') g.timeLeft = g.elapsed; else g.timeLeft -= dt;
  g.fuel -= dt * (0.3 + g.throttle * 0.82) * (k.boost ? 1.7 : 1);
  g.lowWarn = stalling ? '⚠ STALL — throttle up (R)!'
    : g.fuel < g.plane.fuel * 0.18 ? '⚠ LOW FUEL — land soon!'
    : g.hull < g.plane.hull * 0.3 ? '⚠ HULL CRITICAL!' : '';
  if (g.py > 265) { g.py = 265; g.vy = Math.min(g.vy, 0); }
  if (g.py <= 26) { // Sea / island scrape: bounce up, pay hull.
    g.py = 26; g.vy = 46;
    if (g.speed > 210) return endSortie(false, 'Came in too hot and cartwheeled on the water.');
    damage(9, 'Skimmed the sea!');
    if (g.screen !== 'play') return;
  }
  if (g.fuel <= 0) return endSortie(false, 'Tanks dry — glided down short of ' + g.route.to + '.');
  if (g.mode.id !== 'storm' && g.timeLeft <= 0) return endSortie(false, 'Out of time — the harbour lights went dark.');

  // Rings: crossing the ring plane inside the hoop scores, outside misses.
  for (const ring of g.world.rings) {
    if (ring.done || ring.missed || prevZ >= ring.z || g.pz < ring.z) continue;
    const dist = Math.hypot(g.px - ring.x, g.py - ring.y);
    if (dist <= ring.r) {
      ring.done = true; g.ringsDone++;
      const pts = Math.round((300 + Math.max(0, ring.r - dist) * 6) * g.combo);
      g.score += pts; g.combo = Math.min(8, g.combo + 1);
      g.fuel = Math.min(g.plane.fuel, g.fuel + 2.5);
      sound.ring(g.combo);
      burst(g.W / 2, g.H * 0.55, '#ffd23f', 30);
      say('◎ Ring ' + g.ringsDone + '/' + g.world.ringCount + '  +' + pts + '  combo ×' + g.combo, 1.8);
    } else {
      ring.missed = true; g.combo = 1; sound.miss();
      say('◎ Ring missed — combo reset', 1.6);
    }
  }
  // Cargo crates fall with a parachute; landing near a pad delivers.
  for (const crate of g.crates) {
    crate.vy = Math.min(46, crate.vy + dt * 60);
    crate.y -= crate.vy * dt;
    crate.z += crate.vz * dt; crate.vz = Math.max(12, crate.vz - dt * 90);
    if (crate.y <= 8 && !crate.landed) {
      crate.landed = true;
      const pad = g.world.pads.find(p => !p.done && Math.hypot(crate.x - p.x, (crate.z - p.z) * 0.55) < 78);
      if (pad) {
        pad.done = true; g.cargoDone++;
        const pts = 650 * g.combo; g.score += pts;
        sound.cargo(); burst(g.W / 2, g.H * 0.72, '#2ee59d', 28);
        say('▣ Delivered to ' + pad.name + '! +' + pts, 2.2);
      } else { sound.miss(); say('▣ Splash — cargo missed the pad', 1.8); }
    }
  }
  g.crates = g.crates.filter(c => !c.landed || g.pz < c.z + 500);
  // Hazards.
  for (const tw of g.world.towers) {
    if (!tw.hit && Math.abs(g.pz - tw.z) < 16 && Math.abs(g.px - tw.x) < 30 && g.py < tw.h) {
      tw.hit = true; damage(18, 'Clipped a signal tower!');
      if (g.screen !== 'play') return;
    }
  }
  for (const flock of g.world.birds) {
    flock.x += Math.sin(g.t * 0.7 + flock.phase) * dt * 26;
    if (!flock.hit && Math.abs(g.pz - flock.z) < 20 && Math.hypot(g.px - flock.x, g.py - flock.y) < 42) {
      flock.hit = true; damage(10, 'Bird strike!');
      if (g.screen !== 'play') return;
    }
  }
  for (const st of g.world.storms) {
    const inside = Math.abs(g.pz - st.z) < st.r && Math.hypot(g.px - st.x, g.py - st.y) < st.r * 0.9;
    if (inside) {
      g.px += Math.sin(g.t * 13 + st.seed) * dt * 130;
      g.py += Math.cos(g.t * 17 + st.seed) * dt * 90;
      g.hull -= dt * 3.2; g.shake = Math.max(g.shake, 5);
      if (Math.random() < dt * 0.7) { sound.thunder(); say('⚡ Inside the storm cell — get out!', 1.4); }
      if (g.hull <= 0) return endSortie(false, 'The storm tore the courier apart.');
    }
  }
  // Runway landing: low, slow-ish and centred at the threshold wins.
  const rw = g.world.runway;
  if (!g.landed && prevZ < rw.z + 320 && g.pz >= rw.z + 320) {
    g.landed = true;
    const centred = Math.abs(g.px - rw.x) < 95, low = g.py < 95;
    if (centred && low) {
      const smooth = g.py < 55 && g.speed < 185;
      g.score += smooth ? 1200 : 600;
      return endSortie(true, (smooth ? 'Greased it onto ' : 'Bounced onto ') + rw.name + ' runway. Mail delivered!');
    }
    return endSortie(false, 'Overshot ' + rw.name + ' — no runway, no delivery.');
  }
  if (g.mode.id === 'storm' && g.pz > g.world.length) { // Endless: loop the lane, harder.
    g.pz = 0; g.score += 1000; setupWorld(g.routeIndex, g.mode);
    say('⚡ Storm survived a full lane! +1000 — again, faster!', 2.6);
  }
  sound.setEngine(g.throttle, true);
}

function updateAmbient(dt) {
  // Cover / hangar backdrop: a slow scenic flyover of the same lane.
  g.pz += dt * 95;
  if (g.pz > g.world.length * 0.7) g.pz = 0;
  g.px = Math.sin(g.t * 0.16) * 90;
  g.py = 128 + Math.sin(g.t * 0.23) * 26;
  g.roll = Math.sin(g.t * 0.16 + 0.6) * 0.3;
  g.speed = 132; g.throttle = 0.66; g.heading = 42 + Math.sin(g.t * 0.1) * 18;
  sound.setEngine(0, false);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  if (!shot) g.t += dt;
  g.flash = Math.max(0, g.flash - dt * 2.2);
  g.shake = Math.max(0, g.shake - dt * 42);
  for (const pt of g.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt; pt.life -= dt * 1.1; }
  g.particles = g.particles.filter(p => p.life > 0);
  if (g.t > g.musicAt && !shot) { g.musicAt = g.t + 0.46; sound.musicTick(); }

  if (!shot) {
    if (g.screen === 'play') updatePlay(dt);
    else if (g.screen === 'cover' || g.screen === 'hangar') updateAmbient(dt);
  }
  g.horizon = g.H * 0.515 - g.pitch * 90 + (g.py - 120) * 0.16;

  // Fit the 1280×720 stage into the window, letterboxed.
  const scale = Math.min(canvas.width / g.W, canvas.height / g.H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0a0e24'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - g.W * scale) / 2, (canvas.height - g.H * scale) / 2);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, g.W, g.H); ctx.clip();
  if (g.shake > 0.3 && !shot) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);

  drawSky(ctx, g);
  drawSea(ctx, g);
  drawWorld(ctx, g);
  const planeY = g.screen === 'cover' ? g.H * 0.66 : g.H * 0.70;
  const planeScale = g.screen === 'hangar' ? 0.001 : g.screen === 'cover' ? 0.92 : 1.02;
  const planeX = g.screen === 'cover' ? g.W * 0.56 : g.W / 2 + g.roll * 46;
  if (planeScale > 0.01) drawPlane(ctx, g, planeX, planeY + Math.sin(g.t * 2.1) * 5, planeScale, g.plane);
  vignette(ctx, g);

  g.ui = {};
  if (g.screen === 'play' || g.screen === 'pause') drawHUD(ctx, g);
  if (g.screen === 'cover') drawCover(ctx, g);
  else if (g.screen === 'hangar') drawHangar(ctx, g);
  else if (g.screen === 'pause') drawPause(ctx, g);
  else if (g.screen === 'end') drawEnd(ctx, g);
  ctx.restore();
}

// ---- Staged screenshots: deterministic rich frames for the dossier. ----
function stageShot(name) {
  g.t = 12.4;
  if (name === 'cover') {
    setupWorld(9, MODES[0]); g.screen = 'cover'; g.plane = PLANES[6];
    g.pz = 260; g.px = -140; g.py = 138; g.roll = -0.16; g.best = 48250; g.lifetime = 48250;
  } else if (name === 'play') {
    setupWorld(9, MODES[0]); g.screen = 'play'; g.plane = PLANES[3];
    g.pz = g.world.rings[3].z - 330; g.px = g.world.rings[3].x - 18; g.py = g.world.rings[3].y + 6;
    g.roll = 0.34; g.pitch = 0.12; g.speed = 214; g.throttle = 0.82; g.heading = 74;
    g.score = 12480; g.combo = 5; g.ringsDone = 3; g.cargoDone = 2; g.cratesLeft = 4;
    g.fuel = 74; g.hull = 86; g.timeLeft = 96; g.elapsed = 64;
    g.world.rings[0].done = g.world.rings[1].done = g.world.rings[2].done = true;
    g.world.pads[0].done = g.world.pads[1].done = true;
    g.crates = [{ x: g.px + 66, y: 74, z: g.pz + 240, vy: 30, vz: 40 }];
    say('◎ Ring 3/16  +1,840  combo ×5', 99);
    burst(g.W / 2 - 60, g.H * 0.5, '#ffd23f', 26);
  } else if (name === 'storm') {
    setupWorld(12, MODES[3]); g.screen = 'play'; g.plane = PLANES[5];
    const st = g.world.storms[0];
    g.pz = st.z - 860; g.px = st.x - 120; g.py = st.y - 34;
    g.roll = -0.42; g.pitch = -0.1; g.speed = 238; g.throttle = 0.94; g.heading = 318;
    g.score = 21930; g.combo = 3; g.ringsDone = 7; g.cargoDone = 3; g.cratesLeft = 3;
    g.fuel = 41; g.hull = 57; g.timeLeft = 148; g.elapsed = 148;
    g.world.rings.slice(0, 7).forEach(r => { r.done = true; });
    g.lowWarn = '⚠ HULL CRITICAL!';
    say('⚡ Inside the storm cell — get out!', 99);
  } else if (name === 'hangar') {
    setupWorld(4, MODES[2]); g.screen = 'hangar'; g.plane = PLANES[6];
    g.routeIndex = 9; g.best = 48250; g.lifetime = 48250;
    g.pz = 900; g.px = 0; g.py = 130; g.roll = 0.1;
  } else if (name === 'end') {
    setupWorld(9, MODES[0]); g.screen = 'end'; g.plane = PLANES[6];
    g.won = true; g.endReason = 'Greased it onto Aurum City runway. Mail delivered!';
    g.score = 28640; g.ringsDone = 15; g.cargoDone = 6; g.hull = 88; g.fuel = 52;
    g.elapsed = 171; g.best = 48250; g.lifetime = 48250; g.pz = 2400; g.py = 120;
  }
  g.horizon = g.H * 0.515 - g.pitch * 90 + (g.py - 120) * 0.16;
}
if (shot) stageShot(shot);

// ---- Input: keyboard, mouse, touch. ----
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  KeyR: 'throttleUp', KeyF: 'throttleDown', ShiftLeft: 'boost', ShiftRight: 'boost',
};
addEventListener('keydown', e => {
  sound.ensure();
  if (KEYMAP[e.code]) { g.keys[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.code === 'Space') { e.preventDefault(); if (g.screen === 'play') dropCargo(); else activate('play'); }
  if (e.code === 'Enter') activate(g.screen === 'end' ? 'next' : 'play');
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (g.screen === 'play') g.screen = 'pause';
    else if (g.screen === 'pause') g.screen = 'play';
  }
  if (e.code === 'KeyM') say(sound.toggleMute() ? '🔇 Sound off' : '🔊 Sound on', 1.4);
  if (e.code === 'KeyH' && g.screen === 'cover') g.screen = 'hangar';
});
addEventListener('keyup', e => { if (KEYMAP[e.code]) g.keys[KEYMAP[e.code]] = false; });

function stagePoint(e) {
  const scale = Math.min(canvas.width / g.W, canvas.height / g.H);
  const rect = canvas.getBoundingClientRect();
  const dpr = canvas.width / rect.width;
  return {
    x: ((e.clientX - rect.left) * dpr - (canvas.width - g.W * scale) / 2) / scale,
    y: ((e.clientY - rect.top) * dpr - (canvas.height - g.H * scale) / 2) / scale,
  };
}
function activate(id) {
  sound.ensure();
  if (id === 'play') startSortie();
  else if (id === 'hangar') { g.screen = 'hangar'; sound.click(); }
  else if (id === 'back' || id === 'quit') { g.screen = id === 'quit' && g.screen === 'end' ? 'hangar' : 'cover'; setupWorld(g.routeIndex, g.mode); sound.click(); }
  else if (id === 'resume') g.screen = 'play';
  else if (id === 'next') {
    if (g.won && g.routeIndex < ROUTES.length - 1) g.routeIndex++;
    startSortie();
  } else if (id.startsWith('mode:')) {
    g.mode = modeById(id.slice(5)); setupWorld(g.routeIndex, g.mode); sound.click();
  } else if (id.startsWith('plane:')) {
    const plane = planeById(id.slice(6));
    if (g.lifetime >= plane.unlock) { g.plane = plane; sound.click(); }
    else { sound.miss(); say('🔒 ' + plane.name + ' unlocks at ' + plane.unlock.toLocaleString() + ' lifetime pts', 2.4); }
  } else if (id.startsWith('route:')) {
    g.routeIndex = Number(id.slice(6)); setupWorld(g.routeIndex, g.mode); sound.click();
  }
}
canvas.addEventListener('pointermove', e => {
  const p = stagePoint(e);
  g.hover = Object.keys(g.ui).find(id => hit(g.ui[id], p.x, p.y)) || '';
  canvas.style.cursor = g.hover ? 'pointer' : 'default';
  if (g.pointer && g.screen === 'play') {
    g.pointer.dx = clamp((p.x - g.pointer.x0) / 190, -1, 1);
    g.pointer.dy = clamp((p.y - g.pointer.y0) / 190, -1, 1);
  }
});
canvas.addEventListener('pointerdown', e => {
  sound.ensure();
  const p = stagePoint(e);
  const id = Object.keys(g.ui).find(k => hit(g.ui[k], p.x, p.y));
  if (id) { activate(id); return; }
  if (g.screen === 'play') {
    if (e.clientY > innerHeight * 0.82 && e.clientX > innerWidth * 0.72) dropCargo();
    else g.pointer = { x0: p.x, y0: p.y, dx: 0, dy: 0 };
  }
});
addEventListener('pointerup', () => { g.pointer = null; });
canvas.addEventListener('dblclick', () => { if (g.screen === 'play') dropCargo(); });

statusEl.textContent = 'Ember Skies Courier: 15 routes, 8 planes, 4 modes. Press Enter to fly.';
requestAnimationFrame(frame);
