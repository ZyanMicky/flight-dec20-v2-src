// Ember Skies Courier — renderer: golden-hour sky, sparkling sea, island
// towns with lit windows, target rings, storm cells, a big detailed chase
// aircraft, and a lit instrument HUD (altitude, speed, heading, fuel, hull).
import { clamp, lerp, makeRng } from './world.js';

export const FOCAL = 640;
export function project(g, x, y, z) {
  const dz = z - g.pz;
  if (dz < 8) return null;
  const s = FOCAL / dz;
  return { x: g.W / 2 + (x - g.px) * s, y: g.horizon - (y - g.py) * s, s, dz };
}
export function panel(ctx, x, y, w, h, r = 14, fill = 'rgba(10,14,34,0.78)', stroke = 'rgba(255,210,63,0.55)') {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = stroke; ctx.stroke();
}
export function text(ctx, str, x, y, size, color = '#fff', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
export function chip(ctx, x, y, label, value, color = '#ffd23f') {
  const w = 118;
  panel(ctx, x, y, w, 52, 12, 'rgba(10,14,34,0.72)', 'rgba(255,255,255,0.35)');
  text(ctx, label, x + w / 2, y + 15, 12, '#bcd3ff', 'center', 700);
  text(ctx, value, x + w / 2, y + 37, 21, color, 'center', 900);
  return w;
}
function bar(ctx, x, y, w, h, frac, color, label, value) {
  panel(ctx, x, y, w, h + 26, 10, 'rgba(10,14,34,0.72)', 'rgba(255,255,255,0.3)');
  text(ctx, label, x + 10, y + 13, 12, '#bcd3ff', 'left', 700);
  text(ctx, value, x + w - 10, y + 13, 13, '#fff', 'right', 900);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.roundRect(x + 8, y + 24, w - 16, h, 6); ctx.fill();
  const f = clamp(frac, 0, 1);
  ctx.fillStyle = f < 0.25 ? '#ff4757' : color;
  if (f > 0.01) { ctx.beginPath(); ctx.roundRect(x + 8, y + 24, (w - 16) * f, h, 6); ctx.fill(); }
}

export function drawSky(ctx, g) {
  const { W, H, weather: w } = g;
  const grad = ctx.createLinearGradient(0, 0, 0, g.horizon + 60);
  grad.addColorStop(0, w.skyTop); grad.addColorStop(0.55, w.skyMid); grad.addColorStop(1, w.skyLow);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // Stars fade in as the sky darkens.
  if (w.dark > 0.05) {
    const rng = makeRng(4242);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 170; i++) {
      const sx = rng() * W, sy = rng() * g.horizon * 0.85;
      ctx.globalAlpha = w.dark * (0.35 + rng() * 0.65) * (0.7 + 0.3 * Math.sin(g.t * 2 + i));
      ctx.fillRect(sx, sy, rng() < 0.12 ? 3 : 2, rng() < 0.12 ? 3 : 2);
    }
    ctx.globalAlpha = 1;
  }
  // The big sun (or moon) low over the sea, with a halo.
  const sunX = W * 0.72 - g.px * 0.35, sunY = g.horizon - H * 0.16;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  halo.addColorStop(0, w.fog + '0.85)'); halo.addColorStop(0.35, w.fog + '0.35)'); halo.addColorStop(1, w.fog + '0)');
  ctx.fillStyle = halo; ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
  ctx.beginPath(); ctx.arc(sunX, sunY, 58, 0, 7); ctx.fillStyle = w.sun; ctx.fill();
  ctx.beginPath(); ctx.arc(sunX, sunY, 58, 0, 7); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.stroke();
  if (g.weatherName === 'night') { // crescent shadow
    ctx.beginPath(); ctx.arc(sunX + 26, sunY - 12, 50, 0, 7); ctx.fillStyle = w.skyMid; ctx.fill();
  }
  // Layered parallax cloud bands.
  for (let layer = 0; layer < 3; layer++) {
    const yy = 60 + layer * 74, speed = 4 + layer * 7;
    const rng = makeRng(100 + layer * 17);
    for (let i = 0; i < 9; i++) {
      const cx = ((rng() * (W + 420) + g.t * speed - g.px * (0.2 + layer * 0.25)) % (W + 420)) - 210;
      cloudPuff(ctx, cx, yy + rng() * 34, (46 + rng() * 70) * (1 + layer * 0.35),
        layer === 2 ? w.fog + '0.5)' : 'rgba(255,255,255,' + (0.16 + layer * 0.1) + ')');
    }
  }
}
export function cloudPuff(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  for (const [dx, dy, rr] of [[0, 0, 1], [-0.8, 0.18, 0.72], [0.8, 0.15, 0.78], [-0.35, -0.3, 0.66], [0.4, -0.28, 0.7]]) {
    ctx.beginPath(); ctx.ellipse(x + dx * r, y + dy * r * 0.5, rr * r, rr * r * 0.42, 0, 0, 7); ctx.fill();
  }
}

