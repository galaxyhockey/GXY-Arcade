/* Supermarket Wars: Grand Opening, part 7. Scenarios and the "What's new" tour.
   10 scenario challenges start from a 🎯 Scenarios card on the title screen: a goal, a deadline in weeks, and a
   custom start. Progress shows on Overview; wins are saved in localStorage smw_scen_wins. State: G.scen. */
(function(){
const ev = (t, v) => { try{ if(window.GXY) GXY.event('supermarket-wars', t, v); }catch(e){} };
const fmt = n => (window.money ? money(n) : '$' + Math.round(n).toLocaleString());
const avg = f => G.stores.length ? G.stores.reduce((a, s) => a + f(s), 0) / G.stores.length : 0;
const townShare = () => { const s = G.stores[0]; return s ? G.stores.filter(x => x.metro === s.metro && x.town === s.town).reduce((a, x) => a + (x.share || 0), 0) : 0; };
const SC = [
  { id:'grand',   ic:'🎉', n:'Grand Opening',     d:'Grow to a $500,000 net worth.', wk:52,  win:() => netWorth() >= 500000, prog:() => `${fmt(netWorth())} / $500,000` },
  { id:'rescue',  ic:'🛟', n:'Save the Chain',    d:'You inherit a broke chain $150,000 in the red. Get cash back above $100,000.', wk:39, setup:() => { G.cash = -150000; }, win:() => G.cash >= 100000, prog:() => `${fmt(G.cash)} / $100,000 cash` },
  { id:'bigbox',  ic:'🥊', n:'Beat the Big Box',  d:'A rival starts a price war in your town every chance it gets. Reach 40% of your town’s shoppers.', wk:40, setup:() => { G.scenBox = 1; }, win:() => townShare() >= .4, prog:() => `${Math.round(townShare() * 100)}% / 40% of town` },
  { id:'mono',    ic:'👑', n:'One-Town Monopoly', d:'Win 60% of your hometown’s shoppers.', wk:78, win:() => townShare() >= .6, prog:() => `${Math.round(townShare() * 100)}% / 60% of town` },
  { id:'stars',   ic:'⭐', n:'Five-Star Grocer',  d:'Raise every store’s reputation to 120%, with at least 3 stores.', wk:65, win:() => G.stores.length >= 3 && G.stores.every(s => (s.reputation || 1) >= 1.2), prog:() => `${G.stores.length} stores · lowest rep ${Math.round(Math.min(...G.stores.map(s => (s.reputation || 1) * 100)))}%` },
  { id:'crew',    ic:'😊', n:'Best Place to Work',d:'Run 5 stores where every crew is 80% happy.', wk:78, win:() => G.stores.length >= 5 && window.SMW_PEOPLE && G.stores.every(s => SMW_PEOPLE.O(s).happy >= .8), prog:() => `${G.stores.length}/5 stores · avg ${Math.round(avg(s => window.SMW_PEOPLE ? SMW_PEOPLE.O(s).happy : 0) * 100)}% happy` },
  { id:'ten',     ic:'🏙️', n:'Ten Stores Fast',   d:'Open 10 stores in a year.', wk:52, setup:() => { G.cash += 150000; }, win:() => G.stores.length >= 10, prog:() => `${G.stores.length} / 10 stores` },
  { id:'recess',  ic:'📉', n:'Recession Survivor',d:'Start in a recession. End the year with more cash than you started with.', wk:52, setup:() => { if(window.ensureEconomy){ ensureEconomy(); G.economy.phase = 'recession'; } G.scenCash0 = G.cash; }, win:() => G.week >= 52 || G.year > (G.scenYear0 || G.year) ? G.cash > G.scenCash0 : false, prog:() => `${fmt(G.cash)} vs start ${fmt(G.scenCash0)} (checked at year end)` },
  { id:'viral',   ic:'📱', n:'Viral Sensation',   d:'Reach 5,000 followers.', wk:52, win:() => G.ppl && G.ppl.fans >= 5000, prog:() => `${(G.ppl ? G.ppl.fans : 0).toLocaleString()} / 5,000 followers` },
  { id:'goty',    ic:'🏆', n:'Grocer of the Year',d:'Win Grocer of the Year in your first year (named in week 51).', wk:52, win:() => G.r4 && G.r4.awards.length > 0, prog:() => 'Award is named in week 51' },
];
const wins = () => { try{ return JSON.parse(localStorage.smw_scen_wins || '{}'); }catch(e){ return {}; } };

/* ---------- title card + picker ---------- */
const grid = document.querySelector('.mode-grid');
if(grid) grid.insertAdjacentHTML('beforeend', `<div class="mode-card" onclick="smwScenPick()"><div class="mi">🎯</div><div class="mn">Scenarios</div><div class="md">10 challenges with a goal and a deadline: save a broke chain, beat the big box, win Grocer of the Year and more.</div></div>`);
window.smwScenPick = function(){
  const w = wins();
  showModal(`<h2>🎯 Scenarios <span style="font-size:14px;color:var(--dim)">${Object.keys(w).length}/10 won</span></h2><div style="display:grid;gap:6px;margin-top:10px">${SC.map(s => `<button class="btn" style="text-align:left" onclick="closeModal('modal');smwScenStart('${s.id}')"><b>${s.ic} ${s.n}</b>${w[s.id] ? ' ✅' : ''}<br><span style="font-size:12px;font-weight:400">${s.d} ${s.wk} weeks.</span></button>`).join('')}</div>`);
};
const _cm = window.chooseMode;
window.chooseMode = chooseMode = function(){ window.SMW_SCEN = null; return _cm.apply(this, arguments); };
window.smwScenStart = function(id){
  const s = SC.find(x => x.id === id); chooseMode('sandbox'); window.SMW_SCEN = id;
  const t = document.getElementById('setupTitle'), sub = document.getElementById('setupSub');
  if(t) t.textContent = `${s.ic} Scenario: ${s.n}`; if(sub) sub.textContent = `${s.d} You have ${s.wk} weeks. Pick a metro and starting town.`;
};
const _fc = window.foundChain;
window.foundChain = foundChain = function(){
  const id = window.SMW_SCEN; _fc.apply(this, arguments);
  if(id && G && !G.scen){ const s = SC.find(x => x.id === id); window.SMW_SCEN = null; G.scenYear0 = G.year; G.scen = { id, end:G.year * 52 + G.week + s.wk, done:false }; if(s.setup) s.setup(); refreshHUD(); setTimeout(() => toast(`${s.ic} ${s.n}: ${s.d}`), 900); }
};

/* ---------- weekly check ---------- */
const _run = window.smwRunWeek;
window.smwRunWeek = function(){
  const r = _run.apply(this, arguments);
  if(!r || !G || !G.scen || G.scen.done) return r;
  const S = G.scen, s = SC.find(x => x.id === S.id), now = G.year * 52 + G.week;
  if(G.scenBox && G.r4 && !G.r4.war && Math.random() < .25){ const st = G.stores[0], M = G.metros[st.metro], ch = M && M.chains && M.chains.find(c => c.stores.some(x => x.town === st.town)); if(ch) G.r4.war = { mk:st.metro, town:st.town, chain:ch.name, ceo:'The Big Box', emoji:'📦', left:4, stance:null, ttl:1, share0:townShare() }; }
  if(s.win()){
    S.done = true; const w = wins(); w[s.id] = Date.now(); localStorage.smw_scen_wins = JSON.stringify(w);
    ev('scen'); ev('scenmax', Object.keys(w).length);
    setTimeout(() => showModal(`<h2>🎯 Scenario won: ${s.ic} ${s.n}</h2><p style="margin:10px 0">You did it with ${S.end - now} weeks to spare.</p><p style="color:var(--dim)">${Object.keys(w).length}/10 scenarios won. You can keep playing this game.</p><button class="btn" onclick="closeModal('modal')">Keep playing</button>`), 700);
  } else if(now >= S.end){
    S.done = true;
    setTimeout(() => showModal(`<h2>⏰ Out of time: ${s.ic} ${s.n}</h2><p style="margin:10px 0">Final: ${s.prog()}</p><p style="color:var(--dim)">Try it again from 🎯 Scenarios on the title screen. You can keep playing this game.</p><button class="btn" onclick="closeModal('modal')">OK</button>`), 700);
  }
  return r;
};
const _ro = window.renderOverview;
window.renderOverview = function(){
  _ro.apply(this, arguments);
  try{ if(!G || !G.scen) return; const s = SC.find(x => x.id === G.scen.id), left = G.scen.end - (G.year * 52 + G.week), p = document.getElementById('pane-overview');
    const d = document.createElement('div'); d.className = 'card'; d.style.cssText = 'padding:12px;margin-bottom:10px;border:1px solid #f5c518';
    d.innerHTML = `<b>${s.ic} Scenario: ${s.n}</b> ${G.scen.done ? '· finished' : `· ${Math.max(0, left)} weeks left`}<div style="font-size:13px;margin-top:4px">${s.d}</div><div style="font-size:13px;margin-top:4px">Progress: <b>${s.prog()}</b></div>`;
    p.prepend(d); }catch(e){ console.warn(e); }
};

/* ---------- what's new tour (once per device) ---------- */
const _ss = window.showScreen;
window.showScreen = showScreen = function(id){
  _ss.apply(this, arguments);
  if(id === 'scr-game' && !localStorage.smw_go_tour){ localStorage.smw_go_tour = '1'; setTimeout(() => showModal(`<h2>🎉 The Grand Opening Update</h2>
    <div style="font-size:14px;line-height:1.6;margin:8px 0 14px">
    <div>🏪 <b>Walk in:</b> open any store and tap <b>Walk in</b>. Lay out aisles and checkouts, and watch shoppers shop.</div>
    <div>🥫 <b>Products:</b> real brands, end caps, deals of the week and recalls.</div>
    <div>👥 <b>People:</b> store hours and open days, worker pay and happiness, community programs and your social feed.</div>
    <div>⚔️ <b>Overview:</b> price wars, poaching, weather forecasts, more holidays and Grocer of the Year.</div>
    <div>🎯 <b>Scenarios</b> and 🕰️ <b>Eras</b> are new on the title screen.</div>
    <div>🏬 <b>Superstore DLC:</b> store formats, gas stations, coffee shops and your own trucks.</div></div>
    <button class="btn" onclick="closeModal('modal')">Let’s go</button>`), 1200); }
};
})();
