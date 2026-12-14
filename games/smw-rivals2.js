/* Supermarket Wars: Grand Opening, part 4. Rival CEOs fight back, more holidays, weather, Grocer of the Year.
   Price wars: a rival CEO slashes prices in one of your towns; you match, beat or hold. Poaching: a rival tries to
   hire away your store's crew. Weather forecasts give you a week to stock up. Every December one chain is named
   Grocer of the Year. Decisions show as cards at the top of Overview. Hooks GXY_ENGINE.simTown. State: G.r4. */
(function(){
const ev = (t, v) => { try{ if(window.GXY) GXY.event('supermarket-wars', t, v); }catch(e){} };
const HOL = [ // extra holidays (the update pack already has Big Game, Cookout, July 4th, Back to School, Thanksgiving, Holiday Feast)
  { wk:1,  n:'🎉 New Year’s',        b:1.04 }, { wk:7,  n:'💘 Valentine’s Day', b:1.04 }, { wk:11, n:'☘️ St. Patrick’s Day', b:1.03 },
  { wk:14, n:'🐣 Easter',            b:1.06 }, { wk:18, n:'🌮 Cinco de Mayo',   b:1.03 }, { wk:19, n:'💐 Mother’s Day',      b:1.04 },
  { wk:24, n:'👔 Father’s Day',      b:1.03 }, { wk:36, n:'🛠️ Labor Day',       b:1.05 }, { wk:44, n:'🎃 Halloween',          b:1.06 },
];
const WX = {
  snow:  { n:'❄️ Snowstorm',     when:w => w <= 10 || w >= 48, up:1.12, down:.94, cost:1200, txt:'Shoppers will panic-buy bread, milk and eggs.' },
  heat:  { n:'🔥 Heat wave',     when:w => w >= 24 && w <= 35,  up:1.08, down:.97, cost:900,  txt:'Everyone will want ice, water and fans.' },
  storm: { n:'🌀 Hurricane warning', when:w => w >= 30 && w <= 44, up:1.1, down:.55, cost:2500, txt:'Board up and stock water, or the store may close.' },
};
const fmt = n => (window.money ? money(n) : '$' + Math.round(n).toLocaleString());
const esc2 = t => String(t).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const R = () => { if(!G.r4) G.r4 = { war:null, poach:null, wx:null, wxNow:null, awards:[], news:[], wk:null }; return G.r4; };
const news = t => { const r = R(); r.news.unshift('Y' + G.year + ' W' + G.week + ': ' + t); r.news = r.news.slice(0, 10); };
const ceo = name => (window.smwCeoFor ? smwCeoFor(name) : { name:'Their CEO', emoji:'🧑‍💼', style:'grinder', label:'CEO' });
function rivalChainIn(mk, town){ const M = G.metros[mk]; if(!M || !M.chains) return null; return M.chains.find(ch => ch.stores.some(s => s.town === town)) || null; }
const holiday = w => HOL.find(h => h.wk === w);

/* ---------- weekly tick ---------- */
function weekTick(){
  const r = R(), wk = G.year + '/' + G.week; if(r.wk === wk) return; r.wk = wk;
  // price war countdown
  if(r.war && r.war.stance){
    r.war.left--;
    if(r.war.left <= 0){
      const mine = G.stores.filter(s => s.metro === r.war.mk && s.town === r.war.town), sh = mine.reduce((a, s) => a + (s.share || 0), 0);
      const won = sh >= r.war.share0 - .01; if(won) ev('warwin');
      news(won ? `🏳️ ${r.war.ceo} gave up the price war in ${r.war.town}. You held your shoppers.` : `💸 You lost ground in the ${r.war.town} price war to ${r.war.chain}.`);
      mine.forEach(s => s.reputation = Math.max(.7, Math.min(1.3, (s.reputation || 1) + (won ? .03 : -.02))));
      toast(won ? `🏳️ You won the price war in ${r.war.town}!` : `💸 The ${r.war.town} price war is over. You lost shoppers.`);
      r.war = null;
    }
  } else if(r.war && !r.war.stance && --r.war.ttl <= 0){ r.war.stance = 'hold'; }
  // poaching: unanswered offers resolve on their own
  if(r.poach && --r.poach.ttl <= 0) resolvePoach('let');
  // weather: last week's forecast arrives now
  r.wxNow = null;
  if(r.wx){ r.wxNow = r.wx; if(r.wx.ready) ev('wxready'); r.wx = null; news(`${WX[r.wxNow.k].n} hit ${r.wxNow.town}${r.wxNow.ready ? '. You were ready for it.' : '. You were not ready.'}`); }
  // new events
  const towns = [...new Set(G.stores.map(s => s.metro + '|' + s.town))];
  if(!r.war && Math.random() < .04 && towns.length){
    const k = towns[(Math.random() * towns.length) | 0], [mk, town] = k.split('|'), ch = rivalChainIn(mk, town);
    if(ch){ const c = ceo(ch.name); if(c.style !== 'snob' || Math.random() < .3){
      const mine = G.stores.filter(s => s.metro === mk && s.town === town);
      r.war = { mk, town, chain:ch.name, ceo:c.name, emoji:c.emoji, left:4 + (Math.random() * 3 | 0), stance:null, ttl:1, share0:mine.reduce((a, s) => a + (s.share || 0), 0) };
      news(`${c.emoji} ${c.name} of ${ch.name} started a price war in ${town}.`); toast(`${c.emoji} PRICE WAR in ${town}! Choose your move on the Overview tab.`);
    } }
  }
  if(!r.poach && G.stores.length && Math.random() < .03){
    const s = G.stores[(Math.random() * G.stores.length) | 0], ch = rivalChainIn(s.metro, s.town);
    if(ch){ const c = ceo(ch.name); r.poach = { sid:s.id, town:s.town, chain:ch.name, ceo:c.name, emoji:c.emoji, cost:Math.round(3000 + (s.capacity || 1200) * 2), ttl:1 }; toast(`${c.emoji} ${ch.name} is trying to hire away your ${s.town} crew!`); }
  }
  if(!r.wx && G.stores.length && Math.random() < .045){
    const ks = Object.keys(WX).filter(k => WX[k].when(G.week + 1));
    if(ks.length){ const k = ks[(Math.random() * ks.length) | 0], s = G.stores[(Math.random() * G.stores.length) | 0]; r.wx = { k, mk:s.metro, town:s.town, ready:false }; toast(`${WX[k].n} forecast for ${s.town} next week. Stock up on the Overview tab.`); }
  }
  // Grocer of the Year, every December
  if(G.week === 51 && G.stores.length) grocerOfYear();
}
function grocerOfYear(){
  const r = R(), p = window.SMW_PEOPLE, st = window.SMW_STORE;
  const avg = f => G.stores.reduce((a, s) => a + f(s), 0) / G.stores.length;
  const score = avg(s => (s.reputation || 1)) * .45 + avg(s => p ? p.O(s).happy : .5) * .25 + avg(s => st ? st.analyze(s).m : 1) * .3 + Math.min(.15, G.stores.length * .004);
  const rivals = []; Object.keys(G.metros).forEach(mk => (G.metros[mk].chains || []).forEach(ch => rivals.push(ch.name)));
  const bar = .98 + Math.random() * .12;
  if(score >= bar){
    const prize = Math.round(25000 * Math.sqrt(G.stores.length));
    G.cash += prize; r.awards.push(G.year); ev('goty'); G.stores.forEach(s => s.reputation = Math.min(1.3, (s.reputation || 1) + .03));
    news(`🏆 You were named GROCER OF THE YEAR ${G.year}! ${fmt(prize)} prize.`);
    setTimeout(() => showModal(`<h2>🏆 Grocer of the Year ${G.year}</h2><p style="margin:10px 0">Shoppers, workers and critics agree: <b>${esc2(G.name || 'your chain')}</b> is the best grocer of ${G.year}.</p><p>Prize: <b>${fmt(prize)}</b> and a reputation boost in every store.</p><p style="color:var(--dim);font-size:13px">Awards won: ${r.awards.length}</p><button class="btn" onclick="closeModal()">Take a bow</button>`), 900);
  } else {
    const w = rivals.length ? rivals[(Math.random() * rivals.length) | 0] : 'A rival';
    news(`🥈 ${w} won Grocer of the Year ${G.year}. Score to beat: reputation, happy workers and great stores.`);
  }
}
function resolvePoach(how){
  const r = R(), q = r.poach; if(!q) return; r.poach = null;
  const s = G.stores.find(x => x.id === q.sid); if(!s) return;
  const o = window.SMW_PEOPLE ? SMW_PEOPLE.O(s) : null;
  if(how === 'pay'){ if(G.cash < q.cost) return toast('Not enough cash'); G.cash -= q.cost; if(o) o.happy = Math.min(1, o.happy + .08); ev('keep'); news(`🤝 You kept your ${q.town} crew with a retention bonus.`); }
  else { if(o) o.happy = Math.max(0, o.happy - .18); s.reputation = Math.max(.7, (s.reputation || 1) - .02); news(`👋 ${q.chain} hired away part of your ${q.town} crew.`); }
}

/* ---------- sim hook ---------- */
const E = window.GXY_ENGINE, _sim = E.simTown;
E.simTown = function(town, mine, rivals){
  if(typeof G === 'undefined' || !G || !G.stores) return _sim.apply(this, arguments);
  weekTick();
  const r = R(), w = r.war, inWar = w && w.stance && town && town.name === w.town, saved = [];
  if(inWar){
    const cut = { match:.88, beat:.82, hold:1 }[w.stance];
    rivals.forEach(s => { if(s.chain === w.chain || rivalChainIn(w.mk, w.town)?.stores.includes(s)){ saved.push([s, s.priceMult]); s.priceMult *= .85; } });
    mine.forEach(s => { saved.push([s, s.priceMult]); s.priceMult *= cut; });
  }
  let res;
  try{ res = _sim.apply(this, arguments); } finally { saved.forEach(([s, p]) => s.priceMult = p); }
  const h = holiday(G.week), wx = r.wxNow;
  res.forEach(x => {
    const s = x.store; if(s.isRival || !G.stores.includes(s)) return;
    let m = h ? h.b : 1;
    if(wx && s.metro === wx.mk && s.town === wx.town) m *= wx.ready ? WX[wx.k].up : WX[wx.k].down;
    if(m !== 1){ const g0 = x.grossProfit; x.revenue *= m; x.grossProfit *= m; x.net += x.grossProfit - g0; }
  });
  return res;
};

/* ---------- Overview decision cards ---------- */
window.smwR4 = function(act, v){
  const r = R();
  if(act === 'war'){ r.war.stance = v; toast(v === 'hold' ? 'You kept your prices.' : v === 'match' ? 'You matched their prices.' : 'You went even lower!'); }
  if(act === 'poach') resolvePoach(v);
  if(act === 'wx'){ const c = WX[r.wx.k].cost * G.stores.filter(s => s.metro === r.wx.mk && s.town === r.wx.town).length; if(G.cash < c) return toast('Not enough cash'); G.cash -= c; r.wx.ready = true; toast('📦 Stocked up and ready.'); }
  refreshHUD(); renderOverview();
};
function cards(){
  const r = R(), out = [], h = holiday(G.week), hn = HOL.find(x => x.wk > G.week) || HOL[0];
  if(r.war && !r.war.stance) out.push(`<div class="card" style="padding:12px;border:1px solid #e74c3c"><b>${r.war.emoji} PRICE WAR in ${esc2(r.war.town)}</b><div style="font-size:13px;margin:4px 0 8px">${esc2(r.war.ceo)} of ${esc2(r.war.chain)} cut prices 15% for the next ${r.war.left} weeks.</div>
    <button class="prb" onclick="smwR4('war','match')">⚖️ Match them (−12%)</button> <button class="prb" onclick="smwR4('war','beat')">🔪 Go lower (−18%)</button> <button class="prb" onclick="smwR4('war','hold')">🧱 Hold prices</button></div>`);
  else if(r.war) out.push(`<div class="card" style="padding:10px;font-size:13px">${r.war.emoji} Price war in ${esc2(r.war.town)}: you chose <b>${r.war.stance}</b>. ${r.war.left} weeks left.</div>`);
  if(r.poach) out.push(`<div class="card" style="padding:12px;border:1px solid #f5c518"><b>${r.poach.emoji} Poaching attempt in ${esc2(r.poach.town)}</b><div style="font-size:13px;margin:4px 0 8px">${esc2(r.poach.ceo)} of ${esc2(r.poach.chain)} offered your crew more money.</div>
    <button class="prb" onclick="smwR4('poach','pay')">💰 Retention bonus (${fmt(r.poach.cost)})</button> <button class="prb" onclick="smwR4('poach','let')">👋 Let them go</button></div>`);
  if(r.wx) out.push(`<div class="card" style="padding:12px;border:1px solid #3b82f6"><b>${WX[r.wx.k].n} forecast: ${esc2(r.wx.town)}, next week</b><div style="font-size:13px;margin:4px 0 8px">${WX[r.wx.k].txt}</div>
    ${r.wx.ready ? '✅ Ready' : `<button class="prb" onclick="smwR4('wx')">📦 Stock up (${fmt(WX[r.wx.k].cost * G.stores.filter(s => s.metro === r.wx.mk && s.town === r.wx.town).length)})</button>`}</div>`);
  out.push(`<div style="font-size:13px;color:var(--dim);padding:2px 2px 8px">${h ? `<b style="color:#f5c518">${h.n} is this week!</b> · ` : ''}Next holiday: ${hn.n} (week ${hn.wk}) · 🏆 Grocer of the Year is named in week 51${r.awards.length ? ` · You’ve won it ${r.awards.length}×` : ''}</div>`);
  if(r.news.length) out.push(`<details style="margin-bottom:10px"><summary style="cursor:pointer;font-size:13px">📰 Rival and event news</summary>${r.news.map(n => `<div style="font-size:12px;padding:2px 0">${esc2(n)}</div>`).join('')}</details>`);
  return out.join('');
}
const _ro = window.renderOverview;
window.renderOverview = function(){
  _ro.apply(this, arguments);
  try{ const p = document.getElementById('pane-overview'); if(p && G){ const d = document.createElement('div'); d.innerHTML = cards(); d.style.cssText = 'display:grid;gap:8px;margin-bottom:10px'; p.prepend(d); } }catch(e){ console.warn(e); }
};
})();
