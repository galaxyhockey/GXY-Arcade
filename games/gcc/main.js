// Gateway City Crime — main loop, renderer, player, camera, systems, save
import { THREE, G, P, ROAD, POI, clamp, lerp, rand, pick, angDiff, rng, keys, mouse, hit, endFrameInput, pollPad, pad, padHit, fmtMoney, region, XR, ZR } from './core.js';
import { W, buildWorld, collideCircle, inWater } from './world.js';
import { Car, Ped, makeHuman, animHuman, populationUpdate, heat, addHeat, setHeat, copSees, carLightMats, MODELS } from './entities.js';
import './missions2.js';
import './missions3.js';
import './missions4.js';
import './missions5.js';
import { sideTick, propsHTML } from './side.js';
import { MISSIONS, D, startMission, directorTick, markerTick, abortMission, failActive, setMarker, clearMarker, LOOK } from './missions.js';
import { UI, uiTick, drawFullMap } from './ui.js';
import { unlockAudio, setRadio, radioMuffle, engineSound, sfx, STATIONS, A as AU } from './audio.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Sky } from 'three/addons/objects/Sky.js';

const $ = id => document.getElementById(id);
G.ui = UI;

// ---------------- save ----------------
const SAVE_KEY = 'gcc_save_';
function newSave() {
  return {
    schemaVersion: 1, completed: [], flags: {}, evidence: {}, active: 'ryan', clock: 8 * 60,
    chars: {
      ryan: { name: 'Ryan Delvin', unlocked: true, cash: 42, pos: null, car: null, hp: 100 },
      matt: { name: 'Matt Schatterbrand', unlocked: false, cash: 1100, pos: null, car: { model: 'Towmaster', paint: 0xd35400 }, hp: 100 },
      jessica: { name: 'Jessica Holmes', unlocked: false, cash: 1650, pos: null, car: { model: 'Meridian', paint: 0x1a1a1a }, hp: 100 },
    },
    collectibles: [], stunts: [], stats: { distance: 0, crashes: 0, busted: 0, wasted: 0, maxStars: 0, playTime: 0 },
    settings: G.settings, rewardLedger: {},
  };
}
G.saveGame = slot => {
  const s = G.save, pl = G.player, c = s.chars[s.active];
  c.pos = [pl.x, pl.z, pl.car ? pl.car.h : pl.h]; c.hp = pl.hp; s.clock = G.clock; s.settings = G.settings;
  try { localStorage.setItem(SAVE_KEY + slot, JSON.stringify(s)); if (slot !== 'auto') UI.toast('Game saved'); } catch (e) { UI.toast('Save failed: storage full'); }
};
function loadSave(slot) { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY + slot)); return s && s.schemaVersion ? s : null; } catch { return null; } }
G.addCash = (n, silent) => { const c = G.save.chars[G.save.active]; c.cash = Math.max(0, c.cash + n); if (!silent && n) UI.toast((n > 0 ? '+' : '') + fmtMoney(n).replace('$-', '-$')); if (n > 0) sfx('cash'); };

// ---------------- renderer / scene ----------------
const QUAL = {
  low: { pr: .75, shadow: 0, bloom: 0, far: 900 },
  medium: { pr: 1, shadow: 1024, bloom: 1, far: 1300 },
  high: { pr: Math.min(devicePixelRatio, 1.5), shadow: 2048, bloom: 1, far: 1800 },
  ultra: { pr: Math.min(devicePixelRatio, 2), shadow: 4096, bloom: 1, far: 2400 },
};
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .9;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);
const scene = new THREE.Scene(); G.scene = scene; G.renderer = renderer;
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .3, 2000); G.camera = camera;
scene.fog = new THREE.FogExp2(0xb8c4d0, .0011);

const sky = new Sky(); sky.scale.setScalar(4500); scene.add(sky);
const su = sky.material.uniforms; su.turbidity.value = 6; su.rayleigh.value = 1.6; su.mieCoefficient.value = .006; su.mieDirectionalG.value = .85;
const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbfd4ff, 0x4a4036, .6); scene.add(hemi);
const pmrem = new THREE.PMREMGenerator(renderer); const skyScene = new THREE.Scene(); const sky2 = new Sky(); sky2.scale.setScalar(4500); skyScene.add(sky2);
let envRT = null, envTimer = 0;
// stars at night
const starGeo = new THREE.BufferGeometry(); { const a = []; for (let i = 0; i < 1500; i++) { const t = rand(0, 6.28), p = rand(.05, 1.5); a.push(Math.cos(t) * Math.cos(p) * 3000, Math.sin(p) * 3000, Math.sin(t) * Math.cos(p) * 3000); } starGeo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); }
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false })); scene.add(stars);

// rain
const RAIN_N = 4000, rainGeo = new THREE.BufferGeometry(), rainPos = new Float32Array(RAIN_N * 6);
for (let i = 0; i < RAIN_N; i++) { const x = rand(-60, 60), y = rand(0, 40), z = rand(-60, 60); rainPos.set([x, y, z, x + .05, y - .9, z], i * 6); }
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xaabbcc, transparent: true, opacity: 0 })); rain.frustumCulled = false; scene.add(rain);

