// Ember Skies Courier — cover, hangar (plane / route / mode select), pause
// and results screens. The cover is screenshot 1: big title, literal feature
// checklist, counted chips and a huge Play button over the sunset lane.
import { PLANES, ROUTES, MODES, CHECKLIST, GAME_TITLE, GAME_TAGLINE } from './config.js';
import { panel, text, drawPlane, fmtTime } from './render.js';
import { clamp } from './world.js';

export function button(ctx, x, y, w, h, label, hot, color = '#ff7b39') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, hot ? '#ffb347' : color); grad.addColorStop(1, hot ? '#ff7b39' : '#d94f04');
  ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, Math.min(30, h * 0.44), '#ffffff', 'center', 900);
  ctx.restore();
  return { x, y, w, h };
}
export function hit(btn, mx, my) { return btn && mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h; }

export function drawCover(ctx, g) {
  const { W, H } = g;
  // Title block, top-left, with counted chips under it.
  panel(ctx, 34, 30, 742, 196, 22, 'rgba(12,10,40,0.66)', 'rgba(255,210,63,0.75)');
  text(ctx, '✈ ' + GAME_TITLE, 60, 78, 46, '#ffd23f', 'left', 900);
  text(ctx, GAME_TAGLINE, 62, 120, 22, '#ffffff', 'left', 700);
  const chips = [
    [ROUTES.length + ' ROUTES', '#ffd23f'], [PLANES.length + ' PLANES', '#00e5ff'],
    [MODES.length + ' MODES', '#2ee59d'], ['RINGS + CARGO', '#ff9e57'],
  ];
  chips.forEach(([label, color], i) => {
    const x = 60 + i * 178;
    panel(ctx, x, 148, 166, 52, 13, 'rgba(255,255,255,0.1)', color);
    text(ctx, label, x + 83, 174, 19, color, 'center', 900);
  });
  // Literal checklist panel — what the game shows, in words.
  panel(ctx, 34, 246, 430, 252, 20, 'rgba(10,14,34,0.8)', 'rgba(255,255,255,0.4)');
  text(ctx, 'EVERY SORTIE HAS:', 58, 276, 19, '#ffd23f', 'left', 900);
  CHECKLIST.forEach((line, i) => text(ctx, line, 58, 312 + i * 31, 19, '#ffffff', 'left', 700));
  // Mode cards along the bottom.
  MODES.forEach((mode, i) => {
    const x = 34 + i * 252, y = H - 148;
    const sel = g.mode.id === mode.id;
    panel(ctx, x, y, 238, 104, 16, sel ? 'rgba(255,123,57,0.9)' : 'rgba(10,14,34,0.82)', sel ? '#ffd23f' : 'rgba(255,255,255,0.4)');
    text(ctx, mode.icon + ' ' + mode.name.toUpperCase(), x + 119, y + 28, 20, '#ffffff', 'center', 900);
    wrapText(ctx, mode.desc, x + 119, y + 62, 210, 15, sel ? '#fff7e6' : '#bcd3ff');
    g.ui['mode:' + mode.id] = { x, y, w: 238, h: 104 };
  });
  // Play + hangar buttons, right side above the plane's wing.
  g.ui.play = button(ctx, W - 356, 250, 322, 82, '▶  FLY NOW', g.hover === 'play');
  g.ui.hangar = button(ctx, W - 356, 348, 322, 62, '✈ HANGAR · ' + g.plane.name.toUpperCase(), g.hover === 'hangar', '#274690');
  panel(ctx, W - 356, 426, 322, 72, 14, 'rgba(10,14,34,0.8)', 'rgba(255,255,255,0.35)');
  text(ctx, 'Route ' + (g.routeIndex + 1) + ': ' + ROUTES[g.routeIndex].name, W - 195, 448, 18, '#ffffff', 'center', 800);
  text(ctx, ROUTES[g.routeIndex].from + ' → ' + ROUTES[g.routeIndex].to + ' · best ' + g.best, W - 195, 476, 15, '#bcd3ff', 'center', 700);
  text(ctx, 'WASD / arrows fly · R/F throttle · SPACE drop cargo · P pause', W / 2, H - 22, 16, '#ffffff', 'center', 700);
}

