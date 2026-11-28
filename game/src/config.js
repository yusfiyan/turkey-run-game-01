// Gobble Dash — tuning and palette. One place for every number the world,
// the farmer and the renderer share, so a balance tweak never needs a hunt.
export const FIELD = { width: 1280, height: 720, groundY: 620 };
export const STEP = 1 / 60;
export const BEST_KEY = 'gobble-dash-best';

export const TURKEY = {
  width: 64,
  height: 58,
  homeX: 320,
  minX: 90,
  maxX: 980,
  runAccel: 2600,
  maxRun: 420,
  jumpVelocity: -900,
  gravity: 1700,
  dashSpeed: 900,
  dashTime: 0.22,
  dashCooldown: 1.1,
  invulnerable: 2.0,
};

export const FARMER = {
  width: 58,
  height: 92,
  baseSpeed: 252,
  catchup: 0.55,
  grabRange: 46,
  throwRange: 470,
  throwInterval: 3.4,
  searchSpeed: 55,
};

export const WORLD = {
  escapeDistance: 900,
  stageLength: 300,
  baseScroll: 205,
  runBonus: 150,
  slowPenalty: 125,
  minScroll: 55,
  cornScore: 50,
  featherScore: 150,
  meterScore: 1,
  dodgeScore: 10,
  maxLives: 3,
};

export const SPAWN = {
  obstacleEvery: [1.5, 1.35, 1.2],
  obstacleJitter: 0.35,
  cornEvery: 1.7,
  cornJitter: 0.8,
  hayEvery: 7.5,
  pieChance: 0.16,
  featherChance: 0.1,
};

export const PALETTE = {
  backdrop: '#2b1a12',
  skyTop: '#ffd98a',
  skyMid: '#f7b45c',
  skyLow: '#ef8f4c',
  sun: '#fff3c4',
  cloud: '#fff6e0',
  hillFar: '#a8814f',
  hillNear: '#7d9b4e',
  grass: '#6f9a44',
  dirt: '#8a5a33',
  dirtDark: '#6e4525',
  fence: '#7a4a21',
  barn: '#a63a2e',
  barnRoof: '#6e2a22',
  house: '#e8dcc0',
  houseRoof: '#8a4a2e',
  oven: '#3d3d46',
  ovenHot: '#ff7a2a',
  fire: '#ffb02a',
  hay: '#e0b64f',
  hayDark: '#b98f2e',
  turkey: '#7a4a21',
  turkeyDark: '#5a3413',
  tailA: '#c96a1e',
  tailB: '#e8a33d',
  tailC: '#8a5a2b',
  head: '#d9d9d9',
  beak: '#e8a33d',
  wattle: '#c0392b',
  leg: '#e8a33d',
  farmerShirt: '#c94f3d',
  farmerOveralls: '#3a5a8a',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9b45b',
  farmerBeard: '#f0e6d2',
  knife: '#dfe6ee',
  knifeEdge: '#ffffff',
  knifeHandle: '#4a2c14',
  corn: '#ffd23d',
  cornLeaf: '#4e8a2f',
  pie: '#c96a1e',
  text: '#fff6e0',
  textDark: '#2b1a12',
  muted: '#f2d8a8',
  panel: 'rgba(43, 26, 18, 0.88)',
  panelEdge: '#e8a33d',
  danger: '#e23b2e',
  good: '#7fc94f',
  hudBar: 'rgba(43, 26, 18, 0.55)',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const STAGE_NAMES = ['1 · THE FARMYARD', '2 · THE BARN', '3 · THE KITCHEN'];
export const STAGE_HINTS = [
  'Run! Farmer Jed is after you — jump the fences!',
  'Hide in the haystacks when he gets close!',
  'The oven is lit! Dodge the knives and reach the woods!',
];