let composer, bloom, rt;
function applyQuality() {
  const q = QUAL[G.settings.quality] || QUAL.high;
  renderer.setPixelRatio(q.pr); renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = !!q.shadow; sun.castShadow = !!q.shadow;
  if (q.shadow) { sun.shadow.mapSize.set(q.shadow, q.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null; const s = sun.shadow.camera; s.left = s.bottom = -110; s.right = s.top = 110; s.near = 1; s.far = 600; s.updateProjectionMatrix(); sun.shadow.bias = -.0004; sun.shadow.normalBias = .6; }
  camera.far = q.far; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  rt?.dispose();
  rt = new THREE.WebGLRenderTarget(innerWidth * q.pr, innerHeight * q.pr, { type: THREE.HalfFloatType, samples: G.settings.quality === 'low' ? 0 : 4 });
  composer = new EffectComposer(renderer, rt); composer.setPixelRatio(q.pr); composer.setSize(innerWidth, innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .5, .6, .85); bloom.enabled = !!q.bloom; composer.addPass(bloom);
  composer.addPass(new OutputPass());
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
}
addEventListener('resize', () => applyQuality());

// ---------------- player ----------------
const ABIL = {
  ryan: { name: 'Road Focus', dur: 6 }, matt: { name: 'Adrenaline Rush', dur: 6 }, jessica: { name: 'Precision Mode', dur: 8 },
};
const CHAR_LOOK = { ryan: LOOK.ryan, matt: LOOK.matt, jessica: LOOK.jess };
class Player {
  constructor() {
    this.x = POI.ryanApt.x; this.z = POI.ryanApt.z; this.h = Math.PI; this.vx = 0; this.vz = 0; this.hp = 100; this.armor = 0; this.stam = 100;
    this.car = null; this._last = null; this.phase = 0; this.punch = 0; this.ability = { name: '', dur: 6, active: 0, cd: 0 };
    this.setLook('ryan');
  }
  get lastCar() { return this._last && !this._last.removed ? this._last : null; }
  set lastCar(c) { this._last = c; }
  setLook(who) {
    if (this.model) scene.remove(this.model.group);
    this.model = makeHuman(CHAR_LOOK[who]); scene.add(this.model.group); this.who = who;
    Object.assign(this.ability, ABIL[who], { active: 0 });
  }
  enterCar(car, instant) {
    if (car.occupant && car.driver === 'ai' && car.kind !== 'police') { // driver gets out and runs
      car.mesh.remove(car.occupant.group);
      const p = new Ped(car.x + car.fz * 2.2, car.z - car.fx * 2.2, {}); p.state = 'flee'; p.t = 10; car.occupant = null;
      if (copSees(this.x, this.z)) addHeat(1, 'car taken'); else if (Math.random() < .3) setTimeout(() => !heat.level && addHeat(1, 'reported'), 8000);
    }
    if (car.kind === 'police' && car.occupant) { car.mesh.remove(car.occupant.group); car.occupant = null; addHeat(2, 'police car'); }
    this.car = car; this.lastCar = car; car.driver = 'player'; if (car.kind === 'traffic' || car.kind === 'parked') car.kind = 'player';
    car.ai = null; this.model.group.visible = false; sfx('door');
    setRadio(G.settings.music > 0 && car.radio < 8, car.radio % STATIONS.length); if (car.radio < 8) UI.radioName(car.radio); radioMuffle(true);
  }
  exitCar() {
    const c = this.car; if (!c) return;
    for (const side of [1, -1]) {
      const p = { x: c.x + c.fz * side * (c.spec.Wd / 2 + .9), z: c.z - c.fx * side * (c.spec.Wd / 2 + .9) }, ox = p.x, oz = p.z;
      collideCircle(p, .4); if (Math.hypot(p.x - ox, p.z - oz) < .3 || side === -1) { this.x = p.x; this.z = p.z; break; }
    }
    c.driver = null; this.car = null; this.h = c.h; this.model.group.visible = true; sfx('door');
    setRadio(false); radioMuffle(false);
  }
  ownCar(who, car) { G.save.chars[who].car = { model: car.model, paint: car.paintM.color.getHex() }; car.owner = who; car.keep = true; G.owned[who] = car; car.kind = 'owned'; }
  ownedCar(who) { const c = G.owned[who]; return c && !c.removed && !c.dead ? c : null; }
}
G.owned = {};

// tow hook
G.hook = (truck, car) => { truck.towing = car; car.towed = truck; car.driver = null; car.kind = 'towed'; };
G.unhook = truck => { const c = truck.towing; if (c) { c.towed = null; c.kind = 'mission'; c.vx = c.vz = 0; } truck.towing = null; };
function towTick() {
  for (const t of G.cars) if (t.towing) {
    const c = t.towing, d = t.spec.L / 2 + c.spec.L / 2 + .4;
    c.h += angDiff(c.h, t.h) * clamp(G.dt * 3, 0, 1);
    c.x = t.x - t.fx * d; c.z = t.z - t.fz * d; c.vx = t.vx; c.vz = t.vz; c.pitch = -.08; c.sync();
  }
}

// ---------------- teleport / respawn ----------------
G.teleport = (x, z, h = 0) => {
  const pl = G.player; if (pl.car) pl.exitCar();
  pl.x = x; pl.z = z; pl.h = h; G.camYaw = h; for (const c of [...G.cars]) if (!c.keep && Math.hypot(c.x - x, c.z - z) < 8) c.remove();
};
function respawn(kind) {
  const pl = G.player; const fee = Math.min(kind === 'busted' ? 500 : 300, Math.floor(G.save.chars[G.save.active].cash * .1));
  failActive(kind === 'busted' ? 'You were arrested.' : 'You were taken to the clinic.');
  G.paused = true; UI.big(kind === 'busted' ? 'BUSTED' : 'WASTED', `Released from ${kind === 'busted' ? 'county holding' : 'the clinic'} · −$${fee}`, 4);
  G.save.stats[kind]++;
  setTimeout(() => {
    setHeat(0); G.addCash(-fee, true);
    const pois = [POI.clinic, POI.clinicE]; const c = pois.reduce((a, b) => Math.hypot(a.x - pl.x, a.z - pl.z) < Math.hypot(b.x - pl.x, b.z - pl.z) ? a : b);
    G.teleport(c.x, c.z, Math.PI); pl.hp = 100; pl.armor = 0; G.clock += 120; for (const q of [...G.cars]) if (q.kind === 'police') q.remove();
    for (const q of [...G.peds]) if (q.kind === 'cop') q.remove();
    G.paused = $('fail').style.display === 'flex';
  }, 2500);
}

// ---------------- collectibles + stunts ----------------
const POSTCARDS = [];
function buildCollectibles() {
  const r = rng(2026), regs = { metro: 3, belleville: 2, southside: 4, downtown: 5, westend: 4, north: 4, airport: 3 };
  const tex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 90; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 128, 90); gr.addColorStop(0, '#ff7a3d'); gr.addColorStop(1, '#7a3dff'); g.fillStyle = gr; g.fillRect(0, 0, 128, 90); g.fillStyle = '#fff'; g.font = 'bold 18px Arial'; g.textAlign = 'center'; g.fillText('GREETINGS', 64, 38); g.font = 'bold 13px Arial'; g.fillText('FROM GATEWAY', 64, 60); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .7, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(1.1, .78);
  let id = 1;
  for (const reg in regs) {
    let n = 0, guard = 0;
    while (n < regs[reg] && guard++ < 500) {
      const i = Math.floor(rand(XR[0], XR[1])), j = Math.floor(rand(ZR[0], ZR[1]));
      const cx = (i + .5) * P, cz = (j + .5) * P; if (region(cx, cz) !== reg) continue;
      const e = P / 2 - ROAD / 2 - 1.2, x = cx + (r() < .5 ? -e : e), z = cz + (r() - .5) * (P - ROAD - 10);
      const m = new THREE.Mesh(geo, mat); m.position.set(x, 1.4, z); scene.add(m);
      POSTCARDS.push({ id: 'COL-PC-' + String(id++).padStart(2, '0'), x, z, m }); n++;
    }
  }
}
const RAMPS = [
  ['S01', 'Eastbank overpass', 440, 0, Math.PI / 2], ['S04', 'Riverline ramp', 360, -160, -Math.PI / 2], ['S05', 'Southside loading bay', -40, 480, Math.PI / 2],
  ['S09', 'Promenade course', 40, -320, Math.PI / 2], ['S13', 'Park hill', -400, 160, 0], ['S16', 'Salvage yard', -160, -400, Math.PI / 2], ['S19', 'Airport lot', -760, -80, 0],
];
const rampObjs = [];
function buildRamps() {
  const mat = new THREE.MeshStandardMaterial({ color: 0x8c7a52, roughness: .8, metalness: .2 });
  const stripe = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffa000, emissiveIntensity: .6 });
  for (const [id, name, x, z, h] of RAMPS) {
    const g = new THREE.Group();
    const shape = new THREE.Shape(); shape.moveTo(-4, 0); shape.lineTo(4, 0); shape.lineTo(4, 2.2); shape.closePath();
    const wedge = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 5, bevelEnabled: false }).translate(0, 0, -2.5).rotateY(-Math.PI / 2), mat);
    wedge.castShadow = wedge.receiveShadow = true; g.add(wedge);
    const s = new THREE.Mesh(new THREE.BoxGeometry(5.1, .08, .4), stripe); s.position.set(0, 2.25, 4); g.add(s);
    g.position.set(x, .05, z); g.rotation.y = h; scene.add(g); rampObjs.push({ id, name, x, z, h });
  }
}
function stuntTick(car) {
  if (car.air) { car.airT = (car.airT || 0) + G.dt; return; }
  for (const r of rampObjs) {
    const fx = Math.sin(r.h), fz = Math.cos(r.h), dx = car.x - r.x, dz = car.z - r.z;
    const along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
    const vAlong = car.vx * fx + car.vz * fz;
    if (side < 2.7 && along > 2.5 && along < 4.6 && vAlong > 12) {
      car.vy = Math.min(16, vAlong * .42); car.y = .01; car.air = 1; car.airT = 0; car.rampId = r.id; sfx('whoosh');
      car.onLand = () => {
        const t = car.airT; car.onLand = null; sfx('crash', .5);
        if (t > 1.1) { const s = G.save; const first = !s.stunts.includes(car.rampId); UI.big('STUNT JUMP', `${r.name} · ${(t).toFixed(1)}s air${first ? ' · +$' + (100 + Math.round(t * 40)) : ''}`, 2.5);
          if (first) { s.stunts.push(car.rampId); G.addCash(100 + Math.round(t * 40), true); G.saveGame('auto'); } }
      };
    }
  }
}

