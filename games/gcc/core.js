// Gateway City Crime — shared state, constants, input, helpers
import * as THREE from 'three';
export { THREE };

export const P = 80;            // block pitch (m)
export const ROAD = 14;         // road width
export const RIVER = [170, 290];// river x span
export const BRIDGES = [-160, 240];
export const XR = [-11, 8], ZR = [-8, 8]; // road index ranges

export const G = {
  t: 0, dt: 0, timeScale: 1, paused: true, started: false,
  scene: null, camera: null, renderer: null,
  player: null, cars: [], peds: [], cops: [],
  colliders: null, mission: null, admin: false,
  clock: 8 * 60, // in-game minutes
  rain: 0, rainTarget: 0,
  settings: { quality: 'high', music: 0.6, sfx: 0.8, speech: 0.9, subs: true, reduceMotion: false, sens: 1 },
  save: null,
};

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const pick = a => a[(Math.random() * a.length) | 0];
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
export const dist2 = (ax, az, bx, bz) => (ax - bx) ** 2 + (az - bz) ** 2;

export function region(x, z) {
  if (x > RIVER[1]) return x > 470 ? 'belleville' : 'metro';
  if (x >= RIVER[0]) return 'river';
  if (x <= -620) return 'airport';
  if (z <= -260) return 'north';
  if (x <= -260) return 'westend';
  if (z >= 200) return 'southside';
  return 'downtown';
}
export const REGION_NAME = { metro: 'Metro East', belleville: 'Belleville', downtown: 'Downtown Gateway', southside: 'Southside', westend: 'West End', north: 'North County', airport: 'Airport District', river: 'Mississippi River' };

export const roadX = i => i * P, roadZ = j => j * P;
export const vRoadExists = i => { const x = i * P; return !(x + ROAD / 2 > RIVER[0] && x - ROAD / 2 < RIVER[1]); };
export const hSegExists = (i, j) => { // horizontal segment from road i to i+1 at row j
  const x0 = i * P, x1 = (i + 1) * P;
  const crossesRiver = x1 > RIVER[0] && x0 < RIVER[1];
  return !crossesRiver || BRIDGES.includes(j * P);
};

// Named places. Block (i,j) spans [iP,(i+1)P] x [jP,(j+1)P]; marker sits on the block's south edge sidewalk.
export const POI = {
  ryanApt:   { b: [6, 1],  name: "Ryan's Apartment", icon: '🏠', sign: 'MAPLE COURT APTS' },
  coffee:    { b: [5, 1],  name: 'Eastbank Coffee', icon: '☕', sign: 'EASTBANK COFFEE' },
  grocery:   { b: [7, 2],  name: 'Corner Basket Grocery', icon: '🛒', sign: 'CORNER BASKET' },
  diner:     { b: [5, -1], name: 'Lakeside Diner', icon: '🍳', sign: 'LAKESIDE DINER' },
  delvin:    { b: [7, 4],  name: 'Delvin Home', icon: '🏡', sign: '' },
  parts:     { b: [6, 3],  name: 'Metro Auto Parts', icon: '🔧', sign: 'METRO AUTO PARTS' },
  riverline: { b: [4, -2], name: 'Riverline Garage', icon: '🛠', sign: 'RIVERLINE GARAGE' },
  overlook:  { b: [4, 3],  name: 'Eastbank Overlook', icon: '🌉', sign: '' },
  towyard:   { b: [-1, 5], name: 'Schatterbrand Towing', icon: '🚛', sign: 'SCHATTERBRAND TOWING' },
  southgate: { b: [1, 5],  name: 'Southgate Diner', icon: '🍔', sign: 'SOUTHGATE DINER' },
  pool:      { b: [0, 4],  name: 'Three Rails Pool Hall', icon: '🎱', sign: 'THREE RAILS' },
  meet:      { b: [-2, 6], name: 'Manchester Car Meet', icon: '🏁', sign: '' },
  arcade:    { b: [-2, 4], name: 'The Switchback Arcade', icon: '🕹', sign: 'SWITCHBACK ARCADE' },
  villa:     { b: [-1, -1],name: 'Villa Lucca', icon: '🍝', sign: 'VILLA LUCCA' },
  civic:     { b: [0, 0],  name: 'Civic Plaza', icon: '🏛', sign: '' },
  harbor:    { b: [1, -2], name: 'Harborstone Tower', icon: '🏢', sign: 'HARBORSTONE' },
  studio:    { b: [-2, 1], name: 'RiverBeat Studio', icon: '📻', sign: 'RIVERBEAT 98.3' },
  hotel:     { b: [-3, -2],name: 'Bridgeview Hotel', icon: '🏨', sign: 'BRIDGEVIEW HOTEL' },
  lotA:      { b: [0, 1],  name: 'Civic Garage Lot', icon: '🅿', sign: 'PARK' },
  lotB:      { b: [6, -3], name: 'Eastside Lot', icon: '🅿', sign: 'PARK' },
  lotC:      { b: [-2, -5],name: 'Salvage Lot', icon: '🅿', sign: 'NORTH COUNTY SALVAGE' },
  safehouse: { b: [-5, -6],name: 'Matt\'s Safehouse', icon: '🔒', sign: '' },
  depot:     { b: [-4, -4],name: 'Darius Freight', icon: '🚚', sign: 'KING FREIGHT' },
  jessApt:   { b: [-5, 0], name: "Jessica's Apartment", icon: '🏠', sign: 'THE CROWNE' },
  holmes:    { b: [-6, 2], name: 'Holmes Residence', icon: '🏛', sign: '' },
  gym:       { b: [-4, 3], name: 'Harbor Gym', icon: '🏋', sign: 'HARBOR GYM' },
  terminal:  { b: [-9, -3],name: 'Gateway Terminal', icon: '✈', sign: 'GATEWAY INTERNATIONAL' },
  shuttle:   { b: [-10, 1],name: 'Nightline Shuttle', icon: '🚐', sign: 'NIGHTLINE SHUTTLE' },
  rec:       { b: [1, 6],  name: 'Southside Rec Center', icon: '🏀', sign: 'SOUTHSIDE REC CENTER' },
  school:    { b: [-3, 6], name: 'Lafayette Elementary', icon: '🏫', sign: 'LAFAYETTE ELEMENTARY' },
  owen:      { b: [0, 6],  name: 'Pike Machine Works', icon: '⚙', sign: 'PIKE MACHINE WORKS' },
  cafe:      { b: [-2, -1], name: 'Civic Diner', icon: '☕', sign: 'CIVIC DINER' },
  fincenter: { b: [0, -3], name: 'Gateway Financial Center', icon: '🏦', sign: 'GATEWAY FINANCIAL' },
  clinic:    { b: [-1, 2], name: 'Gateway Clinic', icon: '✚', sign: 'GATEWAY CLINIC' },
  clinicE:   { b: [5, 2],  name: 'Eastbank Clinic', icon: '✚', sign: 'EASTBANK CLINIC' },
};
for (const k in POI) {
  const p = POI[k], [i, j] = p.b;
  p.id = k; p.cx = (i + .5) * P; p.cz = (j + .5) * P;
  p.x = p.cx; p.z = p.cz + P / 2 - ROAD / 2 - 3; // sidewalk spot on south side
  p.region = region(p.cx, p.cz);
}
export const POI_BLOCKS = new Set(Object.values(POI).map(p => p.b.join(',')));