export function wrapText(ctx, str, cx, y, maxW, size, color) {
  ctx.font = `700 ${size}px "Trebuchet MS", Verdana, sans-serif`;
  const words = str.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      text(ctx, line.trim(), cx, yy, size, color, 'center', 700); line = ''; yy += size + 5;
    }
    line += word + ' ';
  }
  if (line.trim()) text(ctx, line.trim(), cx, yy, size, color, 'center', 700);
}

export function drawHangar(ctx, g) {
  const { W, H } = g;
  ctx.fillStyle = 'rgba(6,8,26,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 30, 24, W - 60, 76, 18, 'rgba(12,10,40,0.88)', 'rgba(255,210,63,0.8)');
  text(ctx, '✈ HANGAR — PICK YOUR COURIER', 58, 52, 34, '#ffd23f', 'left', 900);
  text(ctx, 'Lifetime score ' + g.lifetime + ' unlocks faster planes · click a plane, a route and a mode', 58, 84, 17, '#bcd3ff', 'left', 700);
  text(ctx, 'BEST ' + g.best, W - 58, 62, 24, '#ffffff', 'right', 900);
  // Eight plane cards, two rows of four, each with its own mini aircraft.
  PLANES.forEach((plane, i) => {
    const x = 30 + (i % 4) * 312, y = 116 + (i / 4 | 0) * 196;
    const unlocked = g.lifetime >= plane.unlock || g.shot;
    const sel = g.plane.id === plane.id;
    panel(ctx, x, y, 298, 182, 16, sel ? 'rgba(255,123,57,0.92)' : 'rgba(10,14,34,0.86)', sel ? '#ffd23f' : 'rgba(255,255,255,0.35)');
    const saveRoll = g.roll, saveT = g.t; g.roll = Math.sin(i * 2.1) * 0.22; g.t = 2 + i;
    drawPlane(ctx, g, x + 149, y + 62, 0.42, plane);
    g.roll = saveRoll; g.t = saveT;
    text(ctx, (unlocked ? '' : '🔒 ') + plane.name.toUpperCase(), x + 149, y + 122, 19, '#ffffff', 'center', 900);
    text(ctx, plane.note, x + 149, y + 144, 14, sel ? '#fff7e6' : '#bcd3ff', 'center', 700);
    text(ctx, unlocked
      ? `SPD ${plane.speed.toFixed(2)} · HULL ${plane.hull} · CARGO ${plane.cargo}`
      : 'Unlock at ' + plane.unlock.toLocaleString() + ' pts',
      x + 149, y + 166, 14, unlocked ? '#ffd23f' : '#ff9e57', 'center', 800);
    g.ui['plane:' + plane.id] = { x, y, w: 298, h: 182 };
  });
  // Route strip: 15 routes as numbered pills with weather + difficulty.
  const ry = 522;
  panel(ctx, 30, ry, W - 60, 108, 16, 'rgba(10,14,34,0.86)', 'rgba(255,255,255,0.35)');
  text(ctx, ROUTES.length + ' ROUTES — ' + ROUTES[g.routeIndex].name + ': ' + ROUTES[g.routeIndex].from + ' → ' + ROUTES[g.routeIndex].to +
    ' · ' + ROUTES[g.routeIndex].rings + ' rings · ' + ROUTES[g.routeIndex].cargo + ' cargo · ' + ROUTES[g.routeIndex].weather,
    54, ry + 24, 18, '#ffd23f', 'left', 900);
  ROUTES.forEach((route, i) => {
    const x = 48 + i * 80, y = ry + 48;
    const sel = i === g.routeIndex;
    panel(ctx, x, y, 70, 44, 11, sel ? '#ff7b39' : 'rgba(255,255,255,0.1)', sel ? '#ffd23f' : 'rgba(255,255,255,0.3)');
    text(ctx, String(i + 1), x + 35, y + 15, 18, '#ffffff', 'center', 900);
    text(ctx, '★'.repeat(Math.min(3, route.diff)) + (route.weather === 'storm' ? '⚡' : route.weather === 'night' ? '☾' : '☀'),
      x + 35, y + 34, 12, sel ? '#fff7e6' : '#bcd3ff', 'center', 700);
    g.ui['route:' + i] = { x, y, w: 70, h: 44 };
  });
  g.ui.back = button(ctx, 30, H - 74, 186, 56, '← COVER', g.hover === 'back', '#274690');
  MODES.forEach((mode, i) => {
    const x = 230 + i * 178;
    const sel = g.mode.id === mode.id;
    panel(ctx, x, H - 74, 166, 56, 14, sel ? 'rgba(255,123,57,0.92)' : 'rgba(10,14,34,0.86)', sel ? '#ffd23f' : 'rgba(255,255,255,0.35)');
    text(ctx, mode.icon + ' ' + mode.name.toUpperCase(), x + 83, H - 46, 15, '#ffffff', 'center', 900);
    g.ui['mode:' + mode.id] = { x, y: H - 74, w: 166, h: 56 };
  });
  g.ui.play = button(ctx, W - 300, H - 74, 270, 56, '▶ FLY ROUTE ' + (g.routeIndex + 1), g.hover === 'play');
}