export function drawSea(ctx, g) {
  const { W, H, weather: w } = g;
  const grad = ctx.createLinearGradient(0, g.horizon, 0, H);
  grad.addColorStop(0, w.seaHi); grad.addColorStop(0.12, w.sea); grad.addColorStop(1, '#06182e');
  ctx.fillStyle = grad; ctx.fillRect(0, g.horizon, W, H - g.horizon);
  // Sun glitter path.
  const sunX = W * 0.72 - g.px * 0.35;
  const rng = makeRng(777);
  for (let i = 0; i < 130; i++) {
    const fy = rng(); const y = g.horizon + 6 + fy * fy * (H - g.horizon - 10);
    const spread = 30 + fy * 300;
    const x = sunX + (rng() - 0.5) * spread * 2 + Math.sin(g.t * 3 + i * 2.7) * 8;
    ctx.globalAlpha = 0.25 + rng() * 0.6;
    ctx.fillStyle = w.seaHi;
    ctx.fillRect(x, y, 6 + fy * 46 * rng(), 2 + fy * 3);
  }
  ctx.globalAlpha = 1;
  // Moving wave rows give the speed away.
  ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const dz = ((i * 173 + (g.pz * 1.6) % 173) % 2400) + 60;
    const p = project(g, g.px, 0, g.pz + dz);
    if (!p || p.y > H + 20) continue;
    ctx.beginPath();
    for (let x = -40; x <= W + 40; x += 90) {
      const yy = p.y + Math.sin(x * 0.02 + g.t * 2 + i) * 3 * p.s;
      x === -40 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function drawIsland(ctx, g, isl) {
  const base = project(g, isl.x, 0, isl.z);
  if (!base || base.y < g.horizon - 30) return;
  const wpx = isl.w * base.s, hpx = Math.max(6, isl.h * base.s);
  if (wpx < 8) return;
  const x = base.x, y = base.y;
  // Sandy shore, green hill, rocky peak.
  ctx.beginPath(); ctx.ellipse(x, y, wpx * 0.62, hpx * 0.34, 0, 0, 7);
  ctx.fillStyle = '#f2c879'; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - wpx * 0.55, y);
  ctx.quadraticCurveTo(x - wpx * 0.25, y - hpx * 1.5, x, y - hpx * 1.65);
  ctx.quadraticCurveTo(x + wpx * 0.3, y - hpx * 1.45, x + wpx * 0.55, y);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, y - hpx * 1.7, 0, y);
  grad.addColorStop(0, '#3fae5a'); grad.addColorStop(1, '#14532d');
  ctx.fillStyle = grad; ctx.fill();
  const rng = makeRng((isl.seed * 1000) | 0);
  // Harbour town: houses with lit windows climbing the hill.
  if (isl.town && wpx > 46) {
    const houses = Math.min(26, 6 + (wpx / 26 | 0));
    for (let i = 0; i < houses; i++) {
      const hx = x + (rng() - 0.5) * wpx * 0.82;
      const lift = (1 - Math.abs(hx - x) / (wpx * 0.55)) * hpx * 1.15;
      const hy = y - lift * (0.25 + rng() * 0.6);
      const hw = Math.max(3, wpx * 0.045 * (0.7 + rng() * 0.8)), hh = hw * (0.8 + rng() * 0.9);
      ctx.fillStyle = ['#fff3e0', '#ffd9a0', '#f7b2a0', '#cfe8ff'][(rng() * 4) | 0];
      ctx.fillRect(hx - hw / 2, hy - hh, hw, hh);
      ctx.beginPath(); ctx.moveTo(hx - hw * 0.65, hy - hh); ctx.lineTo(hx, hy - hh * 1.55); ctx.lineTo(hx + hw * 0.65, hy - hh);
      ctx.closePath(); ctx.fillStyle = '#a63d2a'; ctx.fill();
      if (hw > 6) { ctx.fillStyle = '#ffe45e'; ctx.fillRect(hx - hw * 0.22, hy - hh * 0.62, hw * 0.2, hw * 0.24); ctx.fillRect(hx + hw * 0.08, hy - hh * 0.62, hw * 0.2, hw * 0.24); }
    }
    // Lighthouse with a sweeping beam on bigger islands.
    if (wpx > 150) {
      const lx = x + wpx * 0.34, ly = y - hpx * 0.55, lh = hpx * 1.15;
      ctx.fillStyle = '#f8f9fa'; ctx.fillRect(lx - 5 * base.s * 4, ly - lh, 10 * base.s * 4, lh);
      ctx.fillStyle = '#e8490f';
      ctx.fillRect(lx - 5 * base.s * 4, ly - lh * 0.72, 10 * base.s * 4, lh * 0.2);
      ctx.fillRect(lx - 5 * base.s * 4, ly - lh * 0.36, 10 * base.s * 4, lh * 0.2);
      const beamA = Math.sin(g.t * 0.9 + isl.seed) * 0.5;
      ctx.save(); ctx.translate(lx, ly - lh); ctx.rotate(beamA);
      const bg = ctx.createLinearGradient(0, 0, wpx * 0.9, 0);
      bg.addColorStop(0, 'rgba(255,228,94,0.5)'); bg.addColorStop(1, 'rgba(255,228,94,0)');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(wpx * 0.9, -hpx * 0.35); ctx.lineTo(wpx * 0.9, hpx * 0.35); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.arc(lx, ly - lh, 7, 0, 7); ctx.fillStyle = '#ffe45e'; ctx.fill();
    }
  }
  // Palms silhouettes.
  if (wpx > 60) {
    ctx.strokeStyle = '#0d3b22'; ctx.lineWidth = Math.max(2, 3.4 * base.s * 3);
    for (let i = 0; i < isl.palms; i++) {
      const px2 = x + (rng() - 0.5) * wpx * 0.9;
      const py2 = y - (1 - Math.abs(px2 - x) / (wpx * 0.6)) * hpx * 0.8;
      const ph = hpx * (0.45 + rng() * 0.4);
      ctx.beginPath(); ctx.moveTo(px2, py2); ctx.quadraticCurveTo(px2 + ph * 0.18, py2 - ph * 0.7, px2 + ph * 0.3, py2 - ph); ctx.stroke();
      for (let f = 0; f < 5; f++) {
        const a = -2.6 + f * 0.62;
        ctx.beginPath(); ctx.moveTo(px2 + ph * 0.3, py2 - ph);
        ctx.quadraticCurveTo(px2 + ph * 0.3 + Math.cos(a) * ph * 0.5, py2 - ph + Math.sin(a) * ph * 0.4,
          px2 + ph * 0.3 + Math.cos(a) * ph * 0.72, py2 - ph + Math.sin(a) * ph * 0.55 + ph * 0.22);
        ctx.stroke();
      }
    }
  }
  if (isl.name && wpx > 210 && x > 120 && x < g.W - 120) text(ctx, isl.name.toUpperCase(), x, y - hpx * 1.95, 17, '#ffffff', 'center', 900);
}

