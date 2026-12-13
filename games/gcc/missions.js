// Gateway City Crime — mission director + Act I (M01–M08)
import { THREE, G, P, ROAD, POI, clamp, rand, angDiff, keys } from './core.js';
import { Car, Ped, heat, setHeat, chaseAI, makeHuman, makeDriver } from './entities.js';
import { route } from './world.js';
import { sfx } from './audio.js';

const FAIL = Symbol('fail');
const curb = (i, j, side = 's') => { const cx = (i + .5) * P, cz = (j + .5) * P, e = P / 2 - ROAD / 2 - 3; return side === 's' ? { x: cx, z: cz + e } : side === 'n' ? { x: cx, z: cz - e } : side === 'e' ? { x: cx + e, z: cz } : { x: cx - e, z: cz }; };
const road = (i, j, di = 0, dj = 0) => ({ x: (i + di) * P, z: (j + dj) * P }); // intersection
const posOf = p => typeof p === 'string' ? POI[p] : p;

// ---------- director ----------
export const D = { active: null, waits: [], markers: [] };

function makeCtx(def, from) {
  const spawned = [];
  const m = {
    def, from, spawned, cp: 0,
    ui: G.ui, get pl() { return G.player; },
    until(fn) { return new Promise((res, rej) => D.waits.push({ fn, res, rej })); },
    wait(sec) { let t = sec; return m.until(() => (t -= G.dt) <= 0); },
    async say(lines) { for (const [who, text] of lines) { await G.ui.dialogue(who, text); m.check(); } },
    async choice(prompt, opts) { const i = await G.ui.choice(prompt, opts); m.check(); return i; },
    obj(t) { G.ui.objective(t); },
    check() { if (D.active?.ctx !== m || D.active.failed) throw FAIL; },
    car(model, p, h, o = {}) { const c = new Car(model, p.x, p.z, h, { kind: 'mission', driver: null, ...o }); c.keep = true; spawned.push(c); return c; },
    ped(p, look, o = {}) { const q = new Ped(p.x, p.z, { look, kind: 'npc' }); q.keep = true; q.state = 'idle'; q.h = o.h ?? 0; if (o.name) q.name = o.name; spawned.push(q); return q; },
    rival(model, p, h, target) {
      const c = m.car(model, p, h, { kind: 'rival', paint: 0x111111 }); c.driver = 'ai'; c.chase = { reroute: 0, path: [] }; c.topMul = .95;
      const t = makeDriver({ shirt: 0x222222 }); t.group.scale.setScalar(.9); t.group.position.set(-.38, -.35, .1); c.mesh.add(t.group);
      c.ctrl = (c, dt) => { if (c.dead) return; const tg = target?.() || G.player; chaseAI(c, dt, tg.x, tg.z, 1); };
      return c;
    },
    watch(car, msg = 'The car was wrecked.') { D.active.watch.push([car, msg]); },
    async marker(p, label, o = {}) {
      const q = posOf(p); const mk = setMarker(q.x, q.z, o.color || 0xffd23f, label, o.r || 4);
      G.ui.objective(label); G.gps = q;
      const r = o.r || 4;
      try {
        await m.until(() => {
          const pl = G.player, d = Math.hypot(pl.x - q.x, pl.z - q.z);
          if (o.timer !== undefined) { o.timer -= G.dt; G.ui.timer(o.timer); if (o.timer <= 0) { if (o.timerFail) m.fail(o.timerFail); else { o.timer = undefined; G.ui.timer(null); } } }
          if (d > r + (pl.car ? 3 : 0)) return false;
          if (o.car === true && !pl.car) return false;
          if (o.car && o.car !== true && pl.car !== o.car) return false;
          if (o.foot && pl.car) return false;
          if (o.park && pl.car && Math.abs(pl.car.speed) > 2) return false;
          if (o.press) { G.ui.prompt('Press E'); return G.actE; }
          return true;
        });
      } finally { clearMarker(mk); G.gps = null; G.ui.timer(null); G.ui.prompt(null); }
      m.check();
    },
    async enter(car, label) { const mk = setMarker(car.x, car.z, 0x38e8ff, null, 2, car); G.ui.objective(label || 'Get in the car'); G.gps = car; await m.until(() => G.player.car === car); clearMarker(mk); G.gps = null; m.check(); },
    async loseHeat(label = 'Lose the police') { G.ui.objective(label); await m.until(() => heat.level === 0); m.check(); },
    async lose(cars, label = 'Lose them', dist = 170) {
      G.ui.objective(label); let t = 0;
      await m.until(() => {
        const alive = cars.filter(c => !c.dead && !c.removed);
        const far = alive.every(c => Math.hypot(c.x - G.player.x, c.z - G.player.z) > dist);
        t = far ? t + G.dt : 0; G.ui.progress(far ? t / 4 : 0);
        return alive.length === 0 || t > 4;
      });
      G.ui.progress(null);
      for (const c of cars) { c.ctrl = null; c.driver = null; c.keep = false; }
      m.check();
    },
    async race(points, laps, rivals = []) {
      let cp = 0, lap = 1, total = points.length * laps; const n = () => (lap - 1) * points.length + cp;
      for (const r of rivals) { r.ai = { cp: 0 }; r.driver = 'ai'; r.ctrl = (c, dt) => { const p = points[c.ai.cp % points.length]; const want = Math.atan2(p.x - c.x, p.z - c.z), da = angDiff(c.h, want); c.drive(dt, Math.abs(da) > 1 && c.speed > 22 ? -.3 : 1, clamp(da * 2.4, -1, 1), Math.abs(da) > 1.1); if (Math.hypot(p.x - c.x, p.z - c.z) < 14) c.ai.cp++; }; }
      let mk = null;
      const place = () => 1 + rivals.filter(r => r.ai.cp > n() || (r.ai.cp === n() && Math.hypot(points[n() % points.length].x - r.x, points[n() % points.length].z - r.z) < Math.hypot(points[n() % points.length].x - G.player.x, points[n() % points.length].z - G.player.z))).length;
      while (n() < total) {
        const p = points[cp]; mk = setMarker(p.x, p.z, 0xff3d7f, null, 10); G.gps = p;
        await m.until(() => { G.ui.objective(`Race — Lap ${lap}/${laps} · Checkpoint ${cp + 1}/${points.length} · Position ${place()}/${rivals.length + 1}`); return Math.hypot(G.player.x - p.x, G.player.z - p.z) < 14 && G.player.car; });
        clearMarker(mk); sfx('tick'); cp++; if (cp >= points.length) { cp = 0; lap++; }
        m.check();
      }
      G.gps = null; const finalPos = 1 + rivals.filter(r => r.ai.cp >= total).length;
      for (const r of rivals) { r.ctrl = null; r.driver = null; }
      return finalPos;
    },
    cash(n) { m.earned = (m.earned || 0) + n; G.addCash(n); },
    flag(k, v = true) { G.save.flags[k] = v; },
    time(h, mm = 0) { G.clock = Math.floor(G.clock / 1440) * 1440 + h * 60 + mm; },
    tp(p, h = 0) { G.teleport(posOf(p).x, posOf(p).z, h); },
    putInCar(car) { G.player.enterCar(car, true); },
    checkpoint(n) { m.cp = n; D.active.cp = n; G.ui.toast('Checkpoint'); },
    fail(msg) { D.active.failMsg = msg; D.active.failed = true; for (const w of D.waits) w.rej(FAIL); D.waits = []; throw FAIL; },
    enemy(p, look = LOOK.thug, o = {}) { const q = new Ped(p.x, p.z, { look, kind: 'enemy' }); q.keep = true; q.state = 'idle'; q.hp = o.hp || 70; q.dmg = o.dmg || 5; q.runSpeed = o.speed || 4.6; spawned.push(q); return q; },
    follower(p, look, name) { const q = m.ped(p, look, { name }); q.state = 'follow'; q.followPlayer = true; return q; },
    async fight(list, label = 'Fight them off') {
      for (const e of list) e.state = 'chase';
      G.ui.objective(label);
      await m.until(() => { const left = list.filter(e => !e.ko).length; G.ui.objective(`${label} (${list.length - left}/${list.length})`); return left === 0; });
      m.check();
    },
    async convoy(target, dest, label, near = 12, far = 90) {
      const path = route(target.x, target.z, dest.x, dest.z); let pi = 1, lost = 0, stuck = 0, rev = 0;
      if (path.length > 1) { const [ax, az] = path[0], [bx, bz] = path[1], L = Math.hypot(bx - ax, bz - az) || 1; target.h = Math.atan2(bx - ax, bz - az); target.x = ax + (bx - ax) / L * 12 - (bz - az) / L * 3.4; target.z = az + (bz - az) / L * 12 + (bx - ax) / L * 3.4; target.vx = target.vz = 0; target.sync(); }
      target.driver = 'ai'; target.ctrl = (c, dt) => {
        if (rev > 0) { rev -= dt; c.drive(dt, -1, 0, false); return; }
        stuck = Math.abs(c.speed) < 1 ? stuck + dt : 0; if (stuck > 1.5) { stuck = 0; rev = 1.2; }
        const p = path[Math.min(pi, path.length - 1)], d = Math.hypot(p[0] - c.x, p[1] - c.z); if (d < 9 && pi < path.length - 1) pi++;
        const want = Math.atan2(p[0] - c.x, p[1] - c.z), da = angDiff(c.h, want), pd = Math.hypot(G.player.x - c.x, G.player.z - c.z);
        const top = pd < near ? 13 : 9; c.drive(dt, c.speed < (Math.abs(da) > .4 ? 5 : top) ? 1 : -.4, clamp(da * 2.4, -1, 1), false);
      };
      const mk = setMarker(target.x, target.z, 0xff3d7f, null, 3, target);
      try {
        await m.until(() => {
          const d = Math.hypot(G.player.x - target.x, G.player.z - target.z);
          G.ui.objective(`${label} · distance ${Math.round(d)} m` + (d < near ? ' — too close, back off!' : d > far ? ' — losing them!' : ''));
          G.ui.progress(clamp(1 - (d - near) / (far - near), 0, 1));
          lost = d > far || d < near * .5 ? lost + G.dt : Math.max(0, lost - G.dt);
          if (lost > 8) m.fail(d > far ? 'You lost the convoy.' : 'They spotted you.');
          return Math.hypot(target.x - dest.x, target.z - dest.z) < 14;
        });
      } finally { clearMarker(mk); G.ui.progress(null); }
      target.ctrl = null; target.driver = null; m.check();
    },
    async timing(label, hits = 3) {
      let pos = 0, dir = 1, got = 0, cool = 0;
      await m.until(() => {
        pos += dir * G.dt * 1.4; if (pos > 1 || pos < 0) { dir *= -1; pos = clamp(pos, 0, 1); }
        cool -= G.dt; G.ui.progress(pos); G.ui.prompt(`${label} — press E when the bar is in the middle (${got}/${hits})`);
        if (G.actE && cool <= 0) { cool = .3; if (Math.abs(pos - .5) < .12) { got++; sfx('tick'); } else { G.ui.toast('Missed — try again'); } }
        return got >= hits;
      });
      G.ui.progress(null); G.ui.prompt(null); m.check();
    },
    flashback(on) { G.renderer.domElement.style.filter = on ? 'sepia(.55) saturate(.55) contrast(1.1) brightness(.95)' : ''; G.flashback = on; },
    payChar(who, n) { G.save.chars[who].cash += n; },
    async stealth(guards, goal, label, opt = {}) {
      let meter = 0; const q = posOf(goal), mk = setMarker(q.x, q.z, 0x38e8ff, label, opt.r || 3); G.gps = q;
      try {
        await m.until(() => {
          const pl = G.player; let seen = 0;
          for (const g of guards) { if (g.ko) continue; const dx = pl.x - g.x, dz = pl.z - g.z, d = Math.hypot(dx, dz); const dot = (dx * Math.sin(g.h) + dz * Math.cos(g.h)) / (d || 1);
            if (d < 15 && dot > .45) seen = Math.max(seen, (15 - d) / 15 * (keys.ShiftLeft ? 1.6 : 1)); if (d < 2.5) seen = 1; }
          meter = clamp(meter + (seen ? seen * G.dt * 1.4 : -G.dt * .4), 0, 1);
          G.ui.progress(meter); G.ui.objective(`${label} · stay out of sight (${Math.round(meter * 100)}%)`);
          if (meter >= 1) m.fail('You were spotted.');
          return Math.hypot(pl.x - q.x, pl.z - q.z) < (opt.r || 3) && (!opt.press || (G.ui.prompt('Press E'), G.actE));
        });
      } finally { clearMarker(mk); G.gps = null; G.ui.progress(null); G.ui.prompt(null); }
      m.check();
    },
    patrol(p, path, look = LOOK.guard) { const g = m.ped(p, look); g.state = 'walk'; g.path = path; g.pi = 0; g.speed = 1.2; return g; },
    become(who) { G.save.chars[who].unlocked = true; G.switchTo(who, true); G.player.hp = 100; },
    passenger(car, look) { const h = makeDriver(look); h.group.scale.setScalar(.9); h.group.position.set(.42, -.35, .1); car.mesh.add(h.group); spawned.push({ remove() { car.mesh.remove(h.group); } }); return h; },
  };
  return m;
}

