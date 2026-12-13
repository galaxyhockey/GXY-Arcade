// Gateway City Crime — vehicles, people, traffic, police
import { THREE, G, clamp, lerp, rand, pick, angDiff, P, ROAD, XR, ZR, region, keys, hit, mouse, pad, padHit } from './core.js';
import { W, collideCircle, inWater, route, nearestNode, los } from './world.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const tint = (geo, hex) => { geo = geo.index ? geo.toNonIndexed() : geo; const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); return geo; };

// ---------------- vehicle specs (fictional models, 10 archetypes) ----------------
export const ARCH = {
  compact: { L: 3.9, Wd: 1.75, H: 1.45, cab: [.5, .1], acc: 9, top: 38, grip: 7.5, mass: .8, hp: 80 },
  sedan:   { L: 4.8, Wd: 1.85, H: 1.45, cab: [.48, -.02], acc: 9.5, top: 44, grip: 7, mass: 1, hp: 100 },
  coupe:   { L: 4.6, Wd: 1.85, H: 1.32, cab: [.4, -.05], acc: 12, top: 52, grip: 8, mass: 1, hp: 95 },
  sports:  { L: 4.5, Wd: 1.95, H: 1.2, cab: [.36, -.08], acc: 16, top: 64, grip: 9.5, mass: 1, hp: 90 },
  muscle:  { L: 4.9, Wd: 1.95, H: 1.35, cab: [.38, -.1], acc: 14, top: 58, grip: 6.5, mass: 1.15, hp: 110 },
  suv:     { L: 4.9, Wd: 2.0, H: 1.85, cab: [.6, -.05], acc: 9, top: 44, grip: 6.5, mass: 1.4, hp: 130 },
  pickup:  { L: 5.4, Wd: 2.0, H: 1.85, cab: [.32, .12], acc: 9, top: 44, grip: 6.2, mass: 1.4, hp: 130, bed: 1 },
  van:     { L: 5.2, Wd: 2.0, H: 2.3, cab: [.82, .05], acc: 7.5, top: 38, grip: 5.8, mass: 1.6, hp: 140 },
  tow:     { L: 6.6, Wd: 2.3, H: 2.4, cab: [.3, .25], acc: 7, top: 36, grip: 6, mass: 2.4, hp: 200, bed: 1, boom: 1 },
  bus:     { L: 11, Wd: 2.5, H: 3.1, cab: [.94, 0], acc: 5, top: 30, grip: 5, mass: 4, hp: 260 },
};
export const MODELS = {
  // name: [archetype, price]
  Finch: ['compact', 3000], Sparrow: ['compact', 4500], Metrolet: ['compact', 6000], Zipline: ['compact', 8000], Clover: ['compact', 9000],
  Riverbend: ['sedan', 4000], Chancellor: ['sedan', 9000], Avenue: ['sedan', 7000], Meridian: ['sedan', 16000], Fairmont: ['sedan', 18000],
  Arrow: ['coupe', 9000], Solstice: ['coupe', 15000], Redline: ['coupe', 22000], Marque: ['coupe', 30000], Halcyon: ['coupe', 35000],
  Peregrine: ['sports', 24000], Vortex: ['sports', 48000], Vector: ['sports', 62000], Vesper: ['sports', 80000], Tempest: ['sports', 95000],
  Forge: ['muscle', 12000], Outlaw: ['muscle', 20000], Ironclad: ['muscle', 28000], Breaker: ['muscle', 36000], Striker: ['muscle', 45000],
  Trailmark: ['suv', 8000], Ridgeline: ['suv', 14000], Summit: ['suv', 22000], Overland: ['suv', 28000], Pioneer: ['suv', 35000],
  Hauler: ['pickup', 7000], Workhorse: ['pickup', 12000], Ranchline: ['pickup', 18000], Atlas: ['pickup', 26000], Grizzly: ['pickup', 35000],
  Courier: ['van', 6000], Cityliner: ['van', 10000], CargoMax: ['van', 14000], Wayfarer: ['van', 20000], Shuttle: ['van', 25000],
  Towmaster: ['tow', 30000], Metrobus: ['bus', 60000],
};
const TRAFFIC_MODELS = Object.keys(MODELS).filter(k => !['Towmaster', 'Metrobus', 'Vesper', 'Tempest', 'Vector'].includes(k));
const PAINTS = [0x9a1b1b, 0x1d3f8a, 0x111214, 0xe8e8ea, 0x8c9096, 0x2d5a3a, 0xc8a24a, 0x5a2a6a, 0x0f6c8c, 0xd35400, 0x3a3f47, 0x7a1f2b, 0xb8b9bd, 0x24314a];

