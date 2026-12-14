/* Supermarket Wars: Grand Opening, part 3. People tab.
   Per store: opening hours and which days you open, employee pay, break rooms, happiness and strikes.
   Per town: community sponsorships. Chain-wide: social media feed with viral posts.
   Hooks GXY_ENGINE.simTown. State: G.ppl, lazily created; defaults leave old saves unchanged. */
(function(){
const ev = (t, v) => { try{ if(window.GXY) GXY.event('supermarket-wars', t, v); }catch(e){} };
const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], DAYW = [.92,.92,.92,.95,1.05,1.2,1.04];
const PAY = [['Minimum', .85, -.18], ['Standard', 1, 0], ['Good', 1.15, .12], ['Top', 1.3, .22]];
const COMM = {
  league: { n:'Sponsor the Little League team', ic:'⚾', wk:1200, rep:.004, dem:.01 },
  market: { n:'Farmers market in the parking lot', ic:'🧺', wk:800,  rep:.002, dem:.02 },
  drive:  { n:'Food drive for the food bank',     ic:'🥫', wk:600,  rep:.006, dem:0 },
  school: { n:'Teacher and nurse discount',       ic:'🍎', wk:900,  rep:.004, dem:.012 },
};
const fmt = n => (window.money ? money(n) : '$' + Math.round(n).toLocaleString());
const esc2 = t => String(t).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const S = () => { if(!G.ppl) G.ppl = { st:{}, town:{}, feed:[], viral:{}, fans:200, eotm:false, wk:null }; return G.ppl; };
const O = s => { const p = S(); return p.st[s.id] || (p.st[s.id] = { open:7, close:22, days:[1,1,1,1,1,1,1], pay:1, brk:false, happy:.6, low:0, strike:0 }); };
const T = s => { const p = S(), k = s.metro + '|' + s.town; return p.town[k] || (p.town[k] = { on:{} }); };
const hrsDay = o => o.close <= o.open ? 24 : o.close - o.open;
const wHours = o => o.days.reduce((a, d, i) => a + (d ? hrsDay(o) * DAYW[i] : 0), 0);
const BASE_H = 15 * DAYW.reduce((a, b) => a + b, 0);
const wageRate = s => 32 * Math.max(.6, (s.capacity || 1200) / 1200);
function hoursMult(o){ const h = wHours(o); return 0.45 + 0.55 * Math.min(1, h / BASE_H) + 0.07 * Math.max(0, (h - BASE_H) / BASE_H); }
function hoursCost(s, o){ const real = o.days.reduce((a, d) => a + (d ? hrsDay(o) : 0), 0), night = o.days.reduce((a, d) => a + (d ? Math.max(0, hrsDay(o) - 16) : 0), 0); return (real - 105) * wageRate(s) + night * wageRate(s) * .5; }
function payCost(s, o){ return (PAY[o.pay][1] - 1) * 700 * Math.max(.6, (s.capacity || 1200) / 1200) * 4; }
function happyTarget(o){ const p = S(); let t = .55 + PAY[o.pay][2] + (o.brk ? .1 : 0) + (p.eotm ? .07 : 0); const hd = hrsDay(o); if(hd >= 24) t -= .12; else if(hd > 17) t -= .05; if(o.days.every(Boolean)) t -= .03; return Math.max(0, Math.min(1, t)); }
function commMult(s){ const t = T(s); return 1 + Object.keys(t.on).filter(k => t.on[k]).reduce((a, k) => a + COMM[k].dem, 0); }
function commCost(){ const p = S(); return Object.values(p.town).reduce((a, t) => a + Object.keys(t.on).filter(k => t.on[k]).reduce((b, k) => b + COMM[k].wk, 0), 0); }
function viralMult(s){ const v = S().viral[s.id]; return v && v.left > 0 ? v.m : 1; }
function storeMult(s){ const o = O(s); if(o.strike > 0) return .15; return hoursMult(o) * (0.92 + 0.16 * o.happy) * commMult(s) * viralMult(s); }
window.SMW_PEOPLE = { O, storeMult, wHours };

/* ---------- social media ---------- */
const POS = ['Cleanest store in town, no joke ✨', 'Cashier remembered my name 🥹', 'They had everything on my list 🛒', 'Fresh produce looked amazing 🥬', 'Prices were fair today 👍'];
const NEG = ['Waited 20 minutes in line 😤', 'Half the shelves were empty 📭', 'Floor was sticky, gross 🤢', 'Workers look miserable 😕', 'Rude cashier, not coming back 😠'];
function post(s, good, viral){
  const p = S(), arr = good ? POS : NEG, who = '@' + ['shopper', 'mom', 'dad', 'student', 'local', 'foodie'][(Math.random() * 6) | 0] + ((Math.random() * 900 + 100) | 0);
  p.feed.unshift({ who, town:s.town, text:arr[(Math.random() * arr.length) | 0], good, viral, likes: viral ? (5000 + Math.random() * 40000) | 0 : (Math.random() * 120) | 0, sid:s.id, wk:'W' + G.week });
  p.feed = p.feed.slice(0, 20);
}
function storeScore(s){
  const o = O(s), a = window.SMW_STORE ? SMW_STORE.analyze(s) : { m:1 };
  return (a.m - 1) * 3 + (o.happy - .5) + (wHours(o) < BASE_H * .8 ? -.15 : 0) + (Object.values(T(s).on).some(Boolean) ? .1 : 0);
}

/* ---------- weekly tick ---------- */
function weekTick(){
  const p = S(), wk = G.year + '/' + G.week; if(p.wk === wk) return; p.wk = wk;
  G.stores.forEach(s => {
    const o = O(s);
    if(o.strike > 0){ o.strike--; if(!o.strike){ ev('strike'); o.happy = Math.max(o.happy, .45); toast(`✅ The strike at ${s.town} is over.`); } return; }
    o.happy += (happyTarget(o) - o.happy) * .2; ev('happymax', Math.round(o.happy * 100)); if(hrsDay(o) >= 24 && o.days.every(Boolean)) ev('h24');
    o.low = o.happy < .22 ? o.low + 1 : 0;
    if(o.low >= 3 && Math.random() < .5){ o.strike = 2; o.low = 0; toast(`✊ Workers at ${s.town} are ON STRIKE! Raise pay or add a break room.`); post(s, false, true); }
    const v = p.viral[s.id]; if(v && v.left > 0) v.left--;
    const sc = storeScore(s);
    if(Math.random() < .35) post(s, sc + (Math.random() - .5) * .4 > 0, false);
    if(Math.random() < .03 && Math.abs(sc) > .08){
      const good = sc > 0; p.viral[s.id] = { m: good ? 1.07 : .9, left:3, good };
      post(s, good, true); if(good) ev('viral'); toast(good ? `📈 A post about ${s.town} went viral! Sales up for 3 weeks.` : `📉 A bad post about ${s.town} went viral! Respond in the People tab.`);
    }
    Object.keys(T(s).on).filter(k => T(s).on[k]).forEach(k => { s.reputation = Math.min(1.3, (s.reputation || 1) + COMM[k].rep); });
  });
  ev('fansmax', p.fans);
  p.fans = Math.max(0, Math.round(p.fans * 1.01 + p.feed.filter(f => f.wk === 'W' + G.week).reduce((a, f) => a + (f.good ? 1 : -1) * (f.viral ? 300 : 8), 0)));
}

const E = window.GXY_ENGINE, _sim = E.simTown;
E.simTown = function(){
  const res = _sim.apply(this, arguments);
  if(typeof G === 'undefined' || !G || !G.stores) return res;
  weekTick();
  const cc = commCost(), nTowns = Math.max(1, new Set(G.stores.map(s => s.metro + '|' + s.town)).size);
  res.forEach(r => {
    const s = r.store; if(s.isRival || !G.stores.includes(s)) return;
    const o = O(s), m = storeMult(s), g0 = r.grossProfit;
    r.revenue *= m; r.grossProfit *= m;
    r.net += r.grossProfit - g0 - hoursCost(s, o) - payCost(s, o) - (o.brk ? 0 : 0) - (S().eotm ? 200 : 0) - cc / G.stores.length;
  });
  return res;
};

/* ---------- People tab ---------- */
function render(){
  const pane = document.getElementById('pane-people'); if(!pane) return;
  const p = S(), towns = {};
  G.stores.forEach(s => { (towns[s.metro + '|' + s.town] = towns[s.metro + '|' + s.town] || []).push(s); });
  const hapCol = h => h > .65 ? '#2ecc71' : h > .4 ? '#f5c518' : '#e74c3c';
  pane.innerHTML = `
    <div class="card" style="padding:14px;margin-bottom:12px;display:flex;gap:16px;flex-wrap:wrap;align-items:center;font-size:14px">
      <div>📱 <b>${p.fans.toLocaleString()}</b> followers</div>
      <div>😊 Avg. worker happiness <b>${Math.round(G.stores.reduce((a, s) => a + O(s).happy, 0) / Math.max(1, G.stores.length) * 100)}%</b></div>
      <div>🤝 Community spending <b>${fmt(commCost())}/wk</b></div>
      <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" ${p.eotm ? 'checked' : ''} onchange="smwPpl('eotm')"> 🏅 Employee of the Month (${fmt(200)}/store/wk)</label>
    </div>
    <div class="section-title">🕘 Hours, open days and workers</div>
    ${G.stores.map(s => { const o = O(s), hm = hoursMult(o), hc = hoursCost(s, o) + payCost(s, o); return `<div class="card" style="padding:12px;margin-bottom:8px">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${esc2(s.name)}</b><span style="font-size:13px">${o.strike ? '<b style="color:#e74c3c">✊ ON STRIKE</b> · ' : ''}😊 <b style="color:${hapCol(o.happy)}">${Math.round(o.happy * 100)}%</b> · shoppers <b>${hm >= 1 ? '+' : ''}${Math.round((hm - 1) * 100)}%</b> · labor ${hc >= 0 ? '+' : ''}${fmt(hc)}/wk</span></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:8px;font-size:13px">
        <span>Open <select onchange="smwPpl('open','${s.id}',this.value)">${[...Array(24).keys()].map(h => `<option value="${h}" ${o.open === h ? 'selected' : ''}>${hh(h)}</option>`).join('')}</select>
        to <select onchange="smwPpl('close','${s.id}',this.value)">${[...Array(24).keys()].map(h => `<option value="${h}" ${o.close === h ? 'selected' : ''}>${h === o.open ? '24 hours' : hh(h)}</option>`).join('')}</select></span>
        <span>${DAYS.map((d, i) => `<label style="margin-right:4px"><input type="checkbox" ${o.days[i] ? 'checked' : ''} onchange="smwPpl('day','${s.id}',${i})">${d}</label>`).join('')}</span>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:8px;font-size:13px">
        <span>💵 Pay <select onchange="smwPpl('pay','${s.id}',this.value)">${PAY.map((x, i) => `<option value="${i}" ${o.pay === i ? 'selected' : ''}>${x[0]}</option>`).join('')}</select></span>
        ${o.brk ? '<span>☕ Break room ✔</span>' : `<button class="prb" onclick="smwPpl('brk','${s.id}')">☕ Build a break room (${fmt(8000)})</button>`}
        ${S().viral[s.id] && S().viral[s.id].left > 0 && !S().viral[s.id].good ? `<button class="prb" style="background:#7f1d1d" onclick="smwPpl('pr','${s.id}')">📣 Respond to the bad post (${fmt(5000)})</button>` : ''}
      </div></div>`; }).join('')}
    <div class="section-title" style="margin-top:12px">🤝 Local community</div>
    ${Object.keys(towns).map(k => { const t = p.town[k] || { on:{} }; return `<div class="card" style="padding:12px;margin-bottom:8px"><b>${esc2(k.split('|')[1])}</b>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${Object.keys(COMM).map(c => `<button class="prb" style="${t.on[c] ? 'outline:2px solid #2ecc71' : ''}" onclick="smwPpl('comm','${k}','${c}')">${COMM[c].ic} ${COMM[c].n} · ${fmt(COMM[c].wk)}/wk</button>`).join('')}</div></div>`; }).join('')}
    <div style="font-size:12px;color:var(--dim);margin:-2px 0 10px">Community programs bring in shoppers and slowly raise your reputation in that town.</div>
    <div class="section-title" style="margin-top:12px">📱 Social feed</div>
    ${p.feed.length ? p.feed.map(f => `<div class="card" style="padding:10px;margin-bottom:6px;font-size:13px;${f.viral ? `border:1px solid ${f.good ? '#2ecc71' : '#e74c3c'}` : ''}"><b>${f.who}</b> <span style="color:var(--dim)">· ${esc2(f.town)} · ${f.wk}${f.viral ? ' · 🔥 VIRAL' : ''}</span><div>${f.text}</div><div style="color:var(--dim);font-size:12px">❤️ ${f.likes.toLocaleString()}</div></div>`).join('') : '<div style="color:var(--dim);font-size:13px">No posts yet. Play a few weeks.</div>'}`;
}
const hh = h => h === 0 ? '12 am' : h < 12 ? h + ' am' : h === 12 ? '12 pm' : (h - 12) + ' pm';
window.smwPpl = function(act, id, val){
  const p = S(), s = G.stores.find(x => x.id === id), o = s && O(s);
  if(act === 'open') o.open = +val;
  if(act === 'close') o.close = +val;
  if(act === 'day'){ o.days[val] = o.days[val] ? 0 : 1; if(!o.days.some(Boolean)){ o.days[val] = 1; toast('A store has to be open at least one day.'); } }
  if(act === 'pay') o.pay = +val;
  if(act === 'brk'){ if(G.cash < 8000) return toast('Not enough cash'); G.cash -= 8000; o.brk = true; refreshHUD(); }
  if(act === 'pr'){ if(G.cash < 5000) return toast('Not enough cash'); G.cash -= 5000; const v = p.viral[id]; v.m = 1 - (1 - v.m) / 2; v.left = 1; v.good = true; toast('📣 You apologized. The story is dying down.'); refreshHUD(); }
  if(act === 'comm'){ const t = p.town[id] || (p.town[id] = { on:{} }); t.on[val] = !t.on[val]; ev('commmax', Object.values(t.on).filter(Boolean).length); }
  if(act === 'eotm') p.eotm = !p.eotm;
  render();
};

function addTab(){
  const tabs = document.getElementById('gameTabs'); if(!tabs || document.querySelector('[data-tab="people"]')) return;
  const t = document.createElement('div'); t.className = 'tab'; t.dataset.tab = 'people'; t.textContent = '👥 People'; t.onclick = () => switchTab('people');
  const after = tabs.querySelector('[data-tab="products"]') || tabs.querySelector('[data-tab="stores"]'); after.after(t);
  const pane = document.createElement('div'); pane.className = 'tabpane'; pane.id = 'pane-people';
  document.getElementById('pane-stores').after(pane);
}
addTab();
const _st = window.switchTab;
window.switchTab = function(n){ _st(n); if(n === 'people') render(); };
})();