export function startMission(id, from = 0) {
  const def = MISSIONS.find(x => x.id === id) || SIDE.find(x => x.id === id); if (!def || D.active) return;
  const ctx = makeCtx(def, from);
  D.active = { def, ctx, cp: from, watch: [], failed: false };
  G.mission = D.active; setHeat(0);
  G.ui.missionTitle(def.id, def.title, def.where);
  def.run(ctx).then(() => finish(true)).catch(e => { if (e !== FAIL) { console.error(e); D.active.failMsg = 'Mission error: ' + e.message; } finish(false); });
}
function cleanup() {
  const a = D.active; if (!a) return;
  G.renderer.domElement.style.filter = ''; G.flashback = false;
  for (const s of a.ctx.spawned) { if (s === G.player.car) { s.keep = false; s.kind = 'parked'; continue; } s.remove?.(); }
  for (const w of D.waits) w.rej(FAIL); D.waits = [];
  for (const mk of [...D.markers]) clearMarker(mk);
  G.gps = null; G.ui.objective(''); G.ui.timer(null); G.ui.progress(null); G.ui.prompt(null);
}
function finish(ok) {
  const a = D.active; if (!a) return;
  if (ok) {
    cleanup(); D.active = null; G.mission = null;
    const s = G.save;
    if (a.def.side) { s.side = s.side || {}; s.side[a.def.id] = (s.side[a.def.id] || 0) + 1; s.activities = (s.activities || 0) + 1; sfx('pass'); G.ui.big('JOB COMPLETE', a.def.title + (a.ctx.earned ? ` · +$${a.ctx.earned.toLocaleString()}` : ''), 3); G.saveGame('auto'); return; }
    if (!s.completed.includes(a.def.id)) { s.completed.push(a.def.id); G.addCash(a.def.pay, true); s.flags['after_' + a.def.id] = true; }
    sfx('pass'); G.ui.big('MISSION PASSED', `${a.def.title} · +$${a.def.pay.toLocaleString()}`);
    a.def.after?.(); G.saveGame('auto');
  } else {
    const msg = a.failMsg || 'Mission failed.';
    cleanup(); D.active = null; G.mission = null; sfx('fail');
    G.ui.failScreen(msg, a.cp, () => startMission(a.def.id, a.cp), () => startMission(a.def.id, 0));
  }
}
export function abortMission() { if (D.active) { D.active.failMsg = 'Mission abandoned.'; D.active.failed = true; for (const w of D.waits) w.rej(FAIL); D.waits = []; } }
export function directorTick() {
  if (!D.active) return;
  for (const [car, msg] of D.active.watch) if (car.dead && !D.active.failed) { D.active.failed = true; D.active.failMsg = msg; for (const w of D.waits) w.rej(FAIL); D.waits = []; return; }
  for (const w of [...D.waits]) { let ok = false; try { ok = w.fn(); } catch (e) { w.rej(e); D.waits.splice(D.waits.indexOf(w), 1); continue; } if (ok) { D.waits.splice(D.waits.indexOf(w), 1); w.res(); } }
}
export function failActive(msg) { if (D.active && !D.active.failed) { D.active.failed = true; D.active.failMsg = msg; for (const w of D.waits) w.rej(FAIL); D.waits = []; } }