const sharedM = {
  glass: new THREE.MeshPhysicalMaterial({ color: 0x0b1118, metalness: .2, roughness: .05, transmission: 0, clearcoat: 1 }),
  tire: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: .9 }),
  rim: new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 1, roughness: .25 }),
  trim: new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: .6, metalness: .3 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .12 }),
  head: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d6, emissiveIntensity: .2 }),
  tail: new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff1010, emissiveIntensity: .4 }),
  red: new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff0020, emissiveIntensity: 3 }),
  blue: new THREE.MeshStandardMaterial({ color: 0x000033, emissive: 0x1050ff, emissiveIntensity: 3 }),
  amber: new THREE.MeshStandardMaterial({ color: 0x332200, emissive: 0xffa000, emissiveIntensity: 3 }),
};
export const carLightMats = [sharedM.head, sharedM.tail];
const geoCache = {};
const cachedGeo = (k, f) => geoCache[k] ||= f();
const wheelG = cachedGeo('w', () => new THREE.CylinderGeometry(.36, .36, .26, 18).rotateZ(Math.PI / 2));
const rimG = cachedGeo('r', () => new THREE.CylinderGeometry(.22, .22, .28, 10).rotateZ(Math.PI / 2));

function lightCone() { // headlight beam (additive), shows at night
  const g = new THREE.ConeGeometry(2.6, 14, 16, 1, true).translate(0, -7, 0).rotateX(-Math.PI / 2);
  const m = new THREE.MeshBasicMaterial({ color: 0xfff1cc, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  return new THREE.Mesh(g, m);
}

const wheelM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .5 });
const wheelGeo = mergeGeometries([tint(wheelG.clone(), 0x151515), tint(rimG.clone(), 0xd0d4da)]);
const trimMV = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .3 });
export function makeCarMesh(model, paint, livery) {
  const a = ARCH[MODELS[model]?.[0] || 'sedan'];
  const g = new THREE.Group();
  const paintM = new THREE.MeshPhysicalMaterial({ color: paint, metalness: .6, roughness: .28, clearcoat: 1, clearcoatRoughness: .06 });
  const bodyH = a.H * .55, rideH = .3, cabL = a.L * a.cab[0], cabH = a.H - bodyH - .05, cz = a.L * a.cab[1];
  // paint shell: lower body + roof + hood bulge, merged
  const paintParts = [
    new RoundedBoxGeometry(a.Wd, bodyH, a.L, 3, .24).translate(0, rideH + bodyH / 2, 0),
    new RoundedBoxGeometry(a.Wd * .9, .1, cabL * .82, 2, .04).translate(0, rideH + bodyH + cabH - .03, cz),
    new RoundedBoxGeometry(a.Wd * .08, cabH * .9, cabL * .9, 1, .03).translate(a.Wd * .43, rideH + bodyH + cabH * .45, cz),
    new RoundedBoxGeometry(a.Wd * .08, cabH * .9, cabL * .9, 1, .03).translate(-a.Wd * .43, rideH + bodyH + cabH * .45, cz),
  ];
  if (livery === 'police') paintParts.length = 1;
  const body = new THREE.Mesh(mergeGeometries(paintParts.map(x => x.index ? x.toNonIndexed() : x)), paintM); body.castShadow = true; body.receiveShadow = true; g.add(body);
  const cab = new THREE.Mesh(new RoundedBoxGeometry(a.Wd * .86, cabH, cabL, 3, .16).translate(0, rideH + bodyH + cabH / 2 - .04, cz), sharedM.glass); g.add(cab);
  // trim (bumpers, grille, mirrors, bed, boom, skirts) in one mesh via vertex colours
  const trim = [];
  for (const sgn of [1, -1]) trim.push(tint(new THREE.BoxGeometry(a.Wd * .98, .24, .22).translate(0, rideH + .12, sgn * a.L / 2), 0x1a1b1e));
  trim.push(tint(new THREE.BoxGeometry(a.Wd * .5, .16, .04).translate(0, rideH + bodyH * .55, a.L / 2 + .02), 0x0c0c0c));
  for (const sgn of [1, -1]) trim.push(tint(new THREE.BoxGeometry(.18, .12, .1).translate(sgn * (a.Wd / 2 + .06), rideH + bodyH + .1, cz + cabL / 2 - .2), 0x1a1b1e));
  trim.push(tint(new THREE.BoxGeometry(a.Wd + .02, .12, a.L * .62).translate(0, rideH + .1, 0), 0x202124));
  if (a.bed) trim.push(tint(new THREE.BoxGeometry(a.Wd * .92, .5, a.L * .38).translate(0, rideH + bodyH + .1, -a.L * .27), 0x26272a));
  if (a.boom) trim.push(tint(new THREE.BoxGeometry(.3, .3, 2.6).rotateX(-.45).translate(0, rideH + bodyH + 1, -a.L * .3), 0xc0c4c8));
  if (livery === 'police') { trim.push(tint(new RoundedBoxGeometry(a.Wd + .02, bodyH * .5, a.L * .42, 2, .05).translate(0, rideH + bodyH * .55, 0), 0xf2f2f2)); trim.push(tint(new THREE.BoxGeometry(a.Wd * .9, .1, cabL * .8).translate(0, rideH + bodyH + cabH - .03, cz), 0xf2f2f2)); }
  const tm = new THREE.Mesh(mergeGeometries(trim), trimMV); g.add(tm);
  // lights: one mesh each for heads and tails
  const hl = new THREE.Mesh(mergeGeometries([-1, 1].map(sx => new THREE.BoxGeometry(.44, .14, .06).translate(sx * a.Wd * .33, rideH + bodyH * .7, a.L / 2 + .01))), sharedM.head); g.add(hl);
  const tl = new THREE.Mesh(mergeGeometries([-1, 1].map(sx => new THREE.BoxGeometry(.46, .14, .06).translate(sx * a.Wd * .33, rideH + bodyH * .72, -a.L / 2 - .01))), sharedM.tail); g.add(tl);
  const beam = lightCone(); beam.position.set(0, rideH + bodyH * .6, a.L / 2 + .2); beam.rotation.x = .06; beam.visible = false; g.add(beam);
  const wheels = [];
  const wx = a.Wd / 2 - .1, wz = a.L / 2 - .78 - (a.L > 7 ? 1 : 0);
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const w = new THREE.Group(); const spin = new THREE.Mesh(wheelGeo, wheelM); w.add(spin); w.spin = spin;
    w.position.set(sx * wx, .36, sz * wz); g.add(w); wheels.push(w);
  }
  let siren = null;
  if (livery === 'police') {
    const bar = new THREE.Group(); const r = new THREE.Mesh(new THREE.BoxGeometry(.6, .16, .3), sharedM.red), b = new THREE.Mesh(new THREE.BoxGeometry(.6, .16, .3), sharedM.blue);
    r.position.x = -.35; b.position.x = .35; bar.add(r, b); bar.position.set(0, rideH + a.H + .06, cz); g.add(bar);
    const pl = new THREE.PointLight(0xff0030, 0, 18, 2); pl.position.set(0, rideH + a.H + .6, 0); g.add(pl);
    siren = { r, b, pl };
  }
  return { group: g, wheels, beam, paintM, siren, spec: a };
}

