// Ember Skies Courier — seeded world generation: islands, harbour towns,
// towers, rings, cargo targets, birds and storm cells along a route.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const ISLAND_NAMES = ['Palm Cay', 'Gull Rock', 'Lantern Bay', 'Cinder Isle', 'Coral Town',
  'Signal Spire', 'Feather Falls', 'Moon Harbour', 'Tempest Dock', 'Aurum City',
  'Starfall Bay', 'Howling Reef', 'Dawnspire', 'Ember Port', 'Turtle Cove', 'Mistral Point'];

// Build one sortie: a straight courier lane (z grows forward) dressed with
// islands on both sides, sequential rings, cargo pads, hazards and a runway.
export function buildWorld(route, mode, seed) {
  const rng = makeRng(seed ^ hashSeed(route.name + mode.id));
  const ringCount = mode.id === 'storm' ? 30 : route.rings;
  const cargoCount = Math.min(14, route.cargo * mode.cargoMul + (mode.id === 'storm' ? 4 : 0));
  const length = 900 + ringCount * 420;
  const rings = [], pads = [], islands = [], towers = [], birds = [], storms = [], clouds = [];

  let rx = 0, ry = 120;
  for (let i = 0; i < ringCount; i++) {
    rx = clamp(rx + (rng() - 0.5) * 190, -170, 170);
    ry = clamp(ry + (rng() - 0.5) * 95, 55, 215);
    rings.push({ z: 700 + i * 420, x: rx, y: ry, r: 46 - Math.min(14, route.diff * 2), done: false, missed: false });
  }
  for (let i = 0; i < cargoCount; i++) {
    const z = 950 + (length - 1400) * (i + 0.5) / cargoCount + (rng() - 0.5) * 160;
    const side = i % 2 === 0 ? 1 : -1;
    pads.push({ z, x: side * (95 + rng() * 130), done: false, name: ISLAND_NAMES[(i * 3 + route.diff) % ISLAND_NAMES.length] });
  }
  for (let z = 150; z < length + 900; z += 260 + rng() * 240) {
    const side = rng() < 0.5 ? -1 : 1;
    islands.push({
      z, x: side * (260 + rng() * 520), w: 240 + rng() * 420, h: 40 + rng() * 95,
      town: rng() < 0.72, palms: 3 + (rng() * 7 | 0), seed: rng() * 999,
      name: ISLAND_NAMES[(rng() * ISLAND_NAMES.length) | 0],
    });
    if (rng() < 0.55) islands.push({
      z: z + 140, x: -side * (330 + rng() * 560), w: 200 + rng() * 380, h: 34 + rng() * 80,
      town: rng() < 0.6, palms: 2 + (rng() * 6 | 0), seed: rng() * 999, name: '',
    });
  }
  const hazardN = Math.round((6 + route.diff * 3) * mode.hazard);
  for (let i = 0; i < hazardN; i++) {
    towers.push({ z: 800 + rng() * (length - 900), x: (rng() - 0.5) * 380, h: 90 + rng() * 130, hit: false });
  }
  for (let i = 0; i < hazardN + 4; i++) {
    birds.push({ z: 600 + rng() * (length - 700), x: (rng() - 0.5) * 340, y: 70 + rng() * 160, phase: rng() * 9, hit: false, n: 3 + (rng() * 4 | 0) });
  }
  const stormN = route.weather === 'storm' || mode.id === 'storm' ? 7 : route.diff >= 4 ? 3 : 1;
  for (let i = 0; i < stormN; i++) {
    storms.push({ z: 900 + rng() * (length - 1100), x: (rng() - 0.5) * 300, y: 120 + rng() * 110, r: 95 + rng() * 70, seed: rng() * 99 });
  }
  for (let i = 0; i < 46; i++) {
    clouds.push({ z: rng() * (length + 600), x: (rng() - 0.5) * 1500, y: 230 + rng() * 260, s: 0.7 + rng() * 1.8, seed: rng() * 99 });
  }
  // Destination: a lit runway on a big island at the end of the lane.
  const runway = { z: length + 260, x: 0, name: route.to };
  islands.push({ z: runway.z + 120, x: 0, w: 760, h: 62, town: true, palms: 12, seed: 7, name: route.to });
  return { rings, pads, islands, towers, birds, storms, clouds, runway, length, ringCount, cargoCount };
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
