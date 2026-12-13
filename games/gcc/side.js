// Gateway City Crime — properties, businesses and repeatable side jobs.
import { G, P, POI, fmtMoney, pick } from './core.js';
import { SIDE, LOOK, D, startMission, setMarker, clearMarker, road } from './missions.js';
import { sfx } from './audio.js';

const walk = (id, dx = 0) => ({ x: POI[id].x + dx, z: POI[id].z });
const lane = (id, dx = 0) => ({ x: POI[id].cx + dx, z: (POI[id].b[1] + 1) * P + 3.4 });
const done = id => G.save.completed.includes(id);

// ---------- properties (bible table; locations mapped onto existing city blocks) ----------
export const PROPS = [
  { id: 'B01', name: "Nina's Detail Partnership", at: 'parts', dx: 12, gate: 'M18', price: 8000, income: 450, perk: 'Cosmetic service discount' },
  { id: 'B02', name: 'Southgate Diner share', at: 'southgate', dx: 12, gate: 'M19', price: 12000, income: 550, perk: 'Food stop: press E to heal' },
  { id: 'B03', name: 'Nightline Shuttle', at: 'shuttle', dx: -12, gate: 'M21', price: 16000, income: 700, perk: 'Shuttle fares pay +50%' },
  { id: 'B04', name: 'RiverBeat Studio stake', at: 'studio', dx: 12, gate: 'M24', price: 21000, income: 800, perk: 'Radio requests' },
  { id: 'B05', name: 'King Freight partnership', at: 'depot', dx: -12, gate: 'M30', price: 30000, income: 1000, perk: 'Deliveries pay +50%' },
  { id: 'B06', name: 'Gateway Motor Works', at: 'lotB', dx: 12, gate: 'M33', price: 40000, income: 1250, perk: 'Free repairs: press E in a car' },
  { id: 'P01', name: 'Eastbank Garage', at: 'ryanApt', dx: 12, gate: 'M08', price: 2500, perk: '4 vehicle slots' },
  { id: 'P02', name: 'Southside Storage', at: 'rec', dx: -14, gate: 'M09', price: 4500, perk: '6 vehicle slots' },
  { id: 'P03', name: 'West End Apartment', at: 'jessApt', dx: 12, gate: 'M16', price: 11000, perk: 'Safehouse: press E to sleep and save', safe: 1 },
  { id: 'P04', name: 'Industrial Workshop', at: 'lotC', dx: 12, gate: 'M21', price: 15000, perk: '8 slots, repair bay: press E in a car', repair: 1 },
  { id: 'P05', name: 'Downtown Loft', at: 'hotel', dx: 12, gate: 'M27', price: 28000, perk: 'Safehouse with skyline view', safe: 1 },
  { id: 'P06', name: 'Riverfront Residence', at: 'harbor', dx: -14, gate: 'M40', price: 60000, perk: 'Safehouse, trophy wall', safe: 1 },
];
PROPS.find(p => p.id === 'B06').repair = 1; PROPS.find(p => p.id === 'B02').heal = 1;

// ---------- side jobs ----------
const JOBS = [
  { id: 'S-RACE', name: 'Street Race', at: 'meet', dx: 14, gate: 'M06', hint: '1st $600 · 2nd $250' },
  { id: 'S-TOW', name: 'Tow Job', at: 'towyard', dx: 14, gate: 'M09', who: 'matt', hint: '$300 per tow' },
  { id: 'S-FREIGHT', name: 'Freight Delivery', at: 'depot', dx: 14, gate: 'M12', hint: 'Pays by distance' },
  { id: 'S-SHUTTLE', name: 'Shuttle Fares', at: 'shuttle', dx: 14, gate: 'M21', hint: '3 fares' },
];
const ROUTES = [
  [road(0, 7), road(2, 7), road(2, 5), road(0, 5), road(-2, 5), road(-2, 7)],
  [road(-4, 3), road(-2, 3), road(-2, 1), road(-4, 1), road(-6, 1), road(-6, 3)],
  [road(4, 1), road(6, 1), road(6, -1), road(4, -1), road(4, -3), road(6, -3)],
];
const STOPS = ['coffee', 'grocery', 'diner', 'parts', 'southgate', 'pool', 'arcade', 'villa', 'civic', 'studio', 'hotel', 'gym', 'clinic', 'rec', 'cafe', 'terminal'];
const owns = id => G.save.props?.[id];
const boost = id => owns(id) ? 1.5 : 1;

