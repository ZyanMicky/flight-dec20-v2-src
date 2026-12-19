// Ember Skies Courier — data: 15 routes, 8 planes, 4 modes. Every number
// shown on the cover is counted from these tables, so the title never lies.
export const GAME_TITLE = 'EMBER SKIES COURIER';
export const GAME_TAGLINE = 'Golden-hour cargo runs over the Ember Isles';

export const PLANES = [
  { id: 'sparrow', name: 'Sparrow Mk.I', kind: 'prop', speed: 1.0, agility: 1.0, hull: 100, fuel: 100, cargo: 6, unlock: 0, body: '#e8490f', trim: '#ffd23f', wing: '#b92f06', note: 'Trusty starter courier' },
  { id: 'kestrel', name: 'Kestrel Racer', kind: 'prop', speed: 1.22, agility: 1.25, hull: 80, fuel: 85, cargo: 4, unlock: 1500, body: '#0f7ae8', trim: '#ffffff', wing: '#0a4f96', note: 'Fast, twitchy, fragile' },
  { id: 'pelican', name: 'Pelican Hauler', kind: 'prop', speed: 0.88, agility: 0.82, hull: 150, fuel: 140, cargo: 12, unlock: 4000, body: '#f2a007', trim: '#123c2b', wing: '#b96f04', note: 'Twelve crates, huge tank' },
  { id: 'viper', name: 'Viper Jet', kind: 'jet', speed: 1.45, agility: 1.35, hull: 90, fuel: 95, cargo: 5, unlock: 9000, body: '#7b2ff7', trim: '#00e5ff', wing: '#471a91', note: 'Twin afterburner trails' },
  { id: 'albatross', name: 'Albatross X', kind: 'prop', speed: 1.05, agility: 1.1, hull: 120, fuel: 170, cargo: 8, unlock: 16000, body: '#e8f4f8', trim: '#e8490f', wing: '#9fc6d8', note: 'Endurance glider-courier' },
  { id: 'falcon', name: 'Falcon Strike', kind: 'jet', speed: 1.6, agility: 1.5, hull: 110, fuel: 110, cargo: 6, unlock: 26000, body: '#1c2733', trim: '#ffcf3f', wing: '#0d141c', note: 'Storm-runner interceptor' },
  { id: 'phoenix', name: 'Phoenix GT', kind: 'jet', speed: 1.75, agility: 1.6, hull: 130, fuel: 130, cargo: 8, unlock: 42000, body: '#ff2e63', trim: '#ffe45e', wing: '#a30f3d', note: 'Golden-hour legend' },
  { id: 'aurora', name: 'Aurora Prime', kind: 'jet', speed: 1.9, agility: 1.8, hull: 160, fuel: 180, cargo: 10, unlock: 65000, body: '#08d9a0', trim: '#eafff8', wing: '#04785c', note: 'The final courier' },
];

const R = (name, from, to, rings, cargo, weather, diff, reward) =>
  ({ name, from, to, rings, cargo, weather, diff, reward });
export const ROUTES = [
  R('First Light Run', 'Ember Port', 'Palm Cay', 8, 2, 'sunset', 1, 800),
  R('Harbour Hops', 'Palm Cay', 'Gull Rock', 10, 3, 'sunset', 1, 1100),
  R('Lantern Channel', 'Gull Rock', 'Lantern Bay', 11, 3, 'dusk', 2, 1500),
  R('Volcano Post', 'Lantern Bay', 'Cinder Isle', 12, 4, 'sunset', 2, 2100),
  R('Reef Runner', 'Cinder Isle', 'Coral Town', 12, 4, 'dawn', 2, 2600),
  R('Tower Alley', 'Coral Town', 'Signal Spire', 14, 4, 'dusk', 3, 3400),
  R('Birdsong Pass', 'Signal Spire', 'Feather Falls', 14, 5, 'dawn', 3, 4200),
  R('Night Mail', 'Feather Falls', 'Moon Harbour', 15, 5, 'night', 3, 5200),
  R('Squall Line', 'Moon Harbour', 'Tempest Dock', 15, 5, 'storm', 4, 6500),
  R('Golden Gauntlet', 'Tempest Dock', 'Aurum City', 16, 6, 'sunset', 4, 8000),
  R('Ember Archipelago', 'Aurum City', 'Ember Port', 17, 6, 'dusk', 4, 9800),
  R('Midnight Express', 'Ember Port', 'Starfall Bay', 18, 6, 'night', 5, 12000),
  R('Cyclone Courier', 'Starfall Bay', 'Howling Reef', 18, 7, 'storm', 5, 15000),
  R('Solar Sprint', 'Howling Reef', 'Dawnspire', 20, 7, 'dawn', 5, 19000),
  R('The Ember Crown', 'Dawnspire', 'Ember Port', 22, 8, 'sunset', 6, 26000),
];

export const MODES = [
  { id: 'campaign', name: 'Campaign', icon: '★', desc: 'Fly all 15 routes in order, unlock planes', timeBonus: 0, hazard: 1, cargoMul: 1 },
  { id: 'trial', name: 'Time Trial', icon: '◷', desc: 'Beat the clock through every ring', timeBonus: 0, hazard: 0.7, cargoMul: 1 },
  { id: 'cargo', name: 'Cargo Rush', icon: '▣', desc: 'Double cargo targets, double pay', timeBonus: 20, hazard: 1, cargoMul: 2 },
  { id: 'storm', name: 'Storm Survival', icon: '⚡', desc: 'Endless storm — survive, score, repeat', timeBonus: 0, hazard: 2.2, cargoMul: 1 },
];

export const CHECKLIST = [
  '✓ Chase view over island terrain',
  '✓ Target rings + runway ahead',
  '✓ Altitude · speed · heading HUD',
  '✓ Cargo drops on harbour targets',
  '✓ Fuel + hull decisions every sortie',
  '✓ Storms, birds & towers to dodge',
];

export const WEATHERS = {
  sunset: { skyTop: '#2b1055', skyMid: '#93336b', skyLow: '#ff7b39', sun: '#ffd23f', sea: '#173a6e', seaHi: '#ff9e57', fog: 'rgba(255,123,57,', dark: 0 },
  dawn: { skyTop: '#274690', skyMid: '#7f7fd5', skyLow: '#ffb7a5', sun: '#fff3b0', sea: '#1d4e6e', seaHi: '#ffd9a0', fog: 'rgba(255,183,165,', dark: 0 },
  dusk: { skyTop: '#160a33', skyMid: '#5b2a86', skyLow: '#e85d75', sun: '#ff8c69', sea: '#12294f', seaHi: '#e85d75', fog: 'rgba(232,93,117,', dark: 0.25 },
  night: { skyTop: '#050816', skyMid: '#101d42', skyLow: '#274690', sun: '#f4f6ff', sea: '#081a33', seaHi: '#7fb2ff', fog: 'rgba(80,120,220,', dark: 0.55 },
  storm: { skyTop: '#0d1526', skyMid: '#24344d', skyLow: '#4a6076', sun: '#cfe3ff', sea: '#0d2b3d', seaHi: '#9fd8e8', fog: 'rgba(140,170,200,', dark: 0.45 },
};

export function routeTimeLimit(route, mode) {
  const base = 30 + route.rings * 3.4 + route.cargo * 4.5;
  return mode.id === 'trial' ? Math.round(base * 0.72) : base + mode.timeBonus;
}
export function planeById(id) { return PLANES.find(p => p.id === id) || PLANES[0]; }
export function modeById(id) { return MODES.find(m => m.id === id) || MODES[0]; }