function drawRing(ctx, g, ring, isNext) {
  const p = project(g, ring.x, ring.y, ring.z);
  if (!p) return;
  const r = ring.r * p.s;
  if (r < 3) return;
  const pulse = isNext ? 1 + Math.sin(g.t * 6) * 0.05 : 1;
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, 0.94);
  ctx.beginPath(); ctx.arc(0, 0, r * pulse, 0, 7);
  ctx.lineWidth = Math.max(3, r * 0.13);
  ctx.strokeStyle = ring.done ? 'rgba(80,255,170,0.9)' : ring.missed ? 'rgba(255,90,90,0.55)' : isNext ? '#ffd23f' : 'rgba(255,170,60,0.75)';
  ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * pulse * 0.86, 0, 7);
  ctx.lineWidth = Math.max(1.5, r * 0.045); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.stroke();
  // Chevrons on the rim point the way through.
  if (isNext && r > 26) {
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + g.t * 1.6;
      ctx.save(); ctx.translate(Math.cos(a) * r, Math.sin(a) * r); ctx.rotate(a + Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(0, -r * 0.1); ctx.lineTo(r * 0.07, r * 0.08); ctx.lineTo(-r * 0.07, r * 0.08); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    if (g.screen === 'play') text(ctx, 'NEXT RING', 0, -r - 20, Math.max(13, Math.min(22, r * 0.3)), '#ffd23f', 'center', 900);
  }
  ctx.restore();
}