SIDE.push(
{
  id: 'S-RACE', side: true, title: 'Street Race', where: 'Manchester Car Meet', pay: 0,
  async run(m) {
    const n = (G.save.side?.['S-RACE'] || 0) % ROUTES.length, pts = ROUTES[n], s = pts[0], h = Math.atan2(pts[1].x - s.x, pts[1].z - s.z);
    const car = m.car(pick(['Vesper', 'Tempest', 'Striker']), { x: s.x - Math.sin(h) * 14, z: s.z - Math.cos(h) * 14 }, h, { paint: 0xffd23f });
    const rivals = [0, 1].map(i => { const r = m.car(['Tempest', 'Striker'][i], { x: car.x - Math.sin(h) * (8 + i * 8) + Math.cos(h) * 3.4, z: car.z - Math.cos(h) * (8 + i * 8) - Math.sin(h) * 3.4 }, h, { paint: [0xd35400, 0x111111][i] }); r.driver = 'ai'; r.topMul = .82; return r; });
    m.putInCar(car); m.watch(car, 'Your race car was wrecked.');
    G.ui.big('3', '', .8); await m.wait(1); G.ui.big('2', '', .8); await m.wait(1); G.ui.big('GO!', '', .8);
    const place = await m.race(pts, 2, rivals);
    G.ui.big(place === 1 ? '1ST PLACE' : `FINISHED #${place}`, '', 2);
    m.cash(place === 1 ? 600 : place === 2 ? 250 : 0);
  },
},
{
  id: 'S-TOW', side: true, title: 'Tow Job', where: 'Schatterbrand Towing', pay: 0,
  async run(m) {
    const truck = m.car('Towmaster', lane('towyard', 4), Math.PI / 2, { paint: 0xd35400 });
    await m.enter(truck, 'Get in the tow truck');
    const at = pick(STOPS); const wreck = m.car(pick(['Avenue', 'Meridian', 'Ridgeline']), lane(at, -8), Math.PI / 2, { paint: 0x777777 }); wreck.hp = 5;
    await m.marker(lane(at, -16), `Drive to the breakdown near ${POI[at].name}`, { car: truck, r: 10 });
    await m.timing('Hook up the car', 2);
    wreck.remove?.(); m.passenger(truck, {});
    await m.marker(lane('towyard'), 'Tow it back to the yard', { car: truck, park: 1, r: 10, timer: 120, timerFail: 'The customer cancelled.' });
    m.cash(300);
  },
},
{
  id: 'S-FREIGHT', side: true, title: 'Freight Delivery', where: 'Darius Freight', pay: 0,
  async run(m) {
    const van = m.car('CargoMax', lane('depot', 4), Math.PI / 2, { paint: 0x3a3f47 }); m.watch(van, 'The cargo was destroyed.');
    await m.enter(van, 'Get in the delivery van');
    const to = pick(STOPS), d = Math.hypot(POI[to].x - van.x, POI[to].z - van.z);
    await m.marker(lane(to), `Deliver to ${POI[to].name}`, { car: van, park: 1, r: 10, timer: Math.round(d / 11 + 25), timerFail: 'Late delivery — the client refused it.' });
    const cond = Math.max(.3, van.hp / van.hpMax);
    m.cash(Math.round((150 + d * 1.6) * cond * boost('B05') / 10) * 10);
    if (cond < .9) G.ui.toast(`Cargo damaged — paid ${Math.round(cond * 100)}%`);
  },
},
{
  id: 'S-SHUTTLE', side: true, title: 'Shuttle Fares', where: 'Nightline Shuttle', pay: 0,
  async run(m) {
    const bus = m.car('Avenue', lane('shuttle', 4), Math.PI / 2, { paint: 0xf2f2f2 }); m.watch(bus, 'The shuttle was wrecked.');
    await m.enter(bus, 'Get in the shuttle');
    for (let i = 0; i < 3; i++) {
      const a = pick(STOPS); let b = pick(STOPS); while (b === a) b = pick(STOPS);
      const q = m.ped(walk(a, -4), {}, { h: Math.PI });
      await m.marker(lane(a, -4), `Fare ${i + 1}/3: pick up at ${POI[a].name}`, { car: bus, park: 1, r: 9 });
      q.remove?.(); m.passenger(bus, {});
      const d = Math.hypot(POI[b].x - POI[a].x, POI[b].z - POI[a].z);
      await m.marker(lane(b), `Fare ${i + 1}/3: drop off at ${POI[b].name}`, { car: bus, park: 1, r: 9, timer: Math.round(d / 11 + 25), timerFail: 'The passenger got out and walked.' });
      m.cash(Math.round((60 + d * .8) * boost('B03') / 5) * 5);
    }
  },
},
);