// ---------- markers (light beams) ----------
const beamGeo = new THREE.CylinderGeometry(1, 1, 60, 24, 1, true).translate(0, 30, 0);
const ringGeo = new THREE.RingGeometry(.85, 1, 40).rotateX(-Math.PI / 2);
export function setMarker(x, z, color, label, r = 4, follow) {
  const g = new THREE.Group();
  const bm = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(beamGeo, bm); beam.scale.set(r * .5, 1, r * .5);
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false })); ring.scale.setScalar(r); ring.position.y = .4;
  g.add(beam, ring); g.position.set(x, 0, z); G.scene.add(g);
  const mk = { g, x, z, color, follow, label }; D.markers.push(mk); return mk;
}
export function clearMarker(mk) { if (!mk) return; G.scene.remove(mk.g); const i = D.markers.indexOf(mk); if (i >= 0) D.markers.splice(i, 1); }
export function markerTick(t) {
  for (const mk of D.markers) {
    if (mk.follow) { mk.g.position.set(mk.follow.x, 0, mk.follow.z); mk.x = mk.follow.x; mk.z = mk.follow.z; mk.g.children[0].visible = G.player.car !== mk.follow; }
    mk.g.children[1].scale.setScalar((mk.g.children[1].userData.s ||= mk.g.children[1].scale.x) * (1 + .08 * Math.sin(t * 4)));
  }
}