// ---------- input ----------
export const keys = {};
export const mouse = { dx: 0, dy: 0, down: false, click: false, locked: false, wheel: 0 };
const pressedOnce = new Set();
addEventListener('keydown', e => {
  if (e.repeat) return;
  keys[e.code] = true; pressedOnce.add(e.code);
  if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code) && G.started) e.preventDefault();
  if (e.ctrlKey && e.shiftKey && e.code === 'KeyJ') { G.admin = !G.admin; G.onAdmin?.(); e.preventDefault(); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
addEventListener('mousemove', e => { if (mouse.locked) { mouse.dx += e.movementX; mouse.dy += e.movementY; } });
addEventListener('mousedown', e => { if (e.button === 0) { mouse.down = true; mouse.click = true; } });
addEventListener('mouseup', e => { if (e.button === 0) mouse.down = false; });
addEventListener('wheel', e => { mouse.wheel += Math.sign(e.deltaY); }, { passive: true });
document.addEventListener('pointerlockchange', () => { mouse.locked = !!document.pointerLockElement; });
export const hit = code => pressedOnce.has(code);
export function endFrameInput() { pressedOnce.clear(); mouse.dx = mouse.dy = 0; mouse.click = false; mouse.wheel = 0; }

// gamepad (standard mapping)
export const pad = { lx: 0, ly: 0, rx: 0, ry: 0, rt: 0, lt: 0, btn: [] , prev: [] };
export function pollPad() {
  const gp = navigator.getGamepads?.()[0];
  pad.prev = pad.btn;
  if (!gp) { pad.btn = []; pad.lx = pad.ly = pad.rx = pad.ry = pad.rt = pad.lt = 0; return; }
  const dz = v => Math.abs(v) < .15 ? 0 : v;
  pad.lx = dz(gp.axes[0]); pad.ly = dz(gp.axes[1]); pad.rx = dz(gp.axes[2]); pad.ry = dz(gp.axes[3]);
  pad.btn = gp.buttons.map(b => b.pressed); pad.rt = gp.buttons[7]?.value || 0; pad.lt = gp.buttons[6]?.value || 0;
}
export const padHit = i => pad.btn[i] && !pad.prev[i];

export const fmtMoney = n => '$' + Math.floor(n).toLocaleString();
export const fmtClock = m => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mm = Math.floor(m % 60); return `${(h % 12) || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