// ---------------- camera ----------------
G.camYaw = Math.PI; let camPitch = .28, camDist = 6.5, camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camFree = 0;
function cameraTick(dt) {
  const pl = G.player, sens = .0022 * G.settings.sens;
  const mdx = mouse.dx + pad.rx * 14, mdy = mouse.dy + pad.ry * 10;
  if (mdx || mdy) { G.camYaw -= mdx * sens; camPitch = clamp(camPitch + mdy * sens, -.25, 1.1); camFree = 1.5; }
  camFree -= dt;
  let tx, ty, tz, dist;
  if (pl.car) {
    const c = pl.car, sp = Math.abs(c.speed);
    if (camFree <= 0) { const want = c.speed < -1 ? c.h + Math.PI : c.h; G.camYaw += angDiff(G.camYaw, want) * clamp(dt * 3, 0, 1); camPitch = lerp(camPitch, .22, dt * 2); }
    dist = c.spec.L * 1.35 + 3 + sp * .05; tx = c.x; ty = c.y + c.spec.H + .6; tz = c.z;
    camera.fov = lerp(camera.fov, 62 + Math.min(16, sp * .3), dt * 3);
  } else {
    dist = camDist; tx = pl.x; ty = 1.6 + (pl.onBridge ? 0 : .3); tz = pl.z; camera.fov = lerp(camera.fov, 62, dt * 3);
  }
  camera.updateProjectionMatrix();
  const cp = Math.cos(camPitch), want = new THREE.Vector3(tx - Math.sin(G.camYaw) * cp * dist, ty + Math.sin(camPitch) * dist, tz - Math.cos(G.camYaw) * cp * dist);
  // keep camera out of buildings: pull in along the ray
  const steps = 10; for (let i = steps; i >= 1; i--) { const f = i / steps, p = { x: tx + (want.x - tx) * f, z: tz + (want.z - tz) * f }, ox = p.x, oz = p.z; collideCircle(p, .3); if (Math.hypot(p.x - ox, p.z - oz) < .01 || want.y > 35) { want.x = p.x; want.z = p.z; break; } if (i === 1) { want.x = p.x; want.z = p.z; } }
  want.y = Math.max(want.y, .8);
  camPos.lerp(want, clamp(dt * (pl.car ? 9 : 14), 0, 1));
  camLook.set(tx, ty, tz);
  camera.position.copy(camPos); camera.lookAt(camLook);
  if (pl.car && G.settings.reduceMotion === false && pl.car.lastCrash > 0) { camera.position.x += rand(-.15, .15) * pl.car.lastCrash; camera.position.y += rand(-.1, .1) * pl.car.lastCrash; pl.car.lastCrash -= dt * 2; }
}