// ---------- cast looks ----------
const LOOK = {
  ryan: { shirt: 0x24477a, pants: 0x2a2f3a, skin: 0xe0ac69, hair: 0x3b2414 },
  matt: { shirt: 0x6b4a2a, pants: 0x2a2a2a, skin: 0xf1c27d, hair: 0x1a1410, vest: 0xd35400 },
  jess: { shirt: 0x1a1a1a, pants: 0x2b2b38, skin: 0x8d5524, hair: 0x111111 },
  caleb: { shirt: 0x7a1f2b, pants: 0x30343a, skin: 0xc68642, cap: 0x111111 },
  diego: { shirt: 0x0f6c8c, pants: 0x1a1a1a, skin: 0xc68642, hair: 0x111 },
  denise: { shirt: 0x5a4a8a, pants: 0x30303a, skin: 0xe0ac69, hair: 0x2a1a10 },
  ethan: { shirt: 0xd35400, pants: 0x2a3a5a, skin: 0xe0ac69, hair: 0x3b2414 },
  tiana: { shirt: 0x2d5a3a, pants: 0x222, skin: 0x5c3a21, hair: 0x111, vest: 0x2d5a3a },
  thug: { shirt: 0x151515, pants: 0x151515, skin: 0xc68642, cap: 0x222222 },
  guard: { shirt: 0x2a3340, pants: 0x1a1d22, skin: 0xc68642, cap: 0x1a1d22 },
  assoc: { shirt: 0x2a2a35, pants: 0x1d1d25, skin: 0xf1c27d, hair: 0x555555 },
};
export { LOOK };