// ---------------- vehicle ----------------
export class Car {
  constructor(model, x, z, heading, opt = {}) {
    this.model = MODELS[model] ? model : 'Riverbend';
    const m = makeCarMesh(this.model, opt.paint ?? pick(PAINTS), opt.livery);
    Object.assign(this, m); this.mesh = m.group;
    this.x = x; this.z = z; this.h = heading; this.vx = 0; this.vz = 0; this.speed = 0; this.steer = 0;
    this.hpMax = this.spec.hp * (opt.armor || 1); this.hp = this.hpMax;
    this.kind = opt.kind || 'traffic'; this.driver = opt.driver ?? (this.kind === 'parked' ? null : 'ai');
    this.locked = !!opt.locked; this.id = opt.id; this.r = this.spec.Wd * .55 + .2;
    this.radio = opt.radio ?? (Math.random() * 8 | 0); this.sputter = 0; this.dead = false; this.smoke = 0;
    this.y = 0; this.vy = 0; this.air = 0;
    G.scene.add(this.mesh); G.cars.push(this); this.sync();
  }
  get fx() { return Math.sin(this.h); } get fz() { return Math.cos(this.h); }
  sync() {
    this.mesh.position.set(this.x, this.y + (this.onBridge() ? 0 : .3), this.z); this.mesh.rotation.set(this.pitch || 0, this.h, this.roll || 0, 'YXZ');
  }
  onBridge() { return this.x > 160 && this.x < 300; }
  remove() { G.scene.remove(this.mesh); const i = G.cars.indexOf(this); if (i >= 0) G.cars.splice(i, 1); this.mesh.traverse(o => { if (o.isMesh && o.material === this.paintM) o.material.dispose?.(); }); this.removed = true; }
  damage(n) {
    if (this.dead) return; this.hp -= n;
    if (this.hp <= 0) { this.hp = 0; this.dead = true; this.onDeath?.(); }
  }
  // controls: throttle -1..1, steer -1..1, brake bool, hand bool
  drive(dt, thr, st, hand) {
    const a = this.spec, up = this.upg || 1;
    if (this.dead) { thr = 0; }
    let fwdSpeed = this.vx * this.fx + this.vz * this.fz;
    let latSpeed = this.vx * this.fz - this.vz * this.fx;
    const top = a.top * (this.topMul || 1) * up * (this.sputter > 0 ? .45 : 1);
    if (thr > 0) fwdSpeed += (fwdSpeed < 0 ? a.acc * 2.2 : a.acc * up * (1 - Math.max(0, fwdSpeed) / top)) * thr * dt;
    else if (thr < 0) fwdSpeed += (fwdSpeed > 0 ? -22 : -a.acc * .7 * (1 + fwdSpeed / 12)) * -thr * dt;
    else fwdSpeed *= 1 - .5 * dt;
    if (hand) fwdSpeed *= 1 - 1.3 * dt;
    fwdSpeed = clamp(fwdSpeed, -12, top);
    this.steer = lerp(this.steer, st, clamp(dt * 7, 0, 1));
    const sf = clamp(Math.abs(fwdSpeed) / 6, 0, 1) * (1 - clamp(Math.abs(fwdSpeed) / (top * 1.6), 0, .55));
    if (!this.air) this.h += this.steer * sf * 2.1 * Math.sign(fwdSpeed || 1) * dt * (hand ? 1.35 : 1);
    const grip = (hand ? 1.2 : a.grip) * (1 - G.rain * .25);
    latSpeed *= Math.max(0, 1 - grip * dt);
    this.vx = this.fx * fwdSpeed + this.fz * latSpeed;
    this.vz = this.fz * fwdSpeed - this.fx * latSpeed;
    this.speed = fwdSpeed; this.drift = Math.abs(latSpeed);
  }
  integrate(dt) {
    const ox = this.x, oz = this.z;
    this.x += this.vx * dt; this.z += this.vz * dt;
    // ramps: stunt markers handle vy; gravity
    if (this.y > 0 || this.vy > 0) { this.vy -= 22 * dt; this.y += this.vy * dt; this.air = 1; if (this.y <= 0) { this.y = 0; this.vy = 0; this.air = 0; this.onLand?.(); } }
    // two-circle collision (front + rear)
    const off = this.spec.L / 2 - this.r * .9;
    let worst = null, corr = { x: 0, z: 0 };
    for (const s of [1, -1, 0]) {
      const p = { x: this.x + this.fx * off * s, z: this.z + this.fz * off * s }, px = p.x, pz = p.z;
      const n = collideCircle(p, this.r);
      if (n) { worst = n; if (Math.abs(p.x - px) > Math.abs(corr.x)) corr.x = p.x - px; if (Math.abs(p.z - pz) > Math.abs(corr.z)) corr.z = p.z - pz; }
    }
    if (worst) {
      this.x += corr.x; this.z += corr.z;
      const vn = this.vx * worst.x + this.vz * worst.z;
      if (vn < 0) {
        this.vx -= 1.35 * vn * worst.x; this.vz -= 1.35 * vn * worst.z; this.vx *= .8; this.vz *= .8;
        const impact = -vn; if (impact > 5) { this.damage((impact - 4) * 2.2 / this.spec.mass); this.onCrash?.(impact); }
      }
    }
    if (inWater(this.x, this.z) && !this.sinking) { this.sinking = 1; this.onSink?.(); }
    if (this.sinking) { this.y = Math.max(-4, this.y - dt * 1.5); this.vx *= .9; this.vz *= .9; }
    // wheels spin + body roll
    const sp = Math.hypot(this.vx, this.vz) * Math.sign(this.speed || 1);
    for (let i = 0; i < 4; i++) { const w = this.wheels[i]; w.spin.rotation.x += sp * dt / .36; if (i < 2) w.rotation.y = this.steer * .5; }
    this.roll = lerp(this.roll || 0, clamp(-this.steer * Math.abs(this.speed) / 50, -.07, .07) + (this.dead ? .05 : 0), dt * 4);
    this.pitch = this.air ? lerp(this.pitch || 0, -this.vy / 60, dt * 3) : lerp(this.pitch || 0, 0, dt * 6);
    this.sync();
  }
}