function drawPad(ctx, g, pad) {
  const p = project(g, pad.x, 6, pad.z);
  if (!p) return;
  const w = 120 * p.s, h = 30 * p.s;
  if (w < 6) return;
  // Island disc + glowing drop pad + beacon pillar of light.
  ctx.beginPath(); ctx.ellipse(p.x, p.y + h * 0.4, w * 0.85, h * 0.9, 0, 0, 7); ctx.fillStyle = '#1d7a44'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(p.x, p.y, w * 0.5, h * 0.55, 0, 0, 7);
  ctx.fillStyle = pad.done ? '#2ee59d' : '#ffcf3f'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(p.x, p.y, w * 0.34, h * 0.37, 0, 0, 7); ctx.fillStyle = '#173a6e'; ctx.fill();
  text(ctx, pad.done ? '✓' : '▣', p.x, p.y, Math.max(12, h * 0.8), '#fff', 'center', 900);
  if (!pad.done) {
    const grad = ctx.createLinearGradient(0, p.y - 260 * p.s, 0, p.y);
    grad.addColorStop(0, 'rgba(255,207,63,0)'); grad.addColorStop(1, 'rgba(255,207,63,0.4)');
    ctx.fillStyle = grad; ctx.fillRect(p.x - w * 0.16, p.y - 260 * p.s, w * 0.32, 260 * p.s);
    if (w > 60) text(ctx, 'DROP: ' + pad.name.toUpperCase(), p.x, p.y - h * 1.5, 15, '#ffcf3f', 'center', 900);
  }
}

function drawTower(ctx, g, tw) {
  const base = project(g, tw.x, 0, tw.z), top = project(g, tw.x, tw.h, tw.z);
  if (!base || !top) return;
  const w = clamp(16 * base.s, 3, 30);
  ctx.fillStyle = tw.hit ? '#5a3a3a' : '#33415c';
  ctx.beginPath();
  ctx.moveTo(base.x - w, base.y); ctx.lineTo(top.x - w * 0.45, top.y);
  ctx.lineTo(top.x + w * 0.45, top.y); ctx.lineTo(base.x + w, base.y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = Math.max(1, 2 * base.s);
  for (let i = 1; i < 5; i++) {
    const y1 = lerp(base.y, top.y, i / 5);
    ctx.beginPath(); ctx.moveTo(base.x - w * (1 - i / 9), y1); ctx.lineTo(base.x + w * (1 - i / 9), y1); ctx.stroke();
  }
  const blink = Math.sin(g.t * 5 + tw.z) > 0;
  ctx.beginPath(); ctx.arc(top.x, top.y - 6 * base.s, Math.max(3, 7 * base.s), 0, 7);
  ctx.fillStyle = blink ? '#ff4757' : '#7a1f2b'; ctx.fill();
  if (w > 14) text(ctx, '⚠ TOWER', top.x, top.y - 30 * base.s, 14, '#ff8fa3', 'center', 900);
}

function drawBirds(ctx, g, flock) {
  ctx.strokeStyle = flock.hit ? 'rgba(255,120,120,0.8)' : 'rgba(20,24,48,0.9)';
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < flock.n; i++) {
    const bx = flock.x + (i % 3 - 1) * 26, by = flock.y + Math.sin(g.t * 3 + flock.phase + i) * 6 - (i / 3 | 0) * 14;
    const p = project(g, bx, by, flock.z + i * 9);
    if (!p) continue;
    const s = clamp(20 * p.s, 3, 26), flap = Math.sin(g.t * 11 + flock.phase + i * 1.7) * s * 0.42;
    ctx.beginPath();
    ctx.moveTo(p.x - s, p.y - flap); ctx.quadraticCurveTo(p.x - s * 0.4, p.y + s * 0.22, p.x, p.y);
    ctx.quadraticCurveTo(p.x + s * 0.4, p.y + s * 0.22, p.x + s, p.y - flap);
    ctx.stroke();
  }
}

function drawStorm(ctx, g, st) {
  const p = project(g, st.x, st.y, st.z);
  if (!p) return;
  const r = st.r * p.s;
  if (r < 10) return;
  cloudPuff(ctx, p.x, p.y, r, 'rgba(28,36,58,0.92)');
  cloudPuff(ctx, p.x - r * 0.4, p.y + r * 0.22, r * 0.8, 'rgba(40,52,80,0.9)');
  cloudPuff(ctx, p.x + r * 0.45, p.y + r * 0.18, r * 0.75, 'rgba(22,30,50,0.92)');
  // Rain streaks under the cell.
  ctx.strokeStyle = 'rgba(170,210,255,0.55)'; ctx.lineWidth = 2;
  const rng = makeRng((st.seed * 100) | 0);
  for (let i = 0; i < 26; i++) {
    const rx = p.x + (rng() - 0.5) * r * 1.9;
    const ry = p.y + r * 0.3 + ((rng() * 300 + g.t * 520) % (r * 2.4));
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 24); ctx.stroke();
  }
  // Lightning fork, flashing on a seeded rhythm.
  if (Math.sin(g.t * 2.3 + st.seed * 7) > 0.86) {
    ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = Math.max(2, r * 0.035);
    ctx.beginPath();
    let lx = p.x + (rng() - 0.5) * r, ly = p.y + r * 0.25;
    ctx.moveTo(lx, ly);
    for (let i = 0; i < 5; i++) { lx += (rng() - 0.5) * r * 0.4; ly += r * 0.42; ctx.lineTo(lx, ly); }
    ctx.stroke();
    if (r > 60) text(ctx, '⚡ STORM CELL', p.x, p.y - r * 0.75, 17, '#ffe45e', 'center', 900);
  }
}