// ---------------- player update ----------------
function playerTick(dt) {
  const pl = G.player;
  G.actE = hit('KeyE') || padHit(2);
  // ability
  const ab = pl.ability; ab.cd = Math.max(0, ab.cd - dt); if (ab.active > 0) { ab.active -= dt / Math.max(G.timeScale, .01) * G.timeScale; if (ab.active <= 0) { ab.active = 0; ab.cd = 45; G.timeScale = 1; } }
  if ((hit('KeyQ') || padHit(4)) && ab.cd <= 0 && !(ab.active > 0)) {
    if (pl.who === 'ryan' && !pl.car) UI.toast('Road Focus only works while driving');
    else { ab.active = ab.dur; sfx('whoosh'); if (pl.who === 'ryan') G.timeScale = .45; }
  }
  if (pl.who === 'ryan' && ab.active > 0 && !pl.car) { ab.active = 0; ab.cd = 45; G.timeScale = 1; }
  if (pl.car) {
    const c = pl.car;
    const thr = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + pad.rt - pad.lt;
    const st = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0) - pad.lx;
    const realDt = G.rdt; // player keeps full control rate under Road Focus = finer control
    c.drive(dt, clamp(thr, -1, 1), clamp(st, -1, 1), keys.Space || pad.btn[5]);
    if (hit('KeyH') || padHit(10)) sfx('horn');
    if (hit('KeyR') || mouse.wheel || padHit(15)) { c.radio = (c.radio + (mouse.wheel < 0 ? -1 : 1) + 9) % 9; sfx('radio'); if (c.radio === 8) { setRadio(false); UI.radioName(-1); } else { setRadio(true, c.radio); UI.radioName(c.radio); } }
    if ((hit('KeyF') || padHit(3)) && Math.abs(c.speed) < 6) { pl.exitCar(); return; }
    if (c.dead && c.speed < 1 && !c.deadNotice) { c.deadNotice = 1; UI.toast('This car is totaled. Press F to get out.'); }
    // flip / stuck reset
    if (hit('KeyT') && Math.abs(c.speed) < 2) { const n = { x: c.x, z: c.z }; collideCircle(n, 3); c.x = n.x; c.z = n.z; c.y = 0; c.vy = 0; c.air = 0; c.pitch = c.roll = 0; c.sinking = 0; UI.toast('Vehicle reset'); }
    c.integrate(dt);
    stuntTick(c);
    pl.x = c.x; pl.z = c.z; pl.h = c.h;
    G.save.stats.distance += Math.hypot(c.vx, c.vz) * dt;
    if (c.sinking && c.y < -3) { c.dead = true; pl.exitCar(); pl.x = c.x + 12; pl.z = c.z; respawn('wasted'); }
    return;
  }
  // on foot
  let fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - pad.ly;
  let side = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + pad.lx;
  const len = Math.hypot(fwd, side); if (len > 1) { fwd /= len; side /= len; }
  const run = (keys.ShiftLeft || keys.ShiftRight || pad.btn[10]) && pl.stam > 0;
  const sp = (run ? 6.2 : 2.6) * (pl.who === 'matt' && ab.active > 0 ? 1.15 : 1);
  pl.stam = clamp(pl.stam + (run && len ? -15 : 12) * dt, 0, 100);
  const fy = Math.sin(G.camYaw), fz = Math.cos(G.camYaw);
  const mx = fy * fwd - fz * side, mz = fz * fwd + fy * side;
  if (len > .05) { const want = Math.atan2(mx, mz); pl.h += angDiff(pl.h, want) * clamp(dt * 12, 0, 1); pl.phase += dt * sp * 3; }
  pl.x += mx * sp * dt; pl.z += mz * sp * dt;
  collideCircle(pl, .4);
  for (const c of G.cars) { const dx = pl.x - c.x, dz = pl.z - c.z; if (Math.abs(dx) < 4 && Math.abs(dz) < 4) { const f = dx * c.fx + dz * c.fz, s = dx * c.fz - dz * c.fx, hl = c.spec.L / 2 + .3, hw = c.spec.Wd / 2 + .3; if (Math.abs(f) < hl && Math.abs(s) < hw) {
    const spd = Math.hypot(c.vx, c.vz); if (spd > 4) { const dmg = spd * 2.2 * (pl.who === 'matt' && ab.active > 0 ? .35 : 1); pl.hp -= dmg; pl.x += c.vx * .15; pl.z += c.vz * .15; sfx('thud'); }
    const ps = hw - Math.abs(s), pf = hl - Math.abs(f); if (ps < pf) { const sg = Math.sign(s) || 1; pl.x += c.fz * sg * ps; pl.z -= c.fx * sg * ps; } else { const sg = Math.sign(f) || 1; pl.x += c.fx * sg * pf; pl.z += c.fz * sg * pf; } } } }
  if (inWater(pl.x, pl.z)) { pl.hp -= 20 * dt; }
  pl.onBridge = pl.x > 160 && pl.x < 300;
  // punch
  pl.punch = Math.max(0, pl.punch - dt * 4);
  if ((mouse.click && mouse.locked) || padHit(1)) {
    pl.punch = 1;
    for (const p of G.peds) if (p.state !== 'down' && Math.hypot(p.x - pl.x - Math.sin(pl.h) * .9, p.z - pl.z - Math.cos(pl.h) * .9) < 1.1) {
      const pdmg = (pl.who === 'matt' ? 38 : 26) * (pl.who === 'matt' && ab.active > 0 ? 1.8 : 1);
      p.knock(pl.x, pl.z, pl.who === 'matt' ? (ab.active > 0 ? 1.4 : 1) : .6, pdmg); sfx('thud');
      if (p.kind === 'enemy' || p.kind === 'npc') break;
      if (p.kind === 'cop') addHeat(1, 'assault'); else if (copSees(pl.x, pl.z, 50)) addHeat(1, 'assault');
      for (const q of G.peds) if (q !== p && Math.hypot(q.x - pl.x, q.z - pl.z) < 20 && q.kind === 'ped') { q.state = 'flee'; q.t = 6; }
      break;
    }
  }
  // enter car
  if (hit('KeyF') || padHit(3)) {
    let best = null, bd = 4.2;
    for (const c of G.cars) { if (c.kind === 'towed' || c.sinking) continue; const d = Math.hypot(c.x - pl.x, c.z - pl.z) - c.spec.Wd / 2; if (d < bd) { bd = d; best = c; } }
    if (best) { pl.enterCar(best); return; }
  }
  animHuman(pl.model, pl.phase, len > .05 ? (run ? .9 : .5) : 0, pl.punch);
  pl.model.group.position.set(pl.x, pl.onBridge ? 0 : .3, pl.z); pl.model.group.rotation.y = pl.h;
  if (pl.hp <= 0) respawn('wasted');
}