// ---------------- people ----------------
const skinTones = [0x8d5524, 0xc68642, 0xe0ac69, 0xf1c27d, 0xffdbac, 0x5c3a21, 0x3b2414];
const clothes = [0x1f2a44, 0x7a1f2b, 0x2d5a3a, 0x444444, 0xe8e2d0, 0x5a4a8a, 0x1a1a1a, 0x8a6a3a, 0x0f6c8c, 0xa83232];
const capG = (r, h) => new THREE.CapsuleGeometry(r, h, 4, 10);
const pG = { leg: capG(.11, .62).translate(0, -.42, 0), arm: capG(.08, .52).translate(0, -.34, 0), torso: capG(.22, .42), head: new THREE.SphereGeometry(.15, 16, 12), hair: new THREE.SphereGeometry(.16, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2) };
const humanM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 });
const legCache = new Map();
const limb = (geo, col) => { const k = geo.uuid + col; if (!legCache.has(k)) legCache.set(k, tint(geo.clone(), col)); return legCache.get(k); };
export function makeHuman(o = {}) {
  const g = new THREE.Group();
  const skin = o.skin ?? pick(skinTones), shirt = o.shirt ?? pick(clothes), pants = o.pants ?? pick(clothes), hair = o.hair ?? pick([0x1a1410, 0x3b2414, 0x6a4a2a, 0x111111, 0x9a7a4a]);
  const parts = [tint(pG.torso.clone().scale(1, 1, .7).translate(0, 1.25, 0), shirt), tint(pG.head.clone().translate(0, 1.72, 0), skin), tint(pG.hair.clone().rotateX(-.2).translate(0, 1.74, 0), hair),
    tint(new THREE.CylinderGeometry(.07, .08, .12, 8).translate(0, 1.55, 0), skin)];
  if (o.cap) parts.push(tint(new THREE.CylinderGeometry(.17, .17, .08, 12).translate(0, 1.86, 0), o.cap));
  if (o.vest) parts.push(tint(capG(.235, .36).scale(1, 1, .74).translate(0, 1.27, 0), o.vest));
  const core = new THREE.Mesh(mergeGeometries(parts), humanM); core.castShadow = true; g.add(core);
  const mk = (geo, col, x, y) => { const piv = new THREE.Group(); piv.position.set(x, y, 0); const m = new THREE.Mesh(limb(geo, col), humanM); m.castShadow = true; piv.add(m); g.add(piv); return piv; };
  const lL = mk(pG.leg, pants, -.11, .95), lR = mk(pG.leg, pants, .11, .95), aL = mk(pG.arm, o.sleeve === false ? skin : shirt, -.3, 1.5), aR = mk(pG.arm, o.sleeve === false ? skin : shirt, .3, 1.5);
  return { group: g, lL, lR, aL, aR, torso: core };
}
const driverGeoCache = {};
export function makeDriver(o = {}) { // single-mesh seated silhouette for cars
  const k = (o.shirt ?? 'r') + '' + (o.cap ?? ''); 
  const geo = driverGeoCache[k] ||= mergeGeometries([tint(pG.torso.clone().scale(1, .8, .7).translate(0, 1.2, 0), o.shirt ?? pick(clothes)), tint(pG.head.clone().translate(0, 1.66, 0), o.skin ?? pick(skinTones)), ...(o.cap ? [tint(new THREE.CylinderGeometry(.17, .17, .08, 12).translate(0, 1.8, 0), o.cap)] : [])]);
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, humanM)); return { group: g };
}
export function animHuman(m, phase, amt, punch = 0) {
  const s = Math.sin(phase) * amt;
  m.lL.rotation.x = s; m.lR.rotation.x = -s; m.aL.rotation.x = -s * .8; m.aR.rotation.x = punch ? -1.6 * punch : s * .8;
}