export function drawPause(ctx, g) {
  const { W, H } = g;
  ctx.fillStyle = 'rgba(6,8,26,0.62)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 300, H / 2 - 210, 600, 420, 24, 'rgba(12,10,40,0.94)', 'rgba(255,210,63,0.8)');
  text(ctx, '⏸ PAUSED', W / 2, H / 2 - 150, 48, '#ffd23f', 'center', 900);
  const lines = [
    'A/D or ←/→ — bank & turn', 'W/S or ↑/↓ — climb & dive',
    'R/F — throttle up / down', 'SPACE — drop cargo on a pad',
    'SHIFT — boost · P — pause · M — mute',
    'Thread rings, drop cargo, land on the runway.',
    'Watch fuel and hull — storms and towers bite.',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, H / 2 - 88 + i * 34, 20, '#ffffff', 'center', 700));
  g.ui.resume = button(ctx, W / 2 - 260, H / 2 + 122, 250, 62, '▶ RESUME', g.hover === 'resume');
  g.ui.quit = button(ctx, W / 2 + 10, H / 2 + 122, 250, 62, '✈ COVER', g.hover === 'quit', '#274690');
}

export function drawEnd(ctx, g) {
  const { W, H } = g;
  ctx.fillStyle = 'rgba(6,8,26,0.45)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 360, 92, 720, 470, 26, 'rgba(12,10,40,0.92)', g.won ? 'rgba(46,229,157,0.9)' : 'rgba(255,71,87,0.9)');
  text(ctx, g.won ? '🏆 ROUTE COMPLETE!' : '💥 SORTIE LOST', W / 2, 152, 50, g.won ? '#2ee59d' : '#ff8fa3', 'center', 900);
  text(ctx, g.endReason, W / 2, 196, 21, '#ffffff', 'center', 700);
  const rows = [
    ['◎ Rings threaded', g.ringsDone + ' / ' + g.world.ringCount],
    ['▣ Cargo delivered', g.cargoDone + ' / ' + g.world.cargoCount],
    ['♥ Hull remaining', Math.max(0, Math.round(g.hull)) + ' / ' + g.plane.hull],
    ['⛽ Fuel remaining', Math.max(0, Math.round(g.fuel)) + ' / ' + g.plane.fuel],
    ['◷ Time', fmtTime(g.elapsed) + '  ·  ' + g.mode.name],
    ['★ SCORE', String(g.score)],
    ['Lifetime / best', g.lifetime + ' / ' + g.best],
  ];
  rows.forEach(([label, value], i) => {
    const y = 244 + i * 40;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.roundRect(W / 2 - 320, y - 18, 640, 36, 9); ctx.fill(); }
    text(ctx, label, W / 2 - 300, y, 20, '#bcd3ff', 'left', 700);
    text(ctx, value, W / 2 + 300, y, 21, i === 5 ? '#ffd23f' : '#ffffff', 'right', 900);
  });
  const nextLabel = g.won && g.routeIndex < ROUTES.length - 1 ? '▶ NEXT ROUTE ' + (g.routeIndex + 2) : '↻ FLY AGAIN';
  g.ui.next = button(ctx, W / 2 - 340, H - 122, 330, 68, nextLabel, g.hover === 'next');
  g.ui.quit = button(ctx, W / 2 + 10, H - 122, 330, 68, '✈ HANGAR', g.hover === 'quit', '#274690');
}
export { clamp };