// ---------------- heat ----------------
let bustT = 0, copFootT = 0;
G.onEnemyHit = d => { const pl = G.player; if (pl.car) return; pl.hp -= d * (pl.who === 'matt' && pl.ability.active > 0 ? .3 : 1); sfx('thud', .7); if (pl.hp <= 0) respawn('wasted'); };
G.onHeat = (lvl, why) => { sfx('star'); G.save.stats.maxStars = Math.max(G.save.stats.maxStars, lvl); };
G.onPlayerHitPed = (p, sp) => { if (copSees(G.player.x, G.player.z)) addHeat(1, 'hit pedestrian'); else if (Math.random() < .25) addHeat(1, 'witness'); G.player.car.damage(1); };
G.onCarCar = (a, b, imp) => {
  const pc = G.player.car; if (a !== pc && b !== pc) return; const o = a === pc ? b : a;
  sfx('crash', Math.min(1, imp / 20)); pc.lastCrash = Math.min(1, imp / 15); G.save.stats.crashes++;
  if (o.kind === 'police' && imp > 6) addHeat(1, 'rammed police');
};
function heatTick(dt) {
  const pl = G.player;
  if (heat.level) {
    const seen = copSees(pl.x, pl.z, 90 + heat.level * 15);
    if (seen) heat.seen = 6; else heat.seen -= dt;
    if (heat.seen <= 0) { heat.cool += dt; if (heat.cool > 7 + heat.level * 4) { heat.level--; heat.cool = 0; heat.seen = heat.level ? 0 : 0; if (!heat.level) UI.toast('Lost the police'); } }
    // busted check
    let near = false;
    for (const c of G.cars) if (c.kind === 'police' && !c.dead && Math.hypot(c.x - pl.x, c.z - pl.z) < (pl.car ? 7.5 : 4)) near = true;
    for (const p of G.peds) if (p.kind === 'cop' && p.state !== 'down' && Math.hypot(p.x - pl.x, p.z - pl.z) < 2) near = true;
    const slow = pl.car ? Math.abs(pl.car.speed) < 2.5 : true;
    bustT = near && slow ? bustT + dt : Math.max(0, bustT - dt);
    UI.progress(bustT > .2 ? bustT / (pl.car ? 3 : 2) : (D.active ? undefined : null));
    if (bustT > (pl.car ? 3 : 2)) { bustT = 0; UI.progress(null); respawn('busted'); }
    // cops get out on foot when the player is on foot
    copFootT -= dt;
    if (!pl.car && copFootT <= 0) for (const c of G.cars) if (c.kind === 'police' && c.occupant && Math.hypot(c.x - pl.x, c.z - pl.z) < 30 && Math.abs(c.speed) < 3) {
      c.mesh.remove(c.occupant.group); c.occupant = null; const cop = new Ped(c.x + c.fz * 2, c.z - c.fx * 2, { look: { shirt: 0x1b2a4a, pants: 0x101828, cap: 0x101828 }, kind: 'cop' }); cop.state = 'chase'; cop.runSpeed = 5 + heat.level * .2; copFootT = 2; break;
    }
  } else { bustT = 0; for (const p of G.peds) if (p.kind === 'cop') { p.state = 'walk'; p.kind = 'ped'; p.target = [p.x + rand(-40, 40), p.z + rand(-40, 40)]; } }
}

// ---------------- environment ----------------
const _sunV = new THREE.Vector3(), _moonV = new THREE.Vector3(); let lastNight = -1;
function envTick(dt) {
  G.clock += dt / 3; // 1 real minute = 20 game minutes
  const hour = (G.clock / 60) % 24, ang = (hour - 6) / 12 * Math.PI; // 6am rise, 6pm set
  const el = Math.sin(ang), az = Math.cos(ang);
  _sunV.set(az * .8, el, .45).normalize();
  su.sunPosition.value.copy(_sunV); sky2.material.uniforms.sunPosition.value.copy(_sunV);
  const day = clamp(el * 3 + .3, 0, 1), dusk = clamp(1 - Math.abs(el) * 5, 0, 1) * (el > -.2 ? 1 : 0), night = 1 - day;
  const pl = G.player;
  const lv = el > -.05 ? _sunV : _moonV.set(-_sunV.x, -_sunV.y, _sunV.z).normalize(); // moon opposite the sun
  sun.position.set(pl.x + lv.x * 300, Math.max(40, lv.y * 300), pl.z + lv.z * 300); sun.target.position.set(pl.x, 0, pl.z);
  sun.intensity = (el > -.05 ? 3.2 * day : .55) * (1 - G.rain * .6);
  if (el > -.05) sun.color.setHSL(.08 + day * .04, .8 - day * .5, .6 + day * .2); else sun.color.setHex(0x8fa8ff);
  hemi.intensity = .45 + .4 * day * (1 - G.rain * .3); hemi.color.setHSL(.62, .45, .3 + .45 * day); hemi.groundColor.setHSL(.08, .3, .12 + .2 * day);
  // moonlight-ish blue ambient at night
  const fogDay = new THREE.Color(0xb8c4d0), fogDusk = new THREE.Color(0xd08060), fogNight = new THREE.Color(0x1a1830), fogRain = new THREE.Color(0x606a74);
  const fc = fogNight.clone().lerp(fogDay, day).lerp(fogDusk, dusk * .55).lerp(fogRain.clone().multiplyScalar(.3 + day * .7), G.rain * .7);
  scene.fog.color.copy(fc); scene.fog.density = (QUAL[G.settings.quality].far < 1000 ? .0012 : .00055) + G.rain * .0018;
  renderer.toneMappingExposure = .5 + .22 * day + .2 * night;
  sky.visible = true; stars.material.opacity = clamp(night * 1.4 - G.rain, 0, 1);
  // night lighting
  const n = clamp((night - .25) * 1.6, 0, 1);
  if (Math.abs(n - lastNight) > .01) {
    lastNight = n;
    for (const m of W.nightMats) m.emissiveIntensity = n * .85;
    W.lampHead.emissiveIntensity = n * 6; W.glow.opacity = n * .3;
    for (const m of W.signMats || []) m.emissiveIntensity = .25 + n * 2.2;
    carLightMats[0].emissiveIntensity = .2 + n * 5; carLightMats[1].emissiveIntensity = .4 + n * 3;
    if (bloom) bloom.strength = .25 + n * .65;
  }
  for (const c of G.cars) if (c.beam) { c.beam.visible = n > .05 && !c.dead; c.beam.material.opacity = n * .025; }
  // weather
  G.weatherT = (G.weatherT || 120) - dt;
  if (G.weatherT <= 0) { G.weatherT = rand(150, 400); G.rainTarget = Math.random() < .3 ? 1 : 0; }
  G.rain = lerp(G.rain, G.rainTarget, dt * .05); if (Math.abs(G.rain - G.rainTarget) < .01) G.rain = G.rainTarget;
  rain.material.opacity = G.rain * .45; rain.position.set(camera.position.x, camera.position.y - 20, camera.position.z);
  if (G.rain > .01) { const a = rainGeo.attributes.position.array; for (let i = 0; i < RAIN_N; i++) { let y = a[i * 6 + 1] - dt * 30; if (y < 0) y += 40; a[i * 6 + 1] = y; a[i * 6 + 4] = y - .9; } rainGeo.attributes.position.needsUpdate = true; }
  for (const m of W.wetMats) { m.roughness = lerp(.92, .28, G.rain); m.color.setScalar(lerp(1, .55, G.rain)).multiply(new THREE.Color(m === W.mats.road ? 0x8a8a8e : 0xb8b4ac)); }
  if (W.waterNormal) W.waterNormal.offset.y += dt * .01;
  // env map refresh
  envTimer -= dt;
  if (envTimer <= 0) { envTimer = 8; envRT?.dispose(); sky2.material.uniforms.turbidity.value = 6; envRT = pmrem.fromScene(skyScene, 0, .1, 3000); scene.environment = envRT.texture; scene.environmentIntensity = .15 + .45 * day; }
}