export class Ped {
  constructor(x, z, opt = {}) {
    Object.assign(this, makeHuman(opt.look || {})); this.mesh = this.group;
    this.x = x; this.z = z; this.h = rand(0, 6.28); this.phase = 0; this.state = 'walk'; this.t = 0; this.kind = opt.kind || 'ped';
    this.speed = 1.3 + Math.random() * .5; this.path = opt.path || null; this.pi = 0; this.hp = 100;
    G.scene.add(this.mesh); G.peds.push(this);
  }
  remove() { G.scene.remove(this.mesh); const i = G.peds.indexOf(this); if (i >= 0) G.peds.splice(i, 1); this.removed = true; }
  knock(fromX, fromZ, power = 1, dmg = 0) {
    if (this.state === 'down') return; this.state = 'down'; this.t = 3 + power;
    if (dmg) { this.hp -= dmg; if (this.hp <= 0) this.ko = true; } this.downAng = Math.atan2(this.x - fromX, this.z - fromZ);
    this.kvx = Math.sin(this.downAng) * 6 * power; this.kvz = Math.cos(this.downAng) * 6 * power;
    G.onPedHit?.(this);
  }
  update(dt) {
    if (this.state === 'down') {
      this.t -= dt; this.x += this.kvx * dt; this.z += this.kvz * dt; this.kvx *= 1 - 4 * dt; this.kvz *= 1 - 4 * dt;
      collideCircle(this, .35);
      this.mesh.rotation.set(-Math.PI / 2 + .1, this.downAng, 0, 'YXZ'); this.mesh.position.set(this.x, .45, this.z);
      if (this.t <= 0 && !this.ko) { this.state = this.kind === 'enemy' ? 'chase' : this.kind === 'npc' ? (this.followPlayer ? 'follow' : 'idle') : 'flee'; this.t = 8; this.mesh.rotation.set(0, 0, 0); }
      return;
    }
    let tx, tz, sp = this.speed;
    if (this.state === 'flee' || this.state === 'run') { sp = 4.2; this.t -= dt; if (this.t <= 0 && this.state === 'flee') this.state = 'walk';
      const pl = G.player; tx = this.x + (this.x - pl.x); tz = this.z + (this.z - pl.z); }
    else if (this.state === 'chase') {
      sp = this.runSpeed || 5.4; tx = G.player.x; tz = G.player.z;
      const d = Math.hypot(tx - this.x, tz - this.z);
      if (this.kind === 'enemy') { this.atk = (this.atk || 0) - dt; if (d < 1.4) { sp = 0; this.h = Math.atan2(tx - this.x, tz - this.z); if (this.atk <= 0) { this.atk = 1.3; this.swing = 1; G.onEnemyHit?.(this.dmg || 5); } } }
    }
    else if (this.state === 'follow') { const d = Math.hypot(G.player.x - this.x, G.player.z - this.z); if (G.player.car) { this.x = G.player.x; this.z = G.player.z; this.mesh.visible = false; return; } this.mesh.visible = true; sp = d > 6 ? 5 : d > 2.5 ? 2.4 : 0; tx = G.player.x; tz = G.player.z; }
    else if (this.state === 'idle') { sp = 0; }
    else if (this.target) { tx = this.target[0]; tz = this.target[1]; if (Math.hypot(tx - this.x, tz - this.z) < .6) { this.target = null; this.onArrive?.(); } }
    else if (this.path) { const p = this.path[this.pi]; tx = p[0]; tz = p[1]; if (Math.hypot(tx - this.x, tz - this.z) < 1) this.pi = (this.pi + 1) % this.path.length; }
    if (tx !== undefined && sp > 0) {
      const d = Math.hypot(tx - this.x, tz - this.z) || 1;
      const want = Math.atan2(tx - this.x, tz - this.z); this.h += angDiff(this.h, want) * clamp(dt * 8, 0, 1);
      this.x += Math.sin(this.h) * sp * dt; this.z += Math.cos(this.h) * sp * dt; this.phase += dt * sp * 3.2;
      collideCircle(this, .35);
    }
    this.swing = Math.max(0, (this.swing || 0) - dt * 3);
    animHuman(this, this.phase, sp > 0 ? clamp(sp / 4, .25, .9) : 0, this.swing);
    this.mesh.position.set(this.x, this.onBridgeY(), this.z); this.mesh.rotation.y = this.h;
  }
  onBridgeY() { return this.x > 160 && this.x < 300 ? 0 : .3; }
}