// ---------- tick: markers, prompts, business cycles ----------
const live = new Map(); // id -> marker
const spots = () => [...PROPS.map(p => ({ ...p, kind: 'prop' })), ...JOBS.map(j => ({ ...j, kind: 'job' }))];
export function sideTick(rdt) {
  const s = G.save; s.props = s.props || {}; s.biz = s.biz || { t: 0, acts: 0 };
  // business cycles: 30 min of free roam, or every 2 completed activities; cap 3 uncollected
  if (!D.active) s.biz.t += rdt;
  let cycles = 0; if (s.biz.t >= 1800) { s.biz.t -= 1800; cycles++; }
  if ((s.activities || 0) - s.biz.acts >= 2) { s.biz.acts += 2; cycles++; }
  if (cycles) for (const p of PROPS) if (p.income && s.props[p.id]) s.props[p.id].pending = Math.min(3, s.props[p.id].pending + cycles);
  if (D.active) { for (const [k, mk] of live) clearMarker(mk); live.clear(); return; }
  const pl = G.player; let near = null;
  for (const sp of spots()) {
    if (!done(sp.gate)) continue;
    const q = walk(sp.at, sp.dx), d = Math.hypot(pl.x - q.x, pl.z - q.z), own = sp.kind === 'prop' && s.props[sp.id];
    G.blips.push({ x: q.x, z: q.z, color: sp.kind === 'job' ? '#b06bff' : own ? '#38e8ff' : '#7cff6b', label: sp.kind === 'job' ? '◆' : '$' });
    if (d < 120 && !live.has(sp.id)) live.set(sp.id, setMarker(q.x, q.z, sp.kind === 'job' ? 0xb06bff : own ? 0x38e8ff : 0x7cff6b, sp.kind === 'job' ? sp.name : own ? sp.name : `${sp.name} · ${fmtMoney(sp.price)}`, 2));
    if (d > 140 && live.has(sp.id)) { clearMarker(live.get(sp.id)); live.delete(sp.id); }
    if (d < 3) near = sp;
  }
  if (!near) { if (G._sidePrompt) { G.ui.prompt(null); G._sidePrompt = false; } return; }
  G._sidePrompt = true;
  const c = s.chars[s.active];
  if (near.kind === 'job') {
    if (near.who && s.active !== near.who) return G.ui.prompt(`${near.name}: switch to ${s.chars[near.who].name}`);
    G.ui.prompt(`Press E — ${near.name} (${near.hint})`);
    if (G.actE) { G.ui.prompt(null); if (pl.car) pl.exitCar(); startMission(near.id); }
    return;
  }
  const own = s.props[near.id];
  if (!own) {
    G.ui.prompt(`Press E — buy ${near.name} for ${fmtMoney(near.price)} (${near.perk}${near.income ? `, ${fmtMoney(near.income)}/cycle` : ''})`);
    if (G.actE) { if (c.cash < near.price) { G.ui.toast(`Not enough cash — need ${fmtMoney(near.price - c.cash)} more`); return; } G.addCash(-near.price, true); s.props[near.id] = { owner: s.active, pending: 0 }; sfx('cash'); G.ui.big('PROPERTY PURCHASED', `${near.name} · ${near.perk}`, 3); G.saveGame('auto'); }
    return;
  }
  const owner = s.chars[own.owner], acts = [];
  if (near.income) acts.push(own.pending ? `collect ${fmtMoney(own.pending * near.income)}` : 'no earnings yet');
  if (near.safe && s.active === own.owner) acts.push('sleep & save');
  if (near.repair && pl.car) acts.push('repair car');
  if (near.heal) acts.push('eat (heal)');
  G.ui.prompt(`${near.name} · owned by ${owner.name.split(' ')[0]} · Press E: ${acts.join(', ')}`);
  if (!G.actE) return;
  if (near.income && own.pending) { const n = own.pending * near.income; if (own.owner === s.active) G.addCash(n); else { owner.cash += n; G.ui.toast(`${fmtMoney(n)} sent to ${owner.name.split(' ')[0]}`); } own.pending = 0; }
  if (near.safe && s.active === own.owner) { G.clock += 360; pl.hp = 100; G.saveGame('1'); G.ui.big('RESTED', 'Six hours later · Game saved to slot 1', 2); }
  if (near.repair && pl.car) { pl.car.hp = pl.car.hpMax; pl.car.dead = false; G.ui.toast('Car repaired'); sfx('tick'); }
  if (near.heal) { pl.hp = 100; G.ui.toast('Full health'); }
}

export function propsHTML() {
  const s = G.save; s.props = s.props || {};
  const row = p => { const o = s.props[p.id]; const st = o ? `Owned by ${s.chars[o.owner].name.split(' ')[0]}${p.income ? ` · ${o.pending}/3 cycles waiting` : ''}` : done(p.gate) ? `For sale · ${fmtMoney(p.price)}` : `🔒 after ${p.gate}`;
    return `<div class="grid2"><div><b>${p.name}</b><br><span class="mut">${POI[p.at].name} area · ${p.perk}${p.income ? ` · ${fmtMoney(p.income)}/cycle` : ''}</span></div><div>${st}</div></div>`; };
  return '<h3>Businesses</h3>' + PROPS.filter(p => p.income).map(row).join('') + '<h3>Properties</h3>' + PROPS.filter(p => !p.income).map(row).join('')
    + '<h3>Side jobs</h3>' + JOBS.map(j => `<div class="grid2"><div><b>${j.name}</b><br><span class="mut">${POI[j.at].name} · ${j.hint}${j.who ? ' · Matt only' : ''}</span></div><div>${done(j.gate) ? `Done ${s.side?.[j.id] || 0}×` : `🔒 after ${j.gate}`}</div></div>`).join('')
    + '<p class="mut">Businesses earn one cycle per 30 minutes of free roam or per 2 side jobs, up to 3 cycles. Visit to collect. Green $ = for sale, blue $ = owned, purple ◆ = side job.</p>';
}
