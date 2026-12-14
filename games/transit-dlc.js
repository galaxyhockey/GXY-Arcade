/* Transit Tycoon XP Store DLCs, loaded after the main script and gxy.js.
   Vice City: a new coastal city with its own map and objectives.
   Metro Builder: subway construction scenarios plus two tools (express service, tunnel boring machine).
   Uses CITIES, MODES, W, H, S, genCity, roundTrip, endDay, save, load, newGame, openCity, render, news, fmt, num, key, city. */
(function(){
  const own = id => !!(window.GXY && GXY.wallet().owned[id]) || !!sessionStorage.dlc_test;
  const VICE = own('vice-city-transit'), METRO = own('metro-builder');
  const box = document.getElementById('lines') && document.getElementById('lines').closest('.card');
  if(box) box.insertAdjacentHTML('afterend', `<div class="card" id="ttDlc"></div>`);

  /* ---------------- Vice City ---------------- */
  if(VICE){
    CITIES.push({ id:'vice', name:'Vice City', seed:77, unlock:0, traffic:1.35, water:'coast' });
    const _gen = genCity;
    window.genCity = genCity = function(c){
      if(c.id !== 'vice') return _gen(c);
      const t = [];
      for(let y = 0; y < H; y++){ const row = []; for(let x = 0; x < W; x++){
        let z = 'res', d = 1 + ((x * 7 + y * 3) % 3 === 0 ? 1 : 0);
        if(x >= 12) z = 'water', d = 0;                                     // the Atlantic
        else if(x === 11) z = 'com', d = y < 2 || y > 8 ? 1 : 3;            // Ocean Beach strip: hotels and clubs
        else if(x === 9 && y !== 2 && y !== 6) z = 'water', d = 0;          // the bay, two causeways
        else if(x === 10) z = y % 3 ? 'res' : 'park', d = 2;                // beach neighborhoods
        else if(x >= 2 && x <= 5 && y >= 6) z = 'com', d = 3;               // Downtown Vice
        else if(x <= 2 && y <= 2) z = 'ind', d = 2;                         // airport and cargo district
        else if(x <= 1) z = 'ind', d = 1;
        else if((x + y) % 7 === 0) z = 'park', d = 0;
        row.push({ z, d }); } t.push(row); }
      return t;
    };
    const GOALS = [
      ['Open a stop on Ocean Beach', c => Object.keys(c.stations).some(k => k.split(',')[0] === '11'), 250000],
      ['Run a line across a causeway', c => c.lines.some(l => l.stops.some(k => +k.split(',')[0] >= 10) && l.stops.some(k => +k.split(',')[0] <= 8)), 400000],
      ['Carry 15,000 riders a day in Vice City', c => (c.hist[c.hist.length - 1] || 0) >= 15000, 600000],
      ['Open a subway line with 4+ stations', c => c.lines.some(l => l.type === 'sub' && l.stops.length >= 4), 800000],
      ['Reach 80% satisfaction', c => c.sat >= 80, 700000],
      ['Carry 50,000 riders a day in Vice City', c => (c.hist[c.hist.length - 1] || 0) >= 50000, 2000000] ];
    window._viceGoals = GOALS;
  }

  /* ---------------- Metro Builder ---------------- */
  const SCN = [
    { id:'relief', n:'Downtown Relief Line', city:'harbor', cash:60000000, days:45, d:'Buses are gridlocked. Build a subway that carries 25,000 riders a day.', ok:s => s.riders >= 25000 },
    { id:'crosstown', n:'Crosstown Connector', city:'pine', cash:45000000, days:40, d:'Link both banks of the river by subway and reach 70% satisfaction.', ok:s => S.cities.pine.lines.some(l => l.type === 'sub' && l.stops.length >= 5) && S.cities.pine.sat >= 70 },
    { id:'budget', n:'Shoestring Subway', city:'sun', cash:22000000, days:60, d:'A tiny budget. Open two subway lines and carry 12,000 riders a day without going broke.', ok:s => S.cities.sun.lines.filter(l => l.type === 'sub').length >= 2 && s.riders >= 12000 && S.cash > 0 },
    { id:'megaproject', n:'The Megaproject', city:'metro', cash:150000000, days:60, d:'Metro Bay wants a world-class network: 80,000 riders a day.', ok:s => s.riders >= 80000 } ];
  const best = () => { try{ return JSON.parse(localStorage.getItem('tt_metro_best')) || {}; }catch(e){ return {}; } };
  if(METRO){
    const _save = save;
    window.save = save = function(){ if(S && S.scn){ try{ localStorage.setItem('tt_metro', JSON.stringify(S)); }catch(e){} return; } _save(); };
    const _rt = roundTrip;
    window.roundTrip = roundTrip = function(l, band, c){ const r = _rt(l, band, c); return l.express ? r * .78 : r; };
    const applyTbm = () => { MODES.sub.tunnel = S && S.tbm ? 31500 : 45000; };
    window.ttExpress = function(i){ const l = city().lines[i]; l.express = !l.express; news(`🚄 ${l.name}: express service ${l.express ? 'on (faster trips, higher running costs)' : 'off'}.`); save(); render(); };
    window.ttTbm = function(){ if(S.tbm || S.cash < 8000000) return; S.cash -= 8000000; S.tbm = true; applyTbm(); news('🛠️ Tunnel boring machine purchased: subway tunnels now cost 30% less.'); save(); render(); };
    window.ttScn = function(id){ const sc = SCN.find(x => x.id === id); newGame(); S.cities = {}; openCity(sc.city, true); S.cash = sc.cash; S.scn = { id, start:S.day }; S.log = []; news(`🚇 <b>${sc.n}</b>: ${sc.d} You have ${sc.days} days.`); applyTbm(); save(); render(); };
    window.ttScnQuit = function(){ localStorage.removeItem('tt_metro'); load(); applyTbm(); render(); };
    try{ const sv = JSON.parse(localStorage.getItem('tt_metro')); if(sv && sv.scn) S = sv; }catch(e){}
    applyTbm();
    // express running cost: +35% per express line
    const _sim = window.simulate;
    if(_sim) window.simulate = simulate = function(c){ const r = _sim(c); c.lines.forEach(l => { if(l.express) r.cost += 900 * (l.peak + l.off); }); return r; };
  }

  const _end = endDay;
  window.endDay = endDay = function(silent){
    _end(silent);
    if(VICE && S.cities.vice){ const c = S.cities.vice; c.goals = c.goals || {};
      window._viceGoals.forEach(([n, test, pay], i) => { if(!c.goals[i] && test(c)){ c.goals[i] = 1; S.cash += pay; news(`🌴 Vice City goal: ${n}! +${fmt(pay)}`); if(window.GXY) GXY.event('transit-tycoon', 'vice'); } }); }
    if(METRO && S.scn){ const sc = SCN.find(x => x.id === S.scn.id), left = sc.days - (S.day - S.scn.start);
      if(sc.ok(S) || left <= 0){ const won = sc.ok(S), b = best(); if(won){ b[sc.id] = Math.max(b[sc.id] || 0, left); localStorage.setItem('tt_metro_best', JSON.stringify(b)); if(window.GXY) GXY.event('transit-tycoon', 'metro'); }
        localStorage.removeItem('tt_metro'); load(); S.metroResult = `${won ? '🏆 Scenario complete' : '⌛ Out of time'}: ${sc.n}${won ? ` with ${left} days to spare` : ''}.`; } }
    save();
  };

  const _render = render;
  window.render = render = function(){
    _render(); const el = document.getElementById('ttDlc'); if(!el) return;
    let h = '';
    if(S.metroResult) h += `<p><b>${S.metroResult}</b></p>`;
    if(!VICE) h += `<p class="dim">🌆 <b>Vice City</b> (XP Store DLC): a coastal city with beaches, causeways and six objectives. <a href="../store.html" style="color:inherit">XP Store</a></p>`;
    else if(S.cities.vice && S.cur === 'vice'){ const c = S.cities.vice, g = c.goals || {}; h += `<h2>🌴 Vice City objectives</h2>${window._viceGoals.map(([n, , pay], i) => `<div>${g[i] ? '✅' : '⬜'} ${n} <span class="dim">· ${fmt(pay)}</span></div>`).join('')}`; }
    else if(!S.cities.vice && !S.scn) h += `<p>🌴 <b>Vice City</b> is yours: tap its tab above to open service there for free.</p>`;
    if(!METRO) h += `<p class="dim">🚇 <b>Metro Builder</b> (XP Store DLC): four subway scenarios, express service and a tunnel boring machine. <a href="../store.html" style="color:inherit">XP Store</a></p>`;
    else if(S.scn){ const sc = SCN.find(x => x.id === S.scn.id); h += `<h2>🚇 ${sc.n}</h2><p class="dim">${sc.d}</p><p>${sc.days - (S.day - S.scn.start)} days left. Your main company is saved separately.</p><button class="tool" onclick="ttScnQuit()">✖ Abandon scenario</button>`; }
    else { const b = best(); h += `<h2>🚇 Metro Builder</h2><div class="row" style="flex-wrap:wrap;gap:6px">${SCN.map(sc => `<button class="tool" onclick="ttScn('${sc.id}')" title="${sc.d}">${b[sc.id] != null ? '🏆 ' : ''}${sc.n}</button>`).join('')}</div>`; }
    if(METRO){ const c = city(); h += `<div class="row" style="flex-wrap:wrap;gap:6px;margin-top:8px"><button class="tool ${S.tbm ? 'on' : ''}" onclick="ttTbm()" ${S.tbm ? 'disabled' : ''}>🛠️ Tunnel boring machine ${S.tbm ? '✓' : fmt(8000000)}</button>${c.lines.map((l, i) => l.type === 'sub' ? `<button class="tool ${l.express ? 'on' : ''}" onclick="ttExpress(${i})">🚄 ${l.name} express${l.express ? ' ✓' : ''}</button>` : '').join('')}</div>`; }
    el.innerHTML = h; el.style.display = h ? '' : 'none';
  };
  render();
})();