// ---------------- traffic ----------------
const LANE = 3.4;
function laneTarget(a, b) { // point near b in the right lane of a→b
  const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  return [b.x - uz * LANE - ux * (ROAD / 2 + 1), b.z + ux * LANE - uz * (ROAD / 2 + 1)];
}
function spawnTrafficCar(nearX, nearZ, minD, maxD) {
  for (let tries = 0; tries < 20; tries++) {
    const n = pick(W.nodes), d = Math.hypot(n.x - nearX, n.z - nearZ);
    if (d < minD || d > maxD || !n.nb.length) continue;
    const b = pick(n.nb), dx = b.x - n.x, dz = b.z - n.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, t = rand(.25, .7);
    const x = n.x + dx * t - uz * LANE, z = n.z + dz * t + ux * LANE;
    if (G.cars.some(c => Math.abs(c.x - x) + Math.abs(c.z - z) < 12)) continue;
    const model = region(x, z) === 'downtown' && Math.random() < .1 ? 'Metrobus' : pick(TRAFFIC_MODELS);
    const c = new Car(model, x, z, Math.atan2(dx, dz), { kind: 'traffic' });
    c.ai = { a: n, b, tgt: laneTarget(n, b), cruise: rand(9, 13) };
    c.speed = c.ai.cruise * .7; c.vx = c.fx * c.speed; c.vz = c.fz * c.speed;
    c.occupant = makeDriver(); c.occupant.group.scale.setScalar(.9); c.occupant.group.position.set(-.38, -.35, .1); c.mesh.add(c.occupant.group);
    return c;
  }
}
function aiFollowRoad(c, dt, cruise) {
  const ai = c.ai; if (!ai) return;
  const [tx, tz] = ai.tgt, d = Math.hypot(tx - c.x, tz - c.z);
  if (d < 6) { // pick next edge, no U-turns unless dead end
    const opts = ai.b.nb.filter(n => n !== ai.a), nx = opts.length ? pick(opts) : ai.a;
    ai.a = ai.b; ai.b = nx; ai.tgt = laneTarget(ai.a, ai.b);
    ai.turnPts = null;
  }
  // aim at lane-ahead point: start of next lane segment if close to node
  let aimX = tx, aimZ = tz;
  const want = Math.atan2(aimX - c.x, aimZ - c.z), da = angDiff(c.h, want);
  // obstacle check
  let block = 99;
  const fx = c.fx, fz = c.fz;
  const chk = (ox, oz, rad) => { const rx = ox - c.x, rz = oz - c.z, f = rx * fx + rz * fz, s = Math.abs(rx * fz - rz * fx); if (f > 0 && f < block && s < rad) block = f; };
  for (const o of G.cars) if (o !== c && Math.abs(o.x - c.x) < 25 && Math.abs(o.z - c.z) < 25) chk(o.x, o.z, 2.2);
  for (const p of G.peds) if (p.state !== 'down' && Math.abs(p.x - c.x) < 15 && Math.abs(p.z - c.z) < 15) chk(p.x, p.z, 1.6);
  if (!G.player.car) chk(G.player.x, G.player.z, 1.8);
  const turning = Math.abs(da) > .3;
  let target = turning ? Math.min(cruise, 6) : cruise;
  if (block < 22) target = Math.min(target, (block - 7) * .9);
  if (ai.panic) target = cruise * 1.6;
  const thr = c.speed < target ? 1 : (c.speed > target + 1.5 ? -1 : 0);
  c.drive(dt, thr * (target <= 0 ? 1 : 1), clamp(da * 2.2, -1, 1), false);
  if (target <= 0 && c.speed < .5) { c.vx = c.vz = 0; c.speed = 0; }
  if (block < 6 && c.speed < 1) { ai.stuck = (ai.stuck || 0) + dt; if (ai.stuck > 4 && c.kind === 'traffic') { c.honk = 1; } } else ai.stuck = 0;
}