function drawRunway(ctx, g) {
  const rw = g.world.runway;
  const near = project(g, rw.x, 4, rw.z), far = project(g, rw.x, 4, rw.z + 620);
  if (!near || !far) return;
  const nw = 95 * near.s, fw = 95 * far.s;
  ctx.beginPath();
  ctx.moveTo(near.x - nw, near.y); ctx.lineTo(far.x - fw, far.y);
  ctx.lineTo(far.x + fw, far.y); ctx.lineTo(near.x + nw, near.y); ctx.closePath();
  ctx.fillStyle = '#232a36'; ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = Math.max(2, 5 * near.s); ctx.stroke();
  // Centreline dashes + threshold bars + edge lights.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 9; i++) {
    const z = rw.z + 40 + i * 68, p = project(g, rw.x, 4, z);
    if (p) ctx.fillRect(p.x - 4 * p.s, p.y - 22 * p.s, 8 * p.s, 40 * p.s);
  }
  for (let i = 0; i < 12; i++) {
    const z = rw.z + i * 56;
    for (const side of [-1, 1]) {
      const p = project(g, rw.x + side * 92, 6, z);
      if (!p) continue;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, 6 * p.s), 0, 7);
      ctx.fillStyle = Math.sin(g.t * 6 - i) > 0 ? '#ffe45e' : '#ff9e57'; ctx.fill();
    }
  }
  if (nw > 40) text(ctx, '✈ LAND: ' + rw.name.toUpperCase(), near.x, near.y - 70 * near.s - 16, 20, '#ffffff', 'center', 900);
}