// ---------- Act I ----------
export const SIDE = [];
export const MISSIONS = [
{
  id: 'M01', title: 'Another Day in Paradise', who: 'ryan', where: 'Belleville · Morning', start: 'ryanApt', pay: 120,
  async run(m) {
    const car = m.car('Riverbend', curb(6, 1, 'w'), Math.PI, { paint: 0x6b6f75, id: 'ryanCar' }); car.owner = 'ryan'; car.hp = car.hpMax * .7; m.watch(car, "Ryan's sedan was wrecked.");
    if (m.from === 0) {
      m.time(8); m.tp('ryanApt', Math.PI);
      await m.say([['', '*BZZZT BZZZT* — 8:00 AM.'], ['Denise (voicemail)', "Hi baby, it's Mom. You coming over Sunday? Ethan keeps asking. Call me back."],
        ['DashDrop app', 'Good morning, Ryan! You have 3 deliveries queued. Balance: $42.00.'], ['Ryan', 'Forty-two dollars. Living the dream.'],
        ['Caleb (text)', 'yo. diner later? got something for you']]);
      G.ui.hint('WASD to move · Shift to run · Mouse to look · Esc for the menu');
      await m.enter(car, 'Get in your sedan');
      G.ui.hint('W/S gas & brake · A/D steer · Space handbrake · R radio · M map');
      await m.marker('coffee', 'Pick up the coffee order at Eastbank Coffee', { car: car, park: 1, r: 6 });
      await m.marker(curb(4, 0, 'e'), 'Deliver the coffee', { car: car, park: 1, r: 6, timer: 60 });
      m.cash(8); G.ui.toast('Delivery 1/3 · +$8 tip');
      await m.marker('grocery', 'Pick up groceries at Corner Basket', { car: car, park: 1, r: 6 });
      await m.marker(curb(7, -1, 's'), 'Deliver the groceries', { car: car, park: 1, r: 6, timer: 70 });
      m.cash(8); G.ui.toast('Delivery 2/3 · +$8 tip');
      m.checkpoint(1);
    } else { m.tp(curb(7, -1, 's')); m.putInCar(car); m.time(9); }
    car.sputter = 999; car.hp = Math.min(car.hp, car.hpMax * .4);
    await m.say([['', '*The engine coughs. The car shudders.*'], ['Ryan', "No no no. Not today, come on."]]);
    await m.marker(curb(6, -1, 'n'), 'Limp the car to the safe parking spot', { car: car, park: 1, r: 5 });
    await m.marker(curb(5, -2, 'e'), 'Deliver the last package on foot', { foot: 1, r: 2.5 });
    await m.say([['Customer', "You're twenty minutes late."], ['Ryan', 'Yeah. My car and I are going through some things.']]);
    await m.marker('diner', 'Meet Caleb at the Lakeside Diner', { foot: 0, r: 4 });
    m.ped({ x: POI.diner.x + 2, z: POI.diner.z - 1.5 }, LOOK.caleb, { h: Math.PI });
    await m.say([['DashDrop app', 'Your contractor account has been suspended due to late delivery.'], ['Ryan', 'Of course it has.'],
      ['Caleb', "Rough morning? I might have something. One job. Easy money."], ['Ryan', 'How bad is it?'], ['Caleb', 'Depends how much you like being broke.'], ['Ryan', "...Fine. I'm listening."]]);
    car.sputter = 0; car.hp = car.hpMax; G.player.ownCar('ryan', car);
  },
},
{
  id: 'M02', title: 'Friends with Benefits', who: 'ryan', where: 'Southside · Afternoon', start: 'southgate', pay: 450,
  async run(m) {
    const lot = POI.southgate;
    const sc = m.car('Peregrine', { x: lot.cx + 10, z: lot.cz + 8 }, Math.PI / 2, { paint: 0xc8a24a });
    m.watch(sc, 'The sports car was wrecked.');
    if (m.from === 0) {
      m.time(14);
      const caleb = m.ped({ x: lot.x - 2, z: lot.z }, LOOK.caleb, { h: Math.PI }), matt = m.ped({ x: lot.x + 2, z: lot.z }, LOOK.matt, { h: Math.PI });
      await m.say([['Caleb', "Ryan, Matt. Matt, Ryan. He drives."], ['Matt', "You brought me a kid with a sedan held together by hope?"], ['Caleb', "He's good. Trust me."],
        ['Matt', "Paperwork says recovery. Gold coupe in the lot. Get it to my garage in one piece."], ['Ryan', 'Recovery. Sure. Totally normal word.']]);
      await m.marker({ x: sc.x - 3, z: sc.z }, 'Inspect the gold sports car (E)', { foot: 1, press: 1, r: 2.5 });
      await m.say([['Ryan', 'Keys in the visor. That is... convenient.']]);
      await m.enter(sc, 'Get in the sports car');
      m.checkpoint(1);
    } else { m.time(14); m.putInCar(sc); }
    const tow = m.car('Towmaster', { x: sc.x - 15, z: sc.z }, Math.PI / 2, { paint: 0xd35400 }); tow.driver = 'ai'; tow.chase = { reroute: 0, path: [] };
    tow.ctrl = (c, dt) => { const d = Math.hypot(G.player.x - c.x, G.player.z - c.z); if (d > 18) chaseAI(c, dt, G.player.x, G.player.z, .8); else c.drive(dt, c.speed > 2 ? -1 : 0, 0, false); };
    m.passenger(tow, LOOK.matt);
    const r1 = m.rival('Ironclad', { x: lot.cx - 40, z: lot.cz + 40 }, 0); const r2 = m.rival('Forge', { x: lot.cx + 60, z: lot.cz - 40 }, Math.PI);
    await m.say([['Matt (phone)', "Company security's on the lot. Don't stop, don't argue. Just drive."]]);
    const pts = [road(0, 6), road(-2, 6), road(-2, 4), road(0, 3)];
    for (let i = 0; i < pts.length; i++) await m.marker(pts[i], `Shake security — checkpoint ${i + 1}/${pts.length}`, { car: sc, r: 12 });
    await m.lose([r1, r2], 'Lose the security cars', 140);
    await m.marker('towyard', "Deliver the car to Matt's garage", { car: sc, park: 1, r: 7 });
    const clean = sc.hp > sc.hpMax * .8; if (clean) { m.cash(150); G.ui.toast('Clean-drive bonus · +$150'); }
    await m.say(clean ? [['Matt', "Not a scratch. Huh."], ['Ryan', 'Was that a compliment?'], ['Matt', "Don't get used to it."]] :
      [['Matt', "*runs a hand over the dented bumper* You drive like somebody who's got nothing to lose. That's not a compliment."]]);
    await m.say([['Ryan', 'So... is there more work?'], ['Matt', "Maybe. Come by the yard. Early."]]);
    m.flag('matt_contact');
  },
},
{
  id: 'M03', title: 'The Towman', who: 'ryan', where: 'Southside / Metro East · Morning', start: 'towyard', pay: 300,
  async run(m) {
    const y = POI.towyard;
    const tow = m.car('Towmaster', { x: y.cx + 12, z: y.cz + 10 }, Math.PI, { paint: 0xd35400 }); m.watch(tow, 'The tow truck was wrecked.');
    let stalled;
    if (m.from === 0) {
      m.time(8);
      m.ped({ x: y.x + 2, z: y.z }, LOOK.matt, { h: Math.PI });
      await m.say([['Matt', "Trial shift. Customer's sedan died on the east side. Another one wants a refund for a tow from March. Ignore that one."],
        ['Matt', '*tosses keys* First honest paycheck you’ve seen in weeks. Don’t make it weird.']]);
      await m.enter(tow, 'Get in the tow truck');
      stalled = m.car('Avenue', curb(5, 3, 'n'), Math.PI / 2, { paint: 0x8c9096 }); stalled.hp = 30;
      await m.marker({ x: stalled.x - stalled.fx * 6, z: stalled.z - stalled.fz * 6 }, 'Back the tow truck up to the stalled sedan', { car: tow, park: 1, r: 6 });
      G.ui.prompt('Press E to hook up'); await m.until(() => G.actE); G.ui.prompt(null);
      G.hook(tow, stalled); sfx('door');
      await m.marker('riverline', 'Bring the sedan to Riverline Garage', { car: tow, park: 1, r: 8 });
      G.unhook(tow);
      const cust = m.ped({ x: POI.riverline.x + 3, z: POI.riverline.z }, {}, { h: Math.PI });
      await m.say([['Customer', 'Took you long enough. What do I owe?']]);
      const c = await m.choice('Answer the customer', ['Calm: "Shop will call you with a quote. Sorry for the wait."', 'Sarcastic: "Your eternal gratitude, plus parts and labor."']);
      if (c === 0) { m.cash(40); await m.say([['Customer', "...Fine. Thanks. Here's something for your trouble."]]); G.ui.toast('Tip · +$40'); }
      else await m.say([['Customer', 'Funny guy. Real funny.']]);
      m.checkpoint(1);
    } else { m.time(9); m.tp('riverline'); m.putInCar(tow); }
    const second = m.car('Trailmark', road(-1, 0, .5, 0), Math.PI / 2, { paint: 0x2d5a3a });
    second.z += 3.4;
    await m.marker({ x: second.x - second.fx * 6, z: second.z - second.fz * 6 }, 'Second call: a stalled SUV on a busy downtown road', { car: tow, park: 1, r: 6 });
    G.ui.prompt('Press E to hook up'); await m.until(() => G.actE); G.ui.prompt(null);
    G.hook(tow, second);
    await m.marker({ x: y.cx - 10, z: y.cz + 12 }, 'Drop the SUV in the marked bay at the tow yard', { car: tow, park: 1, r: 6 });
    G.unhook(tow);
    await m.marker({ x: y.x, z: y.z - 1 }, "Return the keys to Matt's office", { foot: 1, r: 2.5 });
    await m.say([['', "*A family photo sits on Matt's desk — a woman, a little girl. Matt turns it face down.*"], ['Matt', "You show up tomorrow, you get paid tomorrow. That's the deal."]]);
    m.flag('towing_tutorial');
  },
},
{
  id: 'M04', title: 'Manchester After Dark', who: 'ryan', where: 'Southside · Night', start: 'meet', pay: 400,
  async run(m) {
    const lot = POI.meet;
    m.time(22);
    const diego = m.ped({ x: lot.x + 3, z: lot.z }, LOOK.diego, { h: Math.PI });
    await m.say([['Matt (phone)', "Car meet? Don't confuse a fast car with a career, kid."], ['Diego', 'So you are the delivery guy Caleb keeps talking about.'],
      ['Diego', 'Three laps around the neighborhood. Checkpoints only. Win, and people here learn your name.']]);
    const ch = await m.choice('Pick your car', ['Take Diego\'s loaner (Redline coupe)', G.player.lastCar && !G.player.lastCar.dead ? 'Use your current car' : 'Use your current car (none nearby — loaner)']);
    let car = ch === 1 && G.player.lastCar && !G.player.lastCar.dead ? G.player.lastCar : null;
    if (!car) car = m.car('Redline', { x: lot.cx, z: lot.cz + 14 }, Math.PI / 2, { paint: 0x9a1b1b });
    car.x = lot.cx - 6; car.z = (6 + 1) * P + 3.4; car.h = Math.PI / 2; car.vx = car.vz = 0; car.sync();
    diego.remove();
    const rivals = [m.car('Vortex', { x: lot.cx - 6, z: 7 * P - 3.4 }, Math.PI / 2, { paint: 0x0f6c8c }), m.car('Outlaw', { x: lot.cx - 18, z: 7 * P + 3.4 }, Math.PI / 2, { paint: 0x111 }), m.car('Arrow', { x: lot.cx - 18, z: 7 * P - 3.4 }, Math.PI / 2, { paint: 0xe8e8ea })];
    for (const r of rivals) { r.driver = 'ai'; r.topMul = .82; m.passenger(r, LOOK.diego); }
    rivals[0].topMul = .9;
    m.putInCar(car); m.watch(car, 'Your car was wrecked.');
    G.ui.big('3', '', .8); await m.wait(1); G.ui.big('2', '', .8); await m.wait(1); G.ui.big('1', '', .8); await m.wait(1); G.ui.big('GO!', '', .8);
    const loop = [road(0, 7), road(0, 5), road(-3, 5), road(-3, 7)];
    const place = await m.race(loop, 3, rivals);
    m.checkpoint(1); G.save.flags.m04_place = place;
    G.ui.big(place === 1 ? '1ST PLACE' : `FINISHED ${place}${['', 'ST', 'ND', 'RD', 'TH'][place]}`, '', 2);
    await m.say([['Diego (radio)', 'Cops! Somebody called it in. Scatter!']]);
    setHeat(2);
    await m.loseHeat('Lose the police');
    await m.marker('towyard', 'Meet Diego at the tow yard', { car: true, park: 1, r: 8 });
    m.ped({ x: POI.towyard.x + 2, z: POI.towyard.z }, LOOK.diego, { h: Math.PI }); m.ped({ x: POI.towyard.x - 2, z: POI.towyard.z }, LOOK.matt, { h: Math.PI });
    await m.say(place === 1 ? [['Diego', 'Okay, delivery guy. Okay. You can come back.']] : [['Diego', 'Not bad for a rookie. Next time, try passing people.']]);
    const fleet = m.car('Chancellor', road(-1, 5, .3, 0), Math.PI / 2, { paint: 0x111214 }); fleet.z += 3.4; fleet.driver = 'ai'; fleet.ctrl = (c, dt) => c.drive(dt, c.speed < 7 ? 1 : 0, 0, false);
    await m.wait(1.5);
    await m.say([['', '*A black fleet sedan rolls past with a small silver company mark. Matt goes still.*'], ['Ryan', 'My old shop detailed a car with that exact mark. Fleet account.'],
      ['Matt', 'Tell me you kept the invoices.'], ['Ryan', "Tell me why you're suddenly interested."]]);
    m.flag('fleet_recognized');
  },
},
{
  id: 'M05', title: 'Repossession', who: 'ryan', where: 'Downtown / Metro East · Afternoon', start: 'towyard', pay: 600,
  async run(m) {
    m.time(15);
    const lots = [POI.lotA, POI.lotB, POI.lotC], answer = 1;
    const desc = ['Black Chancellor · silver "HS" mark · ID HS-0412', 'Black Chancellor · silver "HS" mark · ID HS-0419', 'Black Chancellor · no mark · ID GR-0419'];
    const cand = lots.map((l, i) => m.car('Chancellor', { x: l.cx - 10 + i * 0, z: l.cz + 4 }, Math.PI / 2, { paint: 0x111214 }));
    if (m.from === 0) {
      m.ped({ x: POI.towyard.x + 2, z: POI.towyard.z }, LOOK.matt, { h: Math.PI });
      await m.say([['Matt', 'Fleet recovery assignment. Three candidates around town, one is ours.'], ['Matt', 'Clue card: black Chancellor, silver company mark, inventory ID HS-0419.'], ['Ryan', 'Same logo from the car meet.'], ['Matt', "Just find the car."]]);
      G.ui.card('CLUE CARD', 'Black Chancellor sedan<br>Silver company mark: <b>HS</b><br>Inventory ID: <b>HS-0419</b>');
      let found = false;
      while (!found) {
        const near = await new Promise(async (res, rej) => {
          const mks = cand.map((c, i) => setMarker(c.x, c.z, 0x38e8ff, null, 4)); G.ui.objective('Inspect the candidate cars at the three marked lots (E)');
          try {
            await m.until(() => { for (let i = 0; i < 3; i++) if (!G.player.car && Math.hypot(G.player.x - cand[i].x, G.player.z - cand[i].z) < 4.5) { G.ui.prompt('Press E to inspect'); if (G.actE) { G._insp = i; return true; } return false; } G.ui.prompt(null); return false; });
            res(G._insp);
          } catch (e) { rej(e); } finally { mks.forEach(clearMarker); G.ui.prompt(null); }
        });
        const pickIt = await m.choice(`Candidate ${near + 1}: ${desc[near]}`, ['This is the one — take it', 'Not this one']);
        if (pickIt === 0) { if (near === answer) found = true; else G.ui.toast("That doesn't match the clue card. Check again."); }
      }
      m.checkpoint(1);
      m.putInCar(cand[answer]);
    } else { m.tp({ x: cand[answer].x - 4, z: cand[answer].z }); m.putInCar(cand[answer]); }
    m.watch(cand[answer], 'The fleet car was wrecked.');
    await m.marker('riverline', 'Bring the fleet car to Riverline Garage', { car: cand[answer], park: 1, r: 8 });
    m.ped({ x: POI.riverline.x + 2, z: POI.riverline.z }, LOOK.tiana, { h: Math.PI });
    await m.say([['Tiana', "Matt said you'd be by. Let's see what got left in the glovebox."]]);
    let ok = false;
    while (!ok) {
      const c = await m.choice('Papers in the car — which one matters?', ['Oil change receipt — Metro Auto Parts', 'Parking ticket — Civic Garage', 'Transfer schedule — HARBORSTONE HOLDINGS, “Riverfront parcel 7”', 'Fast food napkin with a phone number']);
      ok = c === 2; if (!ok) G.ui.toast('Tiana: "Nah. Something with a company name on it."');
    }
    m.ped({ x: POI.riverline.x - 2, z: POI.riverline.z }, LOOK.matt, { h: Math.PI });
    await m.say([['Ryan', 'Harborstone. "Riverfront parcel seven."'], ['', '*Matt goes quiet.*'], ['Matt', "That name doesn't belong anywhere near you."], ['', '*Ryan snaps a photo of the document before Matt can pocket it.*']]);
    m.flag('harborstone_document'); G.save.evidence.harborstone_document = true;
  },
},
{
  id: 'M06', title: 'The Family Business', who: 'ryan', where: 'Belleville · Evening', start: 'delvin', pay: 100,
  async run(m) {
    const oc = G.player.ownedCar('ryan'), car = oc && Math.hypot(oc.x - POI.delvin.x, oc.z - POI.delvin.z) < 80 ? oc : m.car('Riverbend', curb(7, 4, 's'), Math.PI / 2, { paint: 0x6b6f75 });
    if (m.from === 0) {
      m.time(18, 30);
      const mom = m.ped({ x: POI.delvin.x - 1.5, z: POI.delvin.z }, LOOK.denise, { h: Math.PI }), eth = m.ped({ x: POI.delvin.x + 1.5, z: POI.delvin.z }, LOOK.ethan, { h: Math.PI });
      const lurk = m.ped({ x: POI.delvin.x + 18, z: POI.delvin.z + 6 }, LOOK.thug, { h: -Math.PI / 2 });
      await m.say([['Denise', 'There he is! You look tired, baby. You eating?'], ['Ethan', 'Ryan! Can you help me with the car? I got a Finch, it barely starts.'],
        ['Ryan', "Work's good. It's... towing. Recovery. It's fine."], ['Denise', "Mm-hm. Who's that man across the street? Look at his knuckles."], ['', '*The man walks away before Ryan can cross the street.*']]);
      lurk.state = 'walk'; lurk.target = [lurk.x + 60, lurk.z];
      await m.say([['Denise', 'Go get dinner from Corner Basket, take your brother to the parts store. Then come back. Go.']]);
      eth.remove();
      await m.enter(car, 'Get in your car');
      const e2 = m.passenger(car, LOOK.ethan);
      await m.marker('grocery', 'Pick up dinner at Corner Basket', { car: true, park: 1, r: 6 });
      await m.marker('parts', 'Take Ethan to Metro Auto Parts', { car: true, park: 1, r: 6 });
      await m.say([['Ethan', "They had the spark plugs! You're gonna show me how, right?"], ['Ryan', 'Sunday. Promise.']]);
      await m.marker('delvin', 'Bring Ethan and dinner home', { car: true, park: 1, r: 7 });
      await m.say([['Neighbor (phone)', "Ryan? It's Mrs. Alvarez from 2B. Your door's wide open. Somebody's been in your place."]]);
      await m.marker('ryanApt', 'Get to your apartment', { car: true, r: 7 });
      m.checkpoint(1);
    } else { m.time(19, 30); m.tp('ryanApt'); }
    const A = POI.ryanApt;
    await m.marker({ x: A.x, z: A.z - 1 }, 'Inspect the damaged door (E)', { foot: 1, press: 1, r: 2.5 });
    await m.say([['Ryan', "Lock's busted. Papers everywhere. They went through the old shop files."]]);
    const items = [{ x: A.x + 6, z: A.z - 3 }, { x: A.x - 7, z: A.z - 2 }, { x: A.x + 2, z: A.z + 4 }];
    for (let i = 0; i < 3; i++) { await m.marker(items[i], `Collect your personal items (${i}/3)`, { foot: 1, r: 1.8, color: 0x7cff6b }); sfx('pickup'); }
    await m.say([['Ryan (phone)', 'Matt. Someone broke into my place.'], ['Matt', "Don't touch anything else. I'm on my way. Ryan — is anybody still there?"]]);
    const t1 = m.ped({ x: A.x - 12, z: A.z + 6 }, LOOK.thug, { h: Math.PI / 2 }), t2 = m.ped({ x: A.x - 14, z: A.z + 3 }, LOOK.thug, { h: Math.PI / 2 });
    await m.say([['Intruder', 'You the detail guy? We want the fleet invoices. All of them.']]);
    const c = await m.choice('What do you do?', ['De-escalate: "They\'re gone. Shop records got tossed when I closed."', 'Get out: run for the car and drive']);
    if (c === 0) {
      await m.say([['Intruder', "...You'd better be telling the truth."], ['', '*They leave. One has a tattoo — a crown over a wheel.*']]);
      t1.state = t2.state = 'walk'; t1.target = [t1.x - 80, t1.z]; t2.target = [t2.x - 80, t2.z]; m.flag('m06_deescalated');
    } else {
      const myCar = G.player.lastCar && !G.player.lastCar.dead ? G.player.lastCar : m.car('Riverbend', curb(6, 1, 'w'), Math.PI, { paint: 0x6b6f75 });
      await m.enter(myCar, 'Get to your car!');
      const r = m.rival('Breaker', { x: A.cx - 60, z: A.cz + 30 }, Math.PI / 2);
      await m.lose([r], 'Lose the intruders', 150);
      m.flag('m06_getaway');
    }
    await m.marker('overlook', 'Meet Matt at the Eastbank Overlook', { r: 8 });
    m.ped({ x: POI.overlook.x + 2, z: POI.overlook.z }, LOOK.matt, { h: Math.PI });
    await m.say([['Matt', 'Crown over a wheel? I know that crew. You stay somewhere else tonight.'], ['Ryan (phone)', "Mom? I'm fine. I'm... actually, I might need some help."], ['Denise', "For once, that's a sensible thing to say."]]);
    m.flag('intruder_mark');
  },
},
{
  id: 'M07', title: 'An Offer You Can Refuse', who: 'ryan', where: 'Downtown · Night', start: 'villa', pay: 700,
  async run(m) {
    const V = POI.villa;
    let route2 = 0;
    if (m.from === 0) {
      m.time(21);
      m.ped({ x: V.x + 2, z: V.z }, LOOK.assoc, { h: Math.PI });
      await m.say([['Associate', 'Ryan Delvin. "Delvin Detail." Cute name for a shop that closed.'], ['Ryan', 'Who are you?'], ['Associate', 'A friend of a friend. One simple delivery. A sealed envelope to the Bridgeview Hotel. You get paid either way.'], ['Ryan', "...And if I want to know what you know?"], ['Associate', 'Then deliver it.']]);
      const c = await m.choice('How do you deliver it?', ['Direct: straight to the Bridgeview Hotel', 'Cautious: loop through two quiet checkpoints first']);
      route2 = c; m.flag('m07_cautious', c === 1);
      const car = G.player.lastCar && !G.player.lastCar.dead ? G.player.lastCar : m.car('Avenue', { x: V.cx + 10, z: V.cz + 20 }, Math.PI / 2, { paint: 0x24314a });
      if (!G.player.car) await m.enter(car, 'Get in a car');
      if (c === 1) {
        await m.marker(road(-2, 0), 'Cautious route — checkpoint 1/2', { car: true, r: 12 });
        await m.say([['Ryan', 'Nobody behind me. Weird. Feels worse.']]);
        await m.marker(road(-3, 1), 'Cautious route — checkpoint 2/2', { car: true, r: 12 });
      }
      await m.marker('hotel', 'Deliver the envelope at the Bridgeview Hotel', { r: 5 });
      m.ped({ x: POI.hotel.x + 2, z: POI.hotel.z }, LOOK.assoc, { h: Math.PI });
      await m.say([['Contact', "Keep the money talk. Where's the black sedan from your old shop? The fleet car."], ['Ryan', "What? I don't— that's what this is about?"], ['Contact', 'Wrong answer.']]);
      m.checkpoint(1);
    } else { m.time(21, 30); m.tp('hotel'); const car = m.car('Avenue', { x: POI.hotel.x - 6, z: POI.hotel.z + 3 }, Math.PI / 2, { paint: 0x24314a }); m.putInCar(car); }
    const H = POI.hotel;
    if (!G.player.car) { const near = G.player.lastCar && !G.player.lastCar.dead ? G.player.lastCar : m.car('Avenue', { x: H.x - 6, z: H.z + 4 }, Math.PI / 2, { paint: 0x24314a }); await m.enter(near, 'Get back in the car — now'); }
    const r1 = m.rival('Striker', { x: H.cx + 70, z: H.cz }, -Math.PI / 2), r2 = m.rival('Ridgeline', { x: H.cx - 70, z: H.cz + 40 }, Math.PI / 2);
    await m.marker('towyard', 'Escape to the tow yard before they box you in', { car: true, r: 9, timer: 150, timerFail: 'They boxed you in.' });
    await m.lose([r1, r2], 'Shake the last of them', 120);
    await m.say([['Associate (phone)', "Next time Mr. Moretti asks for something, you'll know not to make him ask twice."], ['Ryan (phone)', "Matt. Who is Moretti? And don't say \"nobody.\""]]);
    m.flag('moretti_named'); m.flag('fleet_targeted');
  },
},
{
  id: 'M08', title: 'Crossing Over', who: 'ryan', where: 'Mississippi crossing · Night', start: 'riverline', pay: 900,
  async run(m) {
    const R = POI.riverline;
    const car = m.car('Meridian', { x: R.cx - 8, z: R.cz + 22 }, -Math.PI / 2, { paint: 0x3a3f47 });
    m.watch(car, 'The car was wrecked.');
    if (m.from === 0) {
      m.time(23);
      const matt = m.ped({ x: R.x + 2, z: R.z }, LOOK.matt, { h: Math.PI });
      await m.say([['Matt', "Get out of town tonight. Your mom's place, anywhere. Not your apartment."], ['Ryan', "I'm not leaving you here with whoever they—"], ['', '*Headlights. Three cars swing into the lot.*'], ['Matt', 'Keys! You drive!']]);
      matt.remove();
      await m.enter(car, 'Get in — you drive');
      m.passenger(car, LOOK.matt);
      G.ui.hint('Q — Road Focus: slows time for finer control while driving (Ryan\'s ability)');
      const rs = [m.rival('Ironclad', { x: R.cx + 60, z: R.cz }, -Math.PI / 2), m.rival('Breaker', { x: R.cx + 50, z: R.cz + 40 }, -Math.PI / 2), m.rival('Overland', { x: R.cx + 20, z: R.cz - 60 }, 0)];
      await m.say([['Matt', 'West bridge! Get us across the river!']]);
      await m.marker({ x: 320, z: 240 }, 'Get to the south bridge', { car, r: 12 });
      await m.marker({ x: 160, z: 240 }, 'Cross the river', { car, r: 12 });
      for (const r of rs) if (!r.dead) { r.ctrl = null; r.driver = null; }
      m.checkpoint(1);
    } else { m.time(23, 30); m.tp({ x: 140, z: 243 }, -Math.PI / 2); m.putInCar(car); car.h = -Math.PI / 2; m.passenger(car, LOOK.matt); }
    await m.say([['Matt', "Bridge cams. Police'll be on this in a minute."]]);
    setHeat(2);
    const r3 = m.rival('Vortex', { x: 60, z: 160 }, Math.PI), r4 = m.rival('Outlaw', { x: 0, z: 320 }, Math.PI);
    await m.marker(road(-1, -2), 'Head north through downtown', { car, r: 12 });
    await m.marker('safehouse', "Get to Matt's safehouse", { car, park: 1, r: 9 });
    if (heat.level) await m.loseHeat('Lose the police before going inside');
    for (const r of [r3, r4]) { r.ctrl = null; r.driver = null; }
    await m.say([['Matt', 'Seven years ago. An armored transfer on the Illinois side. Thirty-eight million dollars. It went wrong, and my friend Danny didn’t come home.'],
      ['Ryan', 'You said you worked towing.'], ['Matt', 'I do now.'], ['', '— Across town, a woman studies a photo of a black fleet sedan. —'], ['Jessica', 'So somebody finally found it.']]);
    m.flag('matt_past_known');
  },
  after() { G.ui.big('ACT I COMPLETE', 'Small Money, Big Problems · Next: Act II — The Ghosts of 2019', 5); },
},
];
export { curb, road, makeCtx };