// ---------------- wanted / police ----------------
export const heat = { level: 0, meter: 0, cool: 0, seen: 0, lock: 0 };
export function addHeat(n, reason) {
  if (heat.lock || G.mission?.noHeat) return;
  const before = heat.level; heat.level = clamp(heat.level + n, 0, 5); heat.cool = 0; heat.seen = 6;
  if (heat.level > before) G.onHeat?.(heat.level, reason);
}
export function setHeat(n) { heat.level = n; heat.cool = 0; heat.seen = n ? 6 : 0; }
function copSees(x, z, r = 70) {
  for (const c of G.cars) if (c.kind === 'police' && !c.dead && Math.hypot(c.x - x, c.z - z) < r && los(c.x, c.z, x, z)) return true;
  for (const p of G.peds) if (p.kind === 'cop' && p.state !== 'down' && Math.hypot(p.x - x, p.z - z) < r * .6) return true;
  return false;
}
export { copSees };
function spawnCop(px, pz) {
  for (let t = 0; t < 30; t++) {
    const n = pick(W.nodes), d = Math.hypot(n.x - px, n.z - pz); if (d < 110 || d > 220) continue;
    const c = new Car(heat.level >= 4 && Math.random() < .4 ? 'Overland' : 'Chancellor', n.x + 3, n.z + 3, Math.atan2(px - n.x, pz - n.z), { kind: 'police', livery: 'police', paint: 0x0c0f16, armor: 1.4 });
    c.topMul = 1 + heat.level * .06; c.chase = { reroute: 0, path: [] };
    const cop = makeDriver({ shirt: 0x1b2a4a, skin: 0xc68642, cap: 0x101828 }); cop.group.scale.setScalar(.9); cop.group.position.set(-.38, -.35, .1); c.mesh.add(cop.group); c.occupant = cop;
    return c;
  }
}
export function chaseAI(c, dt, tx, tz, aggr = 1) {
  const ch = c.chase; ch.reroute -= dt;
  const d = Math.hypot(tx - c.x, tz - c.z);
  let ax = tx, az = tz;
  if (d > 40 && !los(c.x, c.z, tx, tz)) {
    if (ch.reroute <= 0) { ch.path = route(c.x, c.z, tx, tz); ch.reroute = 1.5; ch.pi = 1; }
    const p = ch.path[Math.min(ch.pi, ch.path.length - 1)];
    if (p) { ax = p[0]; az = p[1]; if (Math.hypot(ax - c.x, az - c.z) < 10) ch.pi++; }
  }
  const want = Math.atan2(ax - c.x, az - c.z), da = angDiff(c.h, want);
  let thr = Math.abs(da) > 2 && c.speed < 5 ? -1 : 1;
  if (d < 10 && G.player.car && G.player.car.speed < 3) thr = c.speed > 2 ? -1 : 0;
  if (!G.player.car && d < 14) thr = c.speed > 1 ? -1 : 0;
  // reverse out when stuck
  ch.stuck = (Math.abs(c.speed) < 1.5 && thr > 0) ? (ch.stuck || 0) + dt : 0;
  if (ch.stuck > 1.5) { ch.rev = 1.2; ch.stuck = 0; }
  if (ch.rev > 0) { ch.rev -= dt; c.drive(dt, -1, -clamp(da * 2, -1, 1), false); return; }
  c.drive(dt, thr * aggr, clamp(da * 2.5, -1, 1), Math.abs(da) > 1.2 && c.speed > 18);
}