// ---------------- free-roam mission starts ----------------
let startMk = null, startFor = null;
function nextMission() { return MISSIONS.find(m => !G.save.completed.includes(m.id)); }
function missionStartTick() {
  G.markersRef = D.markers;
  const nm = nextMission();
  G.blips = [];
  if (nm) G.blips.push({ x: POI[nm.start].x, z: POI[nm.start].z, color: '#ffd23f', label: { ryan: 'R', matt: 'M', jessica: 'J', any: '★' }[nm.who] });
  for (const pc of POSTCARDS) if (G.player.who === 'jessica' && G.player.ability.active > 0 && !G.save.collectibles.includes(pc.id)) G.blips.push({ x: pc.x, z: pc.z, color: '#ff7a3d' });
  if (D.active) { if (startMk) { clearMarker(startMk); startMk = null; } G._needLeave = true; return; }
  if (nm && startFor !== nm.id) { if (startMk) clearMarker(startMk); startMk = setMarker(POI[nm.start].x, POI[nm.start].z, 0xffd23f, nm.title, 3); startFor = nm.id; }
  if (!nm || !startMk) return;
  const p = POI[nm.start], d = Math.hypot(G.player.x - p.x, G.player.z - p.z);
  if (G._needLeave) { if (d > 12) G._needLeave = false; else return; }
  if (d < 4.5 && (!G.player.car || Math.abs(G.player.car.speed) < 3)) {
    if (nm.who !== 'any' && G.save.active !== nm.who) { UI.prompt(`Switch to ${G.save.chars[nm.who].name} to start this mission`); return; }
    if (heat.level) { UI.prompt('Lose the police first'); return; }
    UI.prompt(null); clearMarker(startMk); startMk = null; startFor = null; startMission(nm.id);
  }
}
function collectTick(t) {
  for (const pc of POSTCARDS) {
    if (G.save.collectibles.includes(pc.id)) { pc.m.visible = false; continue; }
    pc.m.rotation.y = t * 1.5; pc.m.position.y = 1.4 + Math.sin(t * 2 + pc.x) * .15;
    if (Math.abs(pc.x - G.player.x) < 2.2 && Math.abs(pc.z - G.player.z) < 2.2) {
      G.save.collectibles.push(pc.id); sfx('pickup'); const n = G.save.collectibles.length; G.addCash(50, true);
      UI.big('GATEWAY POSTCARD', `${n} / 25 collected · +$50${n === 5 ? ' · Postcard filter unlocked' : n === 10 ? ' · +$1,000 bonus' : n === 25 ? ' · Trophy unlocked!' : ''}`, 2.5);
      if (n === 10) G.addCash(1000, true); G.saveGame('auto');
    }
  }
}

// ---------------- characters ----------------
function switchTo(who, force) {
  const s = G.save; if (!force && (!s.chars[who].unlocked || who === s.active || D.active || heat.level)) { if (heat.level) UI.toast("Can't switch while wanted"); return; }
  const pl = G.player, cur = s.chars[s.active]; cur.pos = [pl.x, pl.z, pl.h]; cur.hp = pl.hp;
  if (pl.car) pl.exitCar();
  s.active = who; pl.setLook(who); const c = s.chars[who];
  const home = { ryan: POI.ryanApt, matt: POI.towyard, jessica: POI.jessApt }[who];
  const [x, z, h] = c.pos || [home.x, home.z, Math.PI];
  G.teleport(x, z, h); pl.hp = c.hp > 0 ? c.hp : 100;
  if (!G.player.ownedCar(who) && c.car) { const car = new Car(c.car.model, x + 6, z + 2, Math.PI / 2, { kind: 'owned', paint: c.car.paint, driver: null }); pl.ownCar(who, car); }
  UI.big(c.name.toUpperCase(), { ryan: 'Ryan: "Okay. Where was I?"', matt: 'Matt: "Somebody better be paying for this."', jessica: 'Jessica: "Let\'s see who\'s lying today."' }[who], 2.5);
}

