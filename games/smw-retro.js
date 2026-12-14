/* Supermarket Wars: Retro Retail (XP Store DLC). Start a chain in 1955 and grow it through retail history:
   eras with their own store format, a historical tech tree (no barcode scanners before 1974) and real-era events.
   Loaded after smw-*.js and gxy.js. Uses G, ensureV7State, startResearch, smwRunWeek, refreshHUD, showModal, toast, money. State: G.retro. */
(function(){
const ev = (t, v) => { try{ if(window.GXY) GXY.event('supermarket-wars', t, v); }catch(e){} };
  const owned = () => !!(window.GXY && GXY.wallet().owned['retro-retail']) || !!sessionStorage.dlc_test;
  const ERAS = [
    { y:1955, n:'Neighborhood Grocer', f:'Corner grocery with a butcher counter', m:.96 },
    { y:1962, n:'Supermarket Age', f:'Self-service supermarket with a big parking lot', m:1 },
    { y:1975, n:'Superstore Era', f:'Superstore with a deli, bakery and scanners', m:1.02 },
    { y:1985, n:'Warehouse Clubs', f:'Bulk aisles and membership pricing', m:1.03 },
    { y:1995, n:'Supercenter Wars', f:'Groceries plus general merchandise under one roof', m:1.04 },
    { y:2008, n:'Click & Collect', f:'Online orders and curbside pickup', m:1.05 },
    { y:2020, n:'Modern Retail', f:'Delivery apps, self-checkout and data everywhere', m:1.06 } ];
  // the year each technology became realistic for grocers
  const TECH_YEAR = { cameras:1968, scanners:1974, pricetags:2005, webads:1996, loyalty:2010, selfcheck:1992, inventory:1998, coldchain:1960, cyber:2000,
    aipricing:2017, lockers:2012, analytics:2003, campus:1985, drones:2022, robots:2015, cashierless:2018, aishopper:2024 };
  const EVENTS = [
    [1957, '🍽️ TV dinners are everywhere. Frozen food aisles boom.', g => g.cash += 4000],
    [1964, '🛒 Shopping carts with child seats roll out. Families shop longer.', g => g.cash += 6000],
    [1973, '⛽ Oil crisis: delivery costs spike.', g => g.cash -= 15000],
    [1974, '📟 The first barcode is scanned at a checkout. Scanners can now be researched.', null],
    [1980, '📈 Double-digit inflation squeezes shoppers.', g => g.cash -= 20000],
    [1992, '🖥️ Self-checkout lanes appear in stores.', null],
    [1996, '🌐 The web arrives. Online ads are possible.', null],
    [2000, '🐛 Y2K passes without disaster. Back offices upgrade anyway.', g => g.cash -= 10000],
    [2008, '📉 The Great Recession: shoppers trade down to store brands.', g => g.cash -= 40000],
    [2010, '📱 Smartphones everywhere. Loyalty apps take off.', null],
    [2020, '😷 Pandemic panic buying, then an online ordering boom.', g => g.cash += 60000] ];
  const era = () => { const y = G.year; let e = ERAS[0]; for(const x of ERAS) if(y >= x.y) e = x; return e; };

  // Eras: its own mode card on the title screen (Grand Opening update). Start in 1955, 1980, 2000 or today.
  const STARTS = [[1955, '🎙️ 1955', 'Neighborhood grocer, no scanners, no computers'], [1980, '📼 1980', 'Supermarkets, inflation and the first scanners'], [2000, '💿 2000', 'Supercenters, Y2K and the early web'], [new Date().getFullYear(), '📱 Today', 'Delivery apps, self-checkout and data everywhere']];
  const grid = document.querySelector('#scr-title .mode-grid') || document.querySelector('.mode-grid');
  if(grid){ grid.insertAdjacentHTML('beforeend', `<div class="mode-card" onclick="smwErasPick()"><div class="mi">🕰️</div><div class="mn">Eras${owned() ? '' : ' <span style="font-size:12px;color:var(--dim)">(DLC)</span>'}</div><div class="md">Pick a year and grow your chain through retail history. Technology unlocks only when it was invented, and real events hit along the way.</div></div>`); }
  window.smwErasPick = function(){
    if(!owned()) return showModal(`<h2>🕰️ Eras</h2><p style="margin:8px 0">Eras mode is part of the <b>Retro Retail</b> DLC: start in 1955, 1980, 2000 or today and grow through retail history.</p><a class="btn" href="../store.html" style="display:inline-block;text-decoration:none">🛒 Get it in the XP Store</a> <button class="btn ghost" onclick="closeModal('modal')">Close</button>`);
    showModal(`<h2>🕰️ Eras: pick your starting year</h2><div style="display:grid;gap:8px;margin-top:10px">${STARTS.map(([y, n, d]) => `<button class="btn" style="text-align:left" onclick="closeModal('modal');smwErasStart(${y})"><b>${n}</b><br><span style="font-size:12px;font-weight:400">${d}</span></button>`).join('')}</div>`);
  };
  const _cm = window.chooseMode;
  window.chooseMode = chooseMode = function(m){ window.SMW_ERA_START = null; return _cm.apply(this, arguments); };
  window.smwErasStart = function(y){ chooseMode('campaign'); window.SMW_ERA_START = y; const t = document.getElementById('setupTitle'); if(t) t.textContent = `New Eras Game: ${y}`; };

  const _ens = ensureV7State;
  window.ensureV7State = ensureV7State = function(){
    _ens.apply(this, arguments);
    if(G && !G.retro && G.week === 1 && !G.stores.length && window.SMW_ERA_START){
      const y = window.SMW_ERA_START; window.SMW_ERA_START = null; ev('eras_start');
      G.year = y; G.retro = { done:{}, era:0, start:y }; G.retro.era = ERAS.indexOf(era());
      EVENTS.forEach(([ey]) => { if(ey < y) G.retro.done[ey] = 1; }); }
  };
  const _res = window.startResearch;
  window.startResearch = function(id){
    if(G && G.retro && TECH_YEAR[id] && G.year < TECH_YEAR[id]){ toast(`Not invented yet. Available in ${TECH_YEAR[id]}.`); return; }
    return _res(id);
  };
  const _run = window.smwRunWeek;
  window.smwRunWeek = function(){
    const r = _run.apply(this, arguments); if(!G || !G.retro) return r;
    const R = G.retro, e = era(), i = ERAS.indexOf(e);
    if(i > R.era){ R.era = i; showModal(`<h2>📜 A new era: ${e.n} (${e.y})</h2><p style="margin:8px 0">Stores now look like: <b>${e.f}</b>.</p><p style="color:var(--dim)">Shoppers spend a little more in each new era. New technology unlocks as history catches up.</p><button class="btn" onclick="closeModal('modal')">Onward</button>`);
      if(window.GXY) GXY.event('supermarket-wars', 'eras', i); }
    for(const [y, t, fx] of EVENTS) if(G.year >= y && !R.done[y]){ R.done[y] = 1; if(fx) fx(G); toast(t); if(G.emp && G.emp.news){ G.emp.news.unshift(`${y} · ${t}`); G.emp.news.length = Math.min(G.emp.news.length, 10); } }
    const rev = G.stores.reduce((s, x) => s + (x.lastRev || 0), 0), extra = Math.round(rev * (e.m - 1) * .5); G.cash += extra;
    return r;
  };
  const _hud = window.refreshHUD;
  if(_hud) window.refreshHUD = refreshHUD = function(){ _hud.apply(this, arguments); const h = document.getElementById('hudWeek'); if(G && G.retro && h && !h.dataset.r){ h.textContent += ' · ' + era().n; } };
})();