// ---------------- world population update ----------------
let pedTimer = 0, trafTimer = 0;
export function populationUpdate(dt) {
  const pl = G.player, px = pl.x, pz = pl.z;
  const q = G.settings.quality, density = { low: .5, medium: .75, high: 1, ultra: 1.25 }[q] || 1;
  const hour = (G.clock / 60) % 24, night = hour < 6 || hour > 22 ? .55 : 1;
  const wantCars = Math.round(24 * density * night), wantPeds = Math.round(30 * density * night * (G.rain > .5 ? .6 : 1));
  // despawn far
  for (const c of [...G.cars]) {
    const d = Math.hypot(c.x - px, c.z - pz);
    if ((c.kind === 'traffic' || c.kind === 'police' && !heat.level) && d > 280 && c !== pl.car && !c.keep) c.remove();
    else if (c.kind === 'parked' && d > 330 && !c.keep && c !== pl.lastCar) c.remove();
    else if (c.dead && d > 200 && !c.keep && c !== pl.car) c.remove();
  }
  for (const p of [...G.peds]) if (Math.hypot(p.x - px, p.z - pz) > 170 && !p.keep) p.remove();
  trafTimer -= dt;
  if (trafTimer <= 0) {
    trafTimer = .25;
    if (G.cars.filter(c => c.kind === 'traffic').length < wantCars) spawnTrafficCar(px, pz, 110, 250);
    if (G.peds.filter(p => p.kind === 'ped').length < wantPeds) spawnPed(px, pz);
    // parked cars from world lots
    if (!G._parkScan || G._parkScan-- <= 0) {
      G._parkScan = 8;
      for (const pc of W.parked) {
        const d = Math.hypot(pc[0] - px, pc[1] - pz);
        if (d < 260 && d > 90 && !pc.car) { pc.car = new Car(pick(TRAFFIC_MODELS), pc[0], pc[1], pc[2], { kind: 'parked' }); pc.car.lot = pc; pc.car.remove = (f => function () { pc.car = null; f.call(this); })(pc.car.remove); }
      }
    }
    // police
    const copsWanted = heat.level ? Math.min(2 + heat.level * 2, 10) : 0;
    if (G.cars.filter(c => c.kind === 'police' && !c.dead).length < copsWanted) spawnCop(px, pz);
  }
  // updates
  for (const c of G.cars) {
    if (c === pl.car) continue;
    const far = Math.abs(c.x - px) > 300 || Math.abs(c.z - pz) > 300;
    if (far) continue;
    if (c.dead || c.driver === null) { c.drive(dt, 0, 0, true); c.integrate(dt); continue; }
    if (c.kind === 'traffic') aiFollowRoad(c, dt, c.ai?.cruise || 10);
    else if (c.kind === 'police') {
      if (heat.level) { chaseAI(c, dt, pl.x, pl.z, 1); c.copDrop = (c.copDrop || 0) + dt; }
      else { c.drive(dt, c.speed > 1 ? -1 : 0, 0, false); }
    }
    else if (c.ctrl) c.ctrl(c, dt);
    c.integrate(dt);
  }
  carCarCollisions();
  for (const p of G.peds) if (Math.abs(p.x - px) < 200 && Math.abs(p.z - pz) < 200) p.update(dt);
  // cars hitting peds
  for (const c of G.cars) {
    const sp = Math.hypot(c.vx, c.vz); if (sp < 3.5) continue;
    for (const p of G.peds) if (p.state !== 'down' && Math.abs(p.x - c.x) < 3.5 && Math.abs(p.z - c.z) < 3.5) {
      const rx = p.x - c.x, rz = p.z - c.z, f = rx * c.fx + rz * c.fz, s = rx * c.fz - rz * c.fx;
      if (Math.abs(f) < c.spec.L / 2 + .3 && Math.abs(s) < c.spec.Wd / 2 + .3) { p.knock(c.x, c.z, sp / 14); if (c === pl.car) G.onPlayerHitPed?.(p, sp); }
    }
  }
  // sirens / flashing
  const f = (G.t * 6) % 2 < 1;
  for (const c of G.cars) if (c.siren) { const on = heat.level > 0 && !c.dead; c.siren.r.visible = on ? f : true; c.siren.b.visible = on ? !f : true; c.siren.pl.intensity = on && Math.abs(c.x - px) < 120 ? 25 : 0; c.siren.pl.color.setHex(f ? 0xff0030 : 0x2050ff); }
}
function carCarCollisions() {
  const cs = G.cars;
  for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
    const a = cs[i], b = cs[j], dx = b.x - a.x, dz = b.z - a.z;
    if (Math.abs(dx) > 8 || Math.abs(dz) > 8) continue;
    // approximate each car by 3 circles along its axis
    let best = null;
    for (const sa of [-1, 0, 1]) for (const sb of [-1, 0, 1]) {
      const ax = a.x + a.fx * sa * (a.spec.L / 2 - a.r), az = a.z + a.fz * sa * (a.spec.L / 2 - a.r);
      const bx = b.x + b.fx * sb * (b.spec.L / 2 - b.r), bz = b.z + b.fz * sb * (b.spec.L / 2 - b.r);
      const ddx = bx - ax, ddz = bz - az, d = Math.hypot(ddx, ddz), min = a.r + b.r;
      if (d < min && (!best || min - d > best.pen)) best = { pen: min - d, nx: ddx / (d || 1), nz: ddz / (d || 1) };
    }
    if (!best) continue;
    const ma = a.spec.mass, mb = b.spec.mass, tot = ma + mb;
    a.x -= best.nx * best.pen * mb / tot; a.z -= best.nz * best.pen * mb / tot; b.x += best.nx * best.pen * ma / tot; b.z += best.nz * best.pen * ma / tot;
    const rv = (b.vx - a.vx) * best.nx + (b.vz - a.vz) * best.nz;
    if (rv < 0) {
      const jimp = -1.4 * rv / (1 / ma + 1 / mb);
      a.vx -= jimp * best.nx / ma; a.vz -= jimp * best.nz / ma; b.vx += jimp * best.nx / mb; b.vz += jimp * best.nz / mb;
      const impact = -rv; if (impact > 4) { const ram = k => k === 'police' || k === 'rival' ? .55 : 1; a.damage(impact * 1.4 / ma * ram(b.kind)); b.damage(impact * 1.4 / mb * ram(a.kind)); G.onCarCar?.(a, b, impact); }
    }
  }
}
function spawnPed(px, pz) {
  for (let t = 0; t < 12; t++) {
    const i = Math.floor((px + rand(-150, 150)) / P), j = Math.floor((pz + rand(-150, 150)) / P);
    if (i < XR[0] || i >= XR[1] || j < ZR[0] || j >= ZR[1]) continue;
    const cx = (i + .5) * P, cz = (j + .5) * P, reg = region(cx, cz); if (reg === 'river') continue;
    const e = P / 2 - ROAD / 2 - 2.2;
    const path = [[cx - e, cz - e], [cx + e, cz - e], [cx + e, cz + e], [cx - e, cz + e]];
    if (Math.random() < .5) path.reverse();
    const k = Math.random() * 4 | 0, s = Math.random();
    const a = path[k], b = path[(k + 1) % 4], x = a[0] + (b[0] - a[0]) * s, z = a[1] + (b[1] - a[1]) * s;
    if (Math.hypot(x - px, z - pz) < 45) continue;
    const p = new Ped(x, z, { path }); p.pi = (k + 1) % 4; return p;
  }
}
