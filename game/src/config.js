// Moonjar Cove — species, tides, bait and shop tables.
// The one systemic hook: the tide clock. Every tide window (EBB, FLOW,
// FLOOD, SLACK) brings a different set of fish to the cove, so *when* you
// cast matters as much as where. The tide chart in the log panel always
// shows which species are biting right now.

export const W = 1280;
export const H = 720;
export const SCENE_W = 884;          // water scene; the log panel takes the rest
export const SURFACE_Y = 296;        // waterline
export const FLOOR_Y = 676;          // cove floor
export const PIER_X = 168;           // fisher stands here
export const CAST_MIN_X = 300;
export const CAST_MAX_X = 852;
export const GOAL_COINS = 420;       // mend the lantern boat in 3 days
export const DAYS = 3;
export const CASTS_PER_DAY = 12;
export const TIDE_SECONDS = 40;      // one tide window

export const TIDES = [
  { key: 'EBB',   label: 'EBB TIDE',   note: 'shallows crowd with small fish', sky: ['#ffd9a0', '#ff9e7a'], sun: 0.30 },
  { key: 'FLOW',  label: 'FLOW TIDE',  note: 'bream and trout ride the current in', sky: ['#bfe8ff', '#7ec8e8'], sun: 0.55 },
  { key: 'FLOOD', label: 'FLOOD TIDE', note: 'deep water — the lantern koi rises', sky: ['#5a6bb8', '#2c3a72'], sun: 0.82 },
  { key: 'SLACK', label: 'SLACK TIDE', note: 'still water, slow giants drift up', sky: ['#f7c8d8', '#e88bb0'], sun: 0.68 },
];

// depth: 0 = just under the surface, 1 = on the floor. fight: reel stamina.
export const SPECIES = [
  { id: 'minnow', name: 'Ribbon Minnow', tides: ['EBB'],            depth: 0.18, size: 34,  kg: [0.1, 0.4], coins: 6,   fight: 0.35, body: '#f2c14e', fin: '#e07b39', pattern: 'stripe' },
  { id: 'perch',  name: 'Pebble Perch',  tides: ['EBB', 'FLOW'],    depth: 0.38, size: 46,  kg: [0.4, 1.1], coins: 11,  fight: 0.55, body: '#8fc97f', fin: '#4e8f57', pattern: 'bars' },
  { id: 'bream',  name: 'Copper Bream',  tides: ['FLOW'],           depth: 0.50, size: 58,  kg: [0.9, 2.2], coins: 19,  fight: 0.8,  body: '#e08a4c', fin: '#b85c2e', pattern: 'scales' },
  { id: 'trout',  name: 'Coral Trout',   tides: ['FLOW', 'FLOOD'],  depth: 0.42, size: 62,  kg: [1.2, 2.8], coins: 26,  fight: 1.05, body: '#ef7d9b', fin: '#c74e74', pattern: 'spots' },
  { id: 'eel',    name: 'Velvet Eel',    tides: ['FLOOD', 'SLACK'], depth: 0.78, size: 84,  kg: [1.6, 3.6], coins: 34,  fight: 1.25, body: '#5b4b9e', fin: '#8a76d6', pattern: 'eel' },
  { id: 'cat',    name: 'Moon Catfish',  tides: ['SLACK'],          depth: 0.86, size: 78,  kg: [2.4, 5.2], coins: 44,  fight: 1.45, body: '#7d9bb3', fin: '#4c6a82', pattern: 'whiskers' },
  { id: 'squid',  name: 'Glass Squid',   tides: ['FLOOD'],          depth: 0.62, size: 56,  kg: [0.8, 1.9], coins: 38,  fight: 1.1,  body: '#bfe9f2', fin: '#7fc4d8', pattern: 'squid' },
  { id: 'koi',    name: 'Lantern Koi',   tides: ['FLOOD'],          depth: 0.30, size: 92,  kg: [3.0, 6.5], coins: 95,  fight: 1.8,  body: '#ffb43a', fin: '#ff7847', pattern: 'glow', rare: true },
  { id: 'puffer', name: 'Star Puffer',   tides: ['EBB', 'SLACK'],   depth: 0.55, size: 50,  kg: [0.6, 1.4], coins: 22,  fight: 0.7,  body: '#f7e07a', fin: '#d9a83c', pattern: 'puffer' },
];

export const BAITS = [
  { id: 'worm',   name: 'Garden Worm', cost: 0,  note: 'free · honest fish',        luck: 0,    rareBoost: 0 },
  { id: 'shrimp', name: 'Brine Shrimp', cost: 8, note: '8c · bigger fish bite',     luck: 0.35, rareBoost: 0.04 },
  { id: 'glow',   name: 'Glow Lure',   cost: 18, note: '18c · rare fish notice it', luck: 0.2,  rareBoost: 0.22 },
];

export const UPGRADES = [
  { id: 'rod',    name: 'Sturdy Rod',   cost: 60, note: 'reel +35%',        max: 3 },
  { id: 'line',   name: 'Braided Line', cost: 55, note: 'forgiving',  max: 3 },
  { id: 'basket', name: 'Deep Basket',  cost: 70, note: '+3 casts/day',    max: 2 },
];

export function speciesForTide(tideKey) {
  return SPECIES.filter((s) => s.tides.includes(tideKey));
}