export function drawWorld(ctx, g) {
  const items = [];
  for (const isl of g.world.islands) items.push({ z: isl.z, fn: () => drawIsland(ctx, g, isl) });
  for (const pad of g.world.pads) items.push({ z: pad.z, fn: () => drawPad(ctx, g, pad) });
  for (const tw of g.world.towers) items.push({ z: tw.z, fn: () => drawTower(ctx, g, tw) });
  for (const st of g.world.storms) items.push({ z: st.z, fn: () => drawStorm(ctx, g, st) });
  items.push({ z: g.world.runway.z, fn: () => drawRunway(ctx, g) });
  items.sort((a, b) => b.z - a.z);
  for (const it of items) if (it.z > g.pz - 60 && it.z < g.pz + 4200) it.fn();
  // Far clouds drifting through the lane.
  for (const c of g.world.clouds) {
    const p = project(g, c.x, c.y, c.z);
    if (p && p.dz < 3800) cloudPuff(ctx, p.x, p.y, 90 * c.s * p.s, g.weather.fog + '0.4)');
  }
  for (const f of g.world.birds) if (f.z > g.pz && f.z < g.pz + 2600) drawBirds(ctx, g, f);
  const next = g.world.rings.find(r => !r.done && !r.missed);
  for (const ring of [...g.world.rings].reverse()) {
    if (ring.z > g.pz - 30 && ring.z < g.pz + 3400) drawRing(ctx, g, ring, ring === next);
  }
  // Falling cargo crates with parachutes.
  for (const crate of g.crates) {
    const p = project(g, crate.x, crate.y, crate.z);
    if (!p) continue;
    const s = clamp(30 * p.s, 4, 40);
    ctx.beginPath(); ctx.arc(p.x, p.y - s * 0.9, s * 0.85, Math.PI, 0); ctx.fillStyle = '#ff4757'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x - s * 0.85, p.y - s * 0.9); ctx.lineTo(p.x, p.y); ctx.moveTo(p.x + s * 0.85, p.y - s * 0.9); ctx.lineTo(p.x, p.y); ctx.stroke();
    ctx.fillStyle = '#b96f04'; ctx.fillRect(p.x - s * 0.42, p.y, s * 0.84, s * 0.72);
    ctx.strokeStyle = '#6e4302'; ctx.strokeRect(p.x - s * 0.42, p.y, s * 0.84, s * 0.72);
  }
  // Guide arrow to the next objective.
  const target = next || g.world.pads.find(p => !p.done) || g.world.runway;
  const tp = project(g, target.x, target.y ?? 40, target.z);
  if (tp && g.screen === 'play') {
    const ax = clamp(tp.x, 70, g.W - 70), ay = clamp(tp.y, 120, g.H - 190);
    const ang = Math.atan2(tp.y - g.H * 0.55, tp.x - g.W / 2);
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-14, -15); ctx.lineTo(-6, 0); ctx.lineTo(-14, 15); ctx.closePath();
    ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#7a4d00'; ctx.stroke();
    ctx.restore();
    const dist = Math.max(0, Math.round((target.z - g.pz) / 10));
    text(ctx, dist + ' m', ax, ay + 34, 16, '#ffd23f', 'center', 900);
  }
  // Speed streaks + particles.
  if (g.speed > 150) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    const rng = makeRng((g.t * 24 | 0) + 5);
    for (let i = 0; i < 22; i++) {
      const x = rng() * g.W, y = rng() * g.H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 26 + rng() * 40); ctx.stroke();
    }
  }
  for (const pt of g.particles) {
    ctx.globalAlpha = clamp(pt.life, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// The hero aircraft: big, detailed, banked with the roll, prop blur or jet
// trails, lit cockpit, cargo door and navigation lights.
export function drawPlane(ctx, g, cx, cy, scale, plane) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(g.roll * 0.55); ctx.scale(scale, scale);
  // Jet trails / prop wash behind the wings.
  if (plane.kind === 'jet') {
    for (const side of [-1, 1]) {
      const grad = ctx.createLinearGradient(side * 46, 26, side * 70, 190);
      grad.addColorStop(0, 'rgba(0,229,255,0.75)'); grad.addColorStop(1, 'rgba(0,229,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(side * 34, 22); ctx.lineTo(side * 58, 22); ctx.lineTo(side * 84, 195); ctx.lineTo(side * 30, 195); ctx.closePath(); ctx.fill();
    }
  }
  // Main wings with trim stripes and tip lights.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 18, -6); ctx.lineTo(side * 238, 44); ctx.lineTo(side * 248, 74); ctx.lineTo(side * 30, 44);
    ctx.closePath(); ctx.fillStyle = plane.wing; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(side * 90, 14); ctx.lineTo(side * 238, 50); ctx.lineTo(side * 242, 64); ctx.lineTo(side * 96, 32);
    ctx.closePath(); ctx.fillStyle = plane.trim; ctx.fill();
    ctx.beginPath(); ctx.arc(side * 244, 60, 8, 0, 7);
    ctx.fillStyle = side < 0 ? '#ff4757' : '#2ee59d'; ctx.fill();
    // Engine nacelles.
    ctx.beginPath(); ctx.ellipse(side * 112, 34, 21, 30, side * 0.12, 0, 7);
    ctx.fillStyle = plane.body; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(side * 112, 58, 13, 9, 0, 0, 7); ctx.fillStyle = '#10141f'; ctx.fill();
    if (plane.kind === 'prop') {
      ctx.save(); ctx.translate(side * 112, 34); ctx.rotate(g.t * 46 + side);
      ctx.fillStyle = 'rgba(20,24,40,0.55)';
      ctx.beginPath(); ctx.ellipse(0, 0, 7, 52, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, 0, 52, 7, 0, 0, 7); ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.arc(side * 112, 34, 9, 0, 7); ctx.fillStyle = plane.trim; ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(side * 112, 60, 8 + Math.sin(g.t * 30) * 2, 0, 7); ctx.fillStyle = '#aef4ff'; ctx.fill();
    }
  }
  // Tailplane + fin.
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 12, 92); ctx.lineTo(side * 96, 118); ctx.lineTo(side * 100, 136); ctx.lineTo(side * 16, 122);
    ctx.closePath(); ctx.fillStyle = plane.wing; ctx.fill();
  }
  ctx.beginPath(); ctx.moveTo(0, 58); ctx.lineTo(0, 8); ctx.lineTo(16, 96); ctx.lineTo(-16, 96); ctx.closePath();
  ctx.fillStyle = plane.trim; ctx.fill();
  text(ctx, '★', 0, 66, 26, plane.body, 'center', 900);
  // Fuselage: shaded body, cheatline, windows, cargo door.
  const bodyGrad = ctx.createLinearGradient(-46, 0, 46, 0);
  bodyGrad.addColorStop(0, plane.wing); bodyGrad.addColorStop(0.5, plane.body); bodyGrad.addColorStop(1, plane.wing);
  ctx.beginPath(); ctx.ellipse(0, 34, 47, 96, 0, 0, 7); ctx.fillStyle = bodyGrad; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.stroke();
  ctx.fillStyle = plane.trim; ctx.fillRect(-47, 44, 94, 13);
  ctx.fillStyle = '#dff6ff';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-30 + i * 15, 36, 5.5, 0, 7); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.5;
  ctx.strokeRect(-24, 68, 48, 38);
  text(ctx, 'CARGO', 0, 87, 13, '#ffffff', 'center', 900);
  // Cockpit canopy with pilot silhouette and glare.
  ctx.beginPath(); ctx.ellipse(0, -38, 30, 42, 0, 0, 7); ctx.fillStyle = '#0b2a4a'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -38, 30, 42, 0, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = plane.trim; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -34, 13, 0, 7); ctx.fillStyle = '#f2c094'; ctx.fill();
  ctx.beginPath(); ctx.arc(0, -42, 14, Math.PI, 0); ctx.fillStyle = plane.body; ctx.fill();
  ctx.fillStyle = '#10141f'; ctx.fillRect(-13, -38, 26, 7);
  ctx.beginPath(); ctx.ellipse(-11, -56, 12, 20, -0.5, 0, 7); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
  // Nose cone + beacon.
  ctx.beginPath(); ctx.ellipse(0, -78, 12, 17, 0, 0, 7); ctx.fillStyle = plane.trim; ctx.fill();
  if (Math.sin(g.t * 6) > 0.2) { ctx.beginPath(); ctx.arc(0, 118, 7, 0, 7); ctx.fillStyle = '#ff4757'; ctx.fill(); }
  ctx.restore();
}