G.switchTo = switchTo;
// ---------------- pause menu ----------------
let menuTab = 'map';
function openMenu(tab) {
  G.paused = true; document.exitPointerLock?.(); $('menu').style.display = 'flex'; setRadio(false);
  showTab(tab || menuTab);
}
function closeMenu() { $('menu').style.display = 'none'; G.paused = false; if (G.player.car && G.player.car.radio < 8) setRadio(true, G.player.car.radio); renderer.domElement.requestPointerLock?.(); }
function showTab(t) {
  menuTab = t; const s = G.save, b = $('menuBody');
  document.querySelectorAll('#menuTabs button').forEach(x => x.classList.toggle('on', x.dataset.t === t));
  if (t === 'map') { b.innerHTML = '<canvas id="fullmap" width="1200" height="760"></canvas><p class="mut">Click the map to set or clear a waypoint.</p>'; drawFullMap($('fullmap')); }
  if (t === 'missions') {
    b.innerHTML = MISSIONS.map(m => (m.id === 'M01' ? '<h3>Act I — Small Money, Big Problems</h3>' : m.id === 'M09' ? '<h3>Act II — The Ghosts of 2019</h3>' : m.id === 'M16' ? '<h3>Act III — White Collars, Dirty Money</h3>' : m.id === 'M25' ? '<h3>Act IV — Everybody Has a Price</h3>' : m.id === 'M34' ? '<h3>Act V — The Last Crossing</h3>' : '') + `<div class="row ${s.completed.includes(m.id) ? 'done' : ''}"><b>${m.id}</b> ${m.title} <span class="mut">${m.where}</span> ${s.completed.includes(m.id) ? '✓ <button data-r="' + m.id + '">Replay</button>' : m === nextMission() ? '← next' : ''}</div>`).join('')
      
      + (D.active ? '<p><button id="abort">Abandon current mission</button></p>' : '');
    b.querySelectorAll('[data-r]').forEach(x => x.onclick = () => { if (D.active) return; closeMenu(); startMission(x.dataset.r); });
    $('abort') && ($('abort').onclick = () => { abortMission(); closeMenu(); });
  }
  if (t === 'chars') {
    b.innerHTML = Object.entries(s.chars).map(([k, c]) => `<div class="char ${s.active === k ? 'on' : ''}"><b>${c.name}</b><span>${c.unlocked ? fmtMoney(c.cash) : '🔒 ' + (k === 'matt' ? 'Unlocks at Mission 9' : 'Unlocks at Mission 16')}</span><small>${ABIL[k].name}</small>${c.unlocked && s.active !== k ? `<button data-c="${k}">Switch</button>` : ''}</div>`).join('')
      + '<p class="mut">Each protagonist keeps their own cash, car and position. Tab also opens this screen.</p>';
    b.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { closeMenu(); switchTo(x.dataset.c); });
  }
  if (t === 'props') b.innerHTML = propsHTML();
  if (t === 'stats') {
    const st = s.stats;
    b.innerHTML = `<div class="grid2"><div>Story missions</div><div>${s.completed.length} / 40</div><div>Gateway Postcards</div><div>${s.collectibles.length} / 25</div><div>Stunt jumps</div><div>${s.stunts.length} / ${RAMPS.length}</div>
      <div>Distance driven</div><div>${(st.distance / 1609).toFixed(1)} mi</div><div>Crashes</div><div>${st.crashes}</div><div>Times busted</div><div>${st.busted}</div><div>Clinic visits</div><div>${st.wasted}</div><div>Highest wanted level</div><div>${'★'.repeat(st.maxStars) || '—'}</div>
      <div>Evidence</div><div>${Object.keys(s.evidence).join(', ') || '—'}</div></div>`;
  }
  if (t === 'settings') {
    const S = G.settings;
    b.innerHTML = `<div class="grid2">
      <label>Graphics</label><select id="sQ">${['low', 'medium', 'high', 'ultra'].map(q => `<option ${S.quality === q ? 'selected' : ''}>${q}</option>`).join('')}</select>
      <label>Music volume</label><input id="sM" type="range" min="0" max="1" step=".05" value="${S.music}">
      <label>Effects volume</label><input id="sF" type="range" min="0" max="1" step=".05" value="${S.sfx}">
      <label>Speech volume</label><input id="sS" type="range" min="0" max="1" step=".05" value="${S.speech}">
      <label>Mouse sensitivity</label><input id="sSe" type="range" min=".3" max="2.5" step=".1" value="${S.sens}">
      <label>Subtitles</label><input id="sSub" type="checkbox" ${S.subs ? 'checked' : ''}>
      <label>Reduce motion (no camera shake)</label><input id="sR" type="checkbox" ${S.reduceMotion ? 'checked' : ''}></div>
      <h3>Controls</h3><p class="mut">WASD move/drive · Mouse look · Shift run · Space handbrake · F enter/exit · E interact · Click punch · Q ability · R/wheel radio · H horn · T reset car · M map · Tab characters · Esc pause<br>Controller: sticks, RT/LT gas/brake, Y enter/exit, X interact, B punch, LB ability, RB handbrake, Start pause.</p>`;
    const on = (id, f) => $(id).onchange = $(id).oninput = e => { f(e.target); };
    on('sQ', e => { S.quality = e.value; applyQuality(); }); on('sM', e => S.music = +e.value); on('sF', e => S.sfx = +e.value); on('sS', e => S.speech = +e.value);
    on('sSe', e => S.sens = +e.value); on('sSub', e => S.subs = e.checked); on('sR', e => S.reduceMotion = e.checked);
  }
  if (t === 'save') {
    const slot = n => { const x = loadSave(n); return x ? `${x.completed.length} missions · ${fmtMoney(x.chars[x.active].cash)}` : 'Empty'; };
    b.innerHTML = [1, 2, 3].map(n => `<div class="row"><b>Slot ${n}</b> <span class="mut">${slot(n)}</span> <button data-s="${n}" ${D.active ? 'disabled' : ''}>Save</button> <button data-l="${n}">Load</button></div>`).join('')
      + `<div class="row"><b>Autosave</b> <span class="mut">${slot('auto')}</span> <button data-l="auto">Load</button></div>` + (D.active ? '<p class="mut">You can\'t save during a mission. Autosave runs after every mission.</p>' : '')
      + `<p><button id="exp">Export save</button> <button id="imp">Import save</button></p>`;
    b.querySelectorAll('[data-s]').forEach(x => x.onclick = () => { G.saveGame(x.dataset.s); showTab('save'); });
    b.querySelectorAll('[data-l]').forEach(x => x.onclick = () => { const sv = loadSave(x.dataset.l); if (sv) { localStorage.setItem(SAVE_KEY + 'pending', JSON.stringify(sv)); location.reload(); } });
    $('exp').onclick = () => { G.saveGame('auto'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([localStorage.getItem(SAVE_KEY + 'auto')])); a.download = 'gateway-city-crime-save.json'; a.click(); };
    $('imp').onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json'; i.onchange = async () => { try { const sv = JSON.parse(await i.files[0].text()); if (sv.schemaVersion) { localStorage.setItem(SAVE_KEY + 'pending', JSON.stringify(sv)); location.reload(); } } catch { UI.toast('Not a valid save'); } }; i.click(); };
  }
  if (t === 'admin') {
    b.innerHTML = `<p>Admin mode (Ctrl+Shift+J)</p><button id="aU">Unlock all characters</button> <button id="aC">+$10,000</button> <button id="aH">Clear wanted</button> <button id="aW">Toggle rain</button> <button id="aN">Skip 6 hours</button>
      <h3>Jump to mission</h3>${MISSIONS.map(m => `<button data-j="${m.id}">${m.id}</button>`).join(' ')}`;
    $('aU').onclick = () => { for (const k in s.chars) s.chars[k].unlocked = true; UI.toast('All characters unlocked'); };
    $('aC').onclick = () => G.addCash(10000); $('aH').onclick = () => setHeat(0); $('aW').onclick = () => { G.rainTarget = G.rainTarget ? 0 : 1; G.rain = G.rainTarget; }; $('aN').onclick = () => G.clock += 360;
    b.querySelectorAll('[data-j]').forEach(x => x.onclick = () => { if (D.active) abortMission(); const i = MISSIONS.findIndex(m => m.id === x.dataset.j); s.completed = MISSIONS.slice(0, i).map(m => m.id); closeMenu(); });
  }
}
document.querySelectorAll('#menuTabs button').forEach(x => x.onclick = () => showTab(x.dataset.t));
$('menuClose').onclick = closeMenu;
G.onAdmin = () => { $('adminTab').style.display = G.admin ? 'inline-block' : 'none'; UI.toast(G.admin ? 'Admin mode ON' : 'Admin mode OFF'); };

