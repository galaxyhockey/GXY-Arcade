/* Supermarket Wars: Superstore (XP Store DLC, part of the Grand Opening update).
   Store formats (corner store, discount, organic market, warehouse club, superstore), in-store businesses
   (coffee, pizza, gas, bank branch, pharmacy drive-thru, liquor), and your own delivery fleet with fuel prices,
   routes and late trucks. Without the DLC the tab shows a locked preview. Hooks GXY_ENGINE.simTown. State: G.ss. */
(function(){
const owned = () => !!(window.GXY && GXY.wallet().owned['superstore']) || !!sessionStorage.dlc_test;
const FMT = {
  std:   { n:'Supermarket',     ic:'🛒', cost:0,      d:'The classic. Balanced everywhere.' },
  corner:{ n:'Corner store',    ic:'🏪', cost:15000,  d:'Small and cheap to run. Busy towns love the convenience.', cap:.5, dem:inc => 1.05, mg:1.06 },
  disc:  { n:'Discount grocer', ic:'💲', cost:40000,  d:'Low prices, thin margins. Huge in budget towns.', dem:inc => inc <= 2 ? 1.22 : inc >= 4 ? .9 : 1.08, mg:.9 },
  organic:{ n:'Organic market', ic:'🥬', cost:60000,  d:'Fancy and pricey. Wealthy towns pay up; budget towns skip it.', dem:inc => inc >= 4 ? 1.12 : inc <= 2 ? .72 : .92, mg:1.14 },
  club:  { n:'Warehouse club',  ic:'📦', cost:150000, d:'Bulk buys and paid memberships. Needs a big store.', need:2500, dem:inc => 1.1, mg:.86, fee:true, up:1.1 },
  super: { n:'Superstore',      ic:'🏬', cost:250000, d:'Groceries plus clothes, toys and electronics. Needs a big store.', need:3000, dem:inc => 1.06, rev:1.25, up:1.3 },
};
const BIZ = {
  coffee:{ n:'Coffee shop',        ic:'☕', cost:20000,  cut:.012, wk:300, dem:.01 },
  pizza: { n:'Pizza counter',      ic:'🍕', cost:25000,  cut:.014, wk:400, dem:.01 },
  gas:   { n:'Gas station',        ic:'⛽', cost:120000, cut:.035, wk:900, dem:.03 },
  bank:  { n:'Bank branch',        ic:'🏦', cost:10000,  rent:650, dem:.005 },
  rx:    { n:'Pharmacy drive-thru',ic:'💊', cost:45000,  cut:.018, wk:500, dem:.02 },
  liquor:{ n:'Liquor section',     ic:'🍷', cost:30000,  cut:.02,  wk:350, dem:.01 },
};
const TRUCK = 45000, TRUCK_UP = 350;
const fmt = n => (window.money ? money(n) : '$' + Math.round(n).toLocaleString());
const esc2 = t => String(t).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const S = () => { if(!G.ss) G.ss = { fmt:{}, biz:{}, fleet:false, trucks:0, route:'std', fuel:3.4, late:null, wk:null, log:[] }; return G.ss; };
const fOf = s => FMT[S().fmt[s.id] || 'std'];
const trucksNeeded = () => Math.max(1, Math.ceil(G.stores.length / 4));
const fleetShort = () => { const p = S(); return p.fleet ? Math.max(0, 1 - p.trucks / trucksNeeded()) : 0; };
const fuelWeek = () => { const p = S(); return p.trucks * (p.route === 'fast' ? 260 : p.route === 'eco' ? 170 : 210) * p.fuel; };

function weekTick(){
  const p = S(), wk = G.year + '/' + G.week; if(p.wk === wk) return; p.wk = wk;
  p.fuel = Math.max(2.2, Math.min(5.2, p.fuel + (Math.random() - .5) * .3 + (3.4 - p.fuel) * .05));
  p.late = null;
  if(p.fleet && G.stores.length && Math.random() < (p.route === 'eco' ? .12 : p.route === 'fast' ? .03 : .06) + fleetShort() * .3){
    const s = G.stores[(Math.random() * G.stores.length) | 0]; p.late = s.id;
    if(window.SMW_STORE){ const v = SMW_STORE.SV(s); v.stock = Math.max(0, v.stock - .3); }
    p.log.unshift(`W${G.week}: 🚚 A truck to ${s.town} was late. Shelves ran low.`); p.log = p.log.slice(0, 8);
  }
}

const E = window.GXY_ENGINE, _sim = E.simTown;
E.simTown = function(town, mine){
  if(typeof G === 'undefined' || !G || !G.stores || !owned()) return _sim.apply(this, arguments);
  weekTick();
  const p = S(), saved = [];
  mine.forEach(s => { const f = fOf(s); if(f.cap){ saved.push([s, s.capacity]); s.capacity = Math.round(s.capacity * f.cap); } });
  let res; try{ res = _sim.apply(this, arguments); } finally { saved.forEach(([s, c]) => s.capacity = c); }
  const short = fleetShort();
  res.forEach(r => {
    const s = r.store; if(s.isRival || !G.stores.includes(s)) return;
    const f = fOf(s), b = p.biz[s.id] || {}, g0 = r.grossProfit;
    let dem = (f.dem ? f.dem(town.income || 3) : 1) * (f.rev || 1);
    Object.keys(b).filter(k => b[k]).forEach(k => dem *= 1 + BIZ[k].dem);
    if(p.fleet) dem *= 1 - .1 * short;
    if(p.late === s.id) dem *= .93;
    r.revenue *= dem; r.grossProfit = g0 * dem * (f.mg || 1);
    let extra = r.grossProfit - g0;
    if(f.up) extra -= r.upkeep * (f.up - 1);
    if(f.fee) extra += Math.round((s.capacity || 1200) * .9);                          // membership fees
    Object.keys(b).filter(k => b[k]).forEach(k => { const z = BIZ[k]; extra += z.rent || (r.revenue * z.cut - z.wk); });
    if(p.fleet) extra += r.cogs * .04 * (1 - short) - (fuelWeek() + p.trucks * TRUCK_UP) / G.stores.length;
    r.net += extra;
  });
  return res;
};

/* ---------- tab ---------- */
function render(){
  const pane = document.getElementById('pane-superstore'); if(!pane) return;
  if(!owned()){
    pane.innerHTML = `<div class="card" style="padding:20px;text-align:center"><div style="font-size:40px">🏬</div><h2 style="margin:6px 0">Superstore DLC</h2>
      <p style="color:var(--dim);max-width:520px;margin:0 auto 12px">Turn stores into corner stores, discount grocers, organic markets, warehouse clubs or full superstores. Add coffee shops, pizza, gas stations, bank branches, pharmacy drive-thrus and liquor. Run your own delivery fleet.</p>
      <a class="btn" href="../store.html" style="display:inline-block;text-decoration:none">🛒 Get it in the XP Store</a></div>`;
    return;
  }
  const p = S(), need = trucksNeeded();
  pane.innerHTML = `
    <div class="section-title">🚚 Delivery fleet</div>
    <div class="card" style="padding:12px;margin-bottom:12px;font-size:13px">
      <label style="display:flex;gap:6px;align-items:center;font-size:14px"><input type="checkbox" ${p.fleet ? 'checked' : ''} onchange="smwSS('fleet')"> Run my own trucks <span style="color:var(--dim)">(instead of paying a delivery company)</span></label>
      ${p.fleet ? `<div style="margin-top:8px;display:flex;gap:14px;flex-wrap:wrap;align-items:center">
        <span>🚚 Trucks <b>${p.trucks}/${need}</b> needed ${p.trucks < need ? '<b style="color:#e74c3c">(not enough, late deliveries!)</b>' : '✅'}</span>
        <button class="prb" onclick="smwSS('buy')">＋ Buy a truck (${fmt(TRUCK)})</button> ${p.trucks ? `<button class="prb" onclick="smwSS('sell')">− Sell one (${fmt(TRUCK / 2)})</button>` : ''}
        <span>⛽ Diesel <b>$${p.fuel.toFixed(2)}</b>/gal · fuel ${fmt(fuelWeek())}/wk</span>
        <span>Routes <select onchange="smwSS('route',null,this.value)">${[['fast','Fast (more fuel, rarely late)'],['std','Standard'],['eco','Eco (cheap, late more often)']].map(([k, n]) => `<option value="${k}" ${p.route === k ? 'selected' : ''}>${n}</option>`).join('')}</select></span>
      </div><div style="color:var(--dim);margin-top:6px">Your own fleet saves about 4% on product costs when you have enough trucks. You need 1 truck for every 4 stores.</div>` : ''}
      ${p.log.length ? `<div style="margin-top:8px">${p.log.map(l => `<div>${l}</div>`).join('')}</div>` : ''}
    </div>
    <div class="section-title">🏬 Store formats and in-store businesses</div>
    ${G.stores.map(s => { const fk = p.fmt[s.id] || 'std', b = p.biz[s.id] || {}; return `<div class="card" style="padding:12px;margin-bottom:8px">
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px"><b>${FMT[fk].ic} ${esc2(s.name)}</b><span style="font-size:12px;color:var(--dim)">${esc2(s.town)} · size ${s.capacity}</span></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${Object.keys(FMT).map(k => { const f = FMT[k], cant = f.need && s.capacity < f.need; return `<button class="prb" title="${f.d}${cant ? ' Needs size ' + f.need + '.' : ''}" style="${fk === k ? 'outline:2px solid #2ecc71;' : ''}${cant ? 'opacity:.4' : ''}" onclick="smwSS('fmt','${s.id}','${k}')">${f.ic} ${f.n}${f.cost && fk !== k ? ' · ' + fmt(f.cost) : ''}</button>`; }).join('')}</div>
      <div style="font-size:12px;color:var(--dim);margin-top:4px">${FMT[fk].d}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${Object.keys(BIZ).map(k => `<button class="prb" style="${b[k] ? 'outline:2px solid #2ecc71' : ''}" onclick="smwSS('biz','${s.id}','${k}')">${BIZ[k].ic} ${BIZ[k].n}${b[k] ? ' ✔' : ' · ' + fmt(BIZ[k].cost)}</button>`).join('')}</div>
    </div>`; }).join('')}`;
}
window.smwSS = function(act, id, v){
  const p = S(), s = id && G.stores.find(x => x.id === id), pay = c => { if(G.cash < c){ toast('Not enough cash'); return false; } G.cash -= c; return true; };
  if(act === 'fleet') p.fleet = !p.fleet;
  if(act === 'buy' && pay(TRUCK)) p.trucks++;
  if(act === 'sell' && p.trucks){ p.trucks--; G.cash += TRUCK / 2; }
  if(act === 'route') p.route = v;
  if(act === 'fmt'){ const f = FMT[v]; if((p.fmt[id] || 'std') === v) return; if(f.need && s.capacity < f.need) return toast(`${f.n} needs a store of size ${f.need}. Expand it first.`); if(!pay(f.cost)) return; p.fmt[id] = v; toast(`${f.ic} ${s.town} is now a ${f.n}!`); }
  if(act === 'biz'){ const b = p.biz[id] || (p.biz[id] = {}); if(b[v]){ b[v] = false; } else if(pay(BIZ[v].cost)){ b[v] = true; toast(`${BIZ[v].ic} ${BIZ[v].n} opened in ${s.town}!`); } }
  refreshHUD(); render();
};
function addTab(){
  const tabs = document.getElementById('gameTabs'); if(!tabs || document.querySelector('[data-tab="superstore"]')) return;
  const t = document.createElement('div'); t.className = 'tab'; t.dataset.tab = 'superstore'; t.textContent = '🏬 Superstore'; t.onclick = () => switchTab('superstore');
  (tabs.querySelector('[data-tab="people"]') || tabs.querySelector('[data-tab="stores"]')).after(t);
  const pane = document.createElement('div'); pane.className = 'tabpane'; pane.id = 'pane-superstore';
  document.getElementById('pane-stores').after(pane);
}
addTab();
const _st = window.switchTab;
window.switchTab = function(n){ _st(n); if(n === 'superstore') render(); };
})();