export function drawHUD(ctx, g) {
  const { W, H } = g;
  // Top strip: route, mode, score, combo, timer.
  panel(ctx, 14, 12, 430, 64, 14);
  text(ctx, g.route.name.toUpperCase(), 30, 32, 21, '#ffffff', 'left', 900);
  text(ctx, g.route.from + ' → ' + g.route.to + '  ·  ' + g.mode.name, 30, 58, 15, '#bcd3ff', 'left', 700);
  chip(ctx, W - 392, 12, 'SCORE', String(g.score), '#ffd23f');
  chip(ctx, W - 264, 12, 'COMBO', '×' + g.combo, g.combo > 1 ? '#2ee59d' : '#ffffff');
  const urgent = g.timeLeft < 15 && g.mode.id !== 'storm';
  chip(ctx, W - 136, 12, g.mode.id === 'storm' ? 'SURVIVED' : 'TIME', fmtTime(Math.abs(g.timeLeft)), urgent ? '#ff4757' : '#ffffff');
  // Compass strip with heading.
  const cw = 380, cx0 = W / 2 - cw / 2;
  panel(ctx, cx0, 12, cw, 46, 12, 'rgba(10,14,34,0.66)', 'rgba(255,255,255,0.3)');
  const heading = ((Math.round(g.heading) % 360) + 360) % 360;
  for (let d = -60; d <= 60; d += 15) {
    const deg = ((heading + d) % 360 + 360) % 360;
    const label = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : deg === 270 ? 'W' : String(Math.round(deg / 10));
    text(ctx, label, W / 2 + d * 2.9, 30, deg % 90 === 0 ? 18 : 13, deg % 90 === 0 ? '#ffd23f' : '#bcd3ff', 'center', 900);
  }
  ctx.beginPath(); ctx.moveTo(W / 2, 50); ctx.lineTo(W / 2 - 8, 62); ctx.lineTo(W / 2 + 8, 62); ctx.closePath();
  ctx.fillStyle = '#ffd23f'; ctx.fill();
  text(ctx, 'HDG ' + String(heading).padStart(3, '0') + '°', W / 2, 84, 15, '#ffffff', 'center', 900);
  // Left instruments: speed, altitude, throttle.
  panel(ctx, 14, H - 218, 196, 204, 16);
  gauge(ctx, 66, H - 158, 40, g.speed / 320, Math.round(g.speed) + '', 'KT SPEED', '#00e5ff');
  gauge(ctx, 158, H - 158, 40, g.py / 260, Math.round(g.py * 7) + '', 'FT ALT', '#ffd23f');
  text(ctx, 'THROTTLE', 30, H - 92, 12, '#bcd3ff', 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.roundRect(30, H - 80, 164, 16, 7); ctx.fill();
  ctx.fillStyle = '#ff7b39'; ctx.beginPath(); ctx.roundRect(30, H - 80, 164 * g.throttle, 16, 7); ctx.fill();
  text(ctx, 'R/F throttle · SPACE drop', 30, H - 42, 13, '#bcd3ff', 'left', 700);
  // Right: fuel, hull, objectives, minimap.
  bar(ctx, W - 250, H - 218, 236, 15, g.fuel / g.plane.fuel, '#2ee59d', '⛽ FUEL', Math.round(g.fuel) + '');
  bar(ctx, W - 250, H - 164, 236, 15, g.hull / g.plane.hull, '#ff9e57', '♥ HULL', Math.round(g.hull) + '');
  panel(ctx, W - 250, H - 110, 236, 96, 12);
  text(ctx, '◎ RINGS  ' + g.ringsDone + ' / ' + g.world.ringCount, W - 232, H - 88, 18, '#ffd23f', 'left', 900);
  text(ctx, '▣ CARGO  ' + g.cargoDone + ' / ' + g.world.cargoCount + '  ·  ' + g.cratesLeft + ' left', W - 232, H - 60, 16, '#ffffff', 'left', 800);
  text(ctx, '✈ ' + g.plane.name, W - 232, H - 34, 15, '#bcd3ff', 'left', 700);
  drawMinimap(ctx, g, W - 250, 92, 236, 128);
  // Centre message + objective banner.
  if (g.message && g.t < g.messageUntil) {
    panel(ctx, W / 2 - 260, 104, 520, 54, 16, 'rgba(10,14,34,0.82)', 'rgba(255,210,63,0.8)');
    text(ctx, g.message, W / 2, 131, 24, '#ffd23f', 'center', 900);
  }
  if (g.lowWarn) text(ctx, g.lowWarn, W / 2, H - 150, 26, '#ff4757', 'center', 900);
  // Artificial-horizon ticks either side of the plane.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + side * 210, H * 0.62); ctx.lineTo(W / 2 + side * 300, H * 0.62);
    ctx.lineTo(W / 2 + side * 300, H * 0.62 + 16); ctx.stroke();
  }
}
function gauge(ctx, x, y, r, frac, value, label, color) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#0b1226'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r - 5, Math.PI * 0.75, Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5);
  ctx.lineWidth = 6; ctx.strokeStyle = color; ctx.stroke();
  text(ctx, value, x, y - 4, 21, '#ffffff', 'center', 900);
  text(ctx, label, x, y + 18, 10, '#bcd3ff', 'center', 700);
}
function drawMinimap(ctx, g, x, y, w, h) {
  panel(ctx, x, y, w, h, 12, 'rgba(8,20,44,0.8)', 'rgba(255,255,255,0.35)');
  text(ctx, 'ROUTE MAP', x + 12, y + 16, 12, '#bcd3ff', 'left', 800);
  const total = g.world.length + 400;
  const mx = z => x + 14 + (z / total) * (w - 28);
  const my = wx => y + h / 2 + clamp(wx, -260, 260) / 260 * (h / 2 - 22);
  ctx.strokeStyle = 'rgba(255,210,63,0.7)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.moveTo(mx(0), my(0));
  for (const r of g.world.rings) ctx.lineTo(mx(r.z), my(r.x));
  ctx.lineTo(mx(g.world.runway.z), my(0)); ctx.stroke(); ctx.setLineDash([]);
  for (const isl of g.world.islands) {
    if (Math.abs(isl.x) > 700) continue;
    ctx.beginPath(); ctx.ellipse(mx(isl.z), my(isl.x * 0.4), 7, 4, 0, 0, 7); ctx.fillStyle = '#2e9e5b'; ctx.fill();
  }
  for (const r of g.world.rings) {
    ctx.beginPath(); ctx.arc(mx(r.z), my(r.x), 4, 0, 7);
    ctx.fillStyle = r.done ? '#2ee59d' : r.missed ? '#ff4757' : '#ffd23f'; ctx.fill();
  }
  for (const p of g.world.pads) {
    ctx.fillStyle = p.done ? '#2ee59d' : '#ff9e57';
    ctx.fillRect(mx(p.z) - 3, my(p.x) - 3, 7, 7);
  }
  text(ctx, '✈', mx(g.world.runway.z), my(0), 15, '#ffffff', 'center', 900);
  const px2 = mx(clamp(g.pz, 0, total)), py2 = my(g.px);
  ctx.beginPath(); ctx.arc(px2, py2, 7, 0, 7); ctx.fillStyle = '#00e5ff'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
}
export function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
export function vignette(ctx, g) {
  const grad = ctx.createRadialGradient(g.W / 2, g.H / 2, g.H * 0.42, g.W / 2, g.H / 2, g.H * 0.95);
  grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(4,6,20,0.42)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, g.W, g.H);
  if (g.flash > 0) { ctx.fillStyle = `rgba(255,71,87,${g.flash * 0.35})`; ctx.fillRect(0, 0, g.W, g.H); }
}