// ---------------- boot ----------------
async function boot() {
  const pending = loadSave('pending'); if (pending) localStorage.removeItem(SAVE_KEY + 'pending');
  const existing = pending || loadSave('auto');
  G.save = existing || newSave();
  if (G.save.settings) Object.assign(G.settings, G.save.settings);
  G.save.settings = G.settings;
  applyQuality();
  await buildWorld(scene, p => $('loadBar').style.width = p * 100 + '%');
  buildCollectibles(); buildRamps();
  G.player = new Player();
  G.clock = G.save.clock;
  const s = G.save, c = s.chars[s.active];
  G.player.setLook(s.active);
  if (c.pos) { G.player.x = c.pos[0]; G.player.z = c.pos[1]; G.player.h = c.pos[2]; }
  G.camYaw = G.player.h; camPos.set(G.player.x, 5, G.player.z + 8);
  if (c.car && s.completed.length) { const car = new Car(c.car.model, G.player.x + 5, G.player.z - 3, Math.PI / 2, { kind: 'owned', paint: c.car.paint, driver: null }); G.player.ownCar(s.active, car); }
  $('loadBar').style.width = '100%';
  $('loading').style.display = 'none'; $('title').style.display = 'flex';
  $('btnContinue').style.display = existing ? 'inline-block' : 'none';
  $('btnNew').textContent = existing ? 'New Game' : 'Start Game';
  renderer.compile(scene, camera);
  for (let i = 0; i < 3; i++) envTick(.016);
  requestAnimationFrame(loop);
}
function startGame(fresh) {
  if (fresh && G.save.completed.length && !confirm('Start a new game? Your autosave will be replaced.')) return;
  if (fresh) { localStorage.removeItem(SAVE_KEY + 'auto'); location.hash = 'new'; G.save = newSave(); G.save.settings = G.settings; G.player.x = POI.ryanApt.x; G.player.z = POI.ryanApt.z; G.player.setLook('ryan'); G.clock = 8 * 60; }
  unlockAudio(); if (!fresh) G._needLeave = true; document.body.classList.remove('pre'); $('title').style.display = 'none'; G.started = true; G.paused = false;
  renderer.domElement.requestPointerLock?.();
  if (!G.save.completed.length && fresh !== false) UI.hint('Walk into the yellow marker to start the story. Esc opens the menu.');
}
$('btnNew').onclick = () => startGame(true);
$('btnContinue').onclick = () => startGame(false);
renderer.domElement.addEventListener('click', () => { G._clickAdv = true; if (G.started && !G.paused && !G.inChoice) renderer.domElement.requestPointerLock?.(); });

let last = performance.now(), fpsAcc = 0, fpsN = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const rdt = Math.min(.05, (now - last) / 1000); last = now; G.rdt = rdt;
  pollPad();
  if (G.started && (hit('Escape') || padHit(9))) { if ($('menu').style.display === 'flex') closeMenu(); else if (!G.paused) openMenu(); }
  if (G.started && !G.paused && (hit('KeyM') || padHit(8))) openMenu('map');
  if (G.started && !G.paused && hit('Tab')) openMenu('chars');
  if (G.started && !G.paused) {
    const dt = rdt * G.timeScale; G.dt = dt; G.t += dt; G.save.stats.playTime += rdt;
    playerTick(G.player.who === 'ryan' && G.player.car ? dt : dt);
    populationUpdate(dt); towTick(); heatTick(dt); envTick(dt);
    directorTick(); missionStartTick(); markerTick(G.t); collectTick(G.t); sideTick(rdt);
    const pc = G.player.car;
    let sirenNear = 0; if (heat.level) for (const c of G.cars) if (c.kind === 'police') sirenNear = Math.max(sirenNear, 1 - Math.hypot(c.x - G.player.x, c.z - G.player.z) / 120);
    engineSound(!!pc, pc ? clamp(Math.abs(pc.speed) / pc.spec.top * 1.6 % 1.05 + Math.abs(pc.speed) / pc.spec.top * .5, 0, 1.6) : 0, pc ? pc.drift : 0, sirenNear);
    cameraTick(rdt);
    uiTick(rdt);
    if (G.player.car && G.player.car.dead && !G.player.car.smokeFx) G.player.car.smokeFx = 1;
    // periodic autosave in free roam
    G._as = (G._as || 0) + rdt; if (G._as > 60 && !D.active) { G._as = 0; G.saveGame('auto'); }
  } else if (!G.started) {
    // title flyover
    G.t += rdt; const a = G.t * .04; camera.position.set(-60 + Math.cos(a) * 260, 90, -120 + Math.sin(a) * 260); camera.lookAt(60, 40, -120); G.player && envTick(rdt * 2);
  } else { uiTick(0); }
  composer.render();
  endFrameInput();
  fpsAcc += rdt; fpsN++; if (fpsAcc > 1) { if (G.admin) $('fps').textContent = Math.round(fpsN / fpsAcc) + ' fps · ' + renderer.info.render.calls + ' calls'; else $('fps').textContent = ''; fpsAcc = 0; fpsN = 0; }
}
boot().catch(e => { console.error(e); $('loading').innerHTML = '<p>Failed to load: ' + e.message + '</p>'; });
