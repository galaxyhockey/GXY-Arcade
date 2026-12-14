/* Neon Siege: After Dark (XP Store DLC). Night-time tower defense: EMP drones, splitters, stealth crawlers,
   four new towers, two blackout maps and a five-night Nightfall campaign.
   Loaded after the main script and gxy.js; uses MAPS, DIFFS, SETUP, TOWERS, ENEMY_TYPES, G, ctx, canvas, TILE, buildWave, update, draw,
   hitEnemy, checkKill, waveComplete, enemyForWave, renderStart, startGame, showModal, closeModal, toast. */
(function(){
  const owned = () => !!(window.GXY && GXY.wallet().owned['after-dark']) || !!sessionStorage.dlc_test;
  const host = document.getElementById('mapPick');
  if(!owned()){ if(host) host.parentElement.insertAdjacentHTML('beforebegin', `<p style="color:var(--dim);font-size:13px;margin:6px 0">🌙 <b>After Dark</b> (XP Store DLC): blackout maps, EMP drones, stealth crawlers, four new towers and the Nightfall campaign. <a href="../store.html" style="color:inherit">Get it in the XP Store</a></p>`); return; }

  Object.assign(MAPS, {
    blackout:{ name:'🌙 Blackout Grid', dd:'After Dark · city power is out', path:[[-1,3],[8,3],[8,11],[13,11],[13,5],[18,5]], night:true },
    eclipse:{ name:'🌑 Eclipse Loop', dd:'After Dark · long and dark', path:[[-1,12],[4,12],[4,2],[10,2],[10,9],[15,9],[15,1],[18,1]], night:true } });
  Object.assign(ENEMY_TYPES, {
    drone:{ name:'EMP Drone', hp:30, speed:1.6, gold:9, color:'#38bdf8', r:9 },
    splitter:{ name:'Splitter', hp:46, speed:1.1, gold:8, color:'#fb7185', r:13 },
    crawler:{ name:'Stealth Crawler', hp:40, speed:1.25, gold:10, color:'#334155', r:10 } });
  Object.assign(TOWERS, {
    searchlight:{ name:'Searchlight', emoji:'🔦', cost:80, dd:'Lights the dark, reveals stealth', color:'#fde047', range:3.2, dmg:3, rate:.45, splash:0, slow:0, proj:'#fef08a', light:3.4, reveal:true },
    pulse:{ name:'Pulse', emoji:'📳', cost:140, dd:'EMP-proof shockwave', color:'#34d399', range:2.2, dmg:11, rate:1.2, splash:1.8, slow:0, proj:'#6ee7b7', hard:true },
    flare:{ name:'Flare', emoji:'🎆', cost:100, dd:'Slows and reveals', color:'#fb923c', range:2.8, dmg:4, rate:.8, splash:.8, slow:.4, proj:'#fdba74', light:2.4, reveal:true },
    laser:{ name:'Laser', emoji:'🔆', cost:240, dd:'Constant beam, melts armor', color:'#f43f5e', range:3.4, dmg:5, rate:.12, splash:0, slow:0, proj:'#fda4af' } });

  const NIGHTS = [
    { map:'blackout', diff:'normal', waves:8, n:'Night 1 · Lights Out' },
    { map:'zigzag', diff:'normal', waves:10, n:'Night 2 · Drone Swarm' },
    { map:'eclipse', diff:'hard', waves:10, n:'Night 3 · Eclipse' },
    { map:'spiral', diff:'hard', waves:12, n:'Night 4 · The Long Dark' },
    { map:'blackout', diff:'brutal', waves:15, n:'Night 5 · Nightfall' } ];
  const prog = () => +(localStorage.getItem('ns_nightfall') || 0);
  const isNight = () => G && (MAPS[G.map] && MAPS[G.map].night || G.nightfall != null);

  const towerDef = t => TOWERS[t.key] || {};
  const revealed = e => G.towers.some(t => towerDef(t).reveal && Math.hypot(t.x - e.x, t.y - e.y) <= t.range);
  const _build = buildWave;
  window.buildWave = buildWave = function(n){
    const s = _build(n); if(!isNight()) return s;
    if(n >= 2) s.forEach((sp, i) => { if(sp.type !== 'boss' && i % 4 === 1) sp.type = n >= 5 ? ['drone', 'splitter', 'crawler'][i % 3] : 'drone'; });
    return s;
  };
  const _hit = hitEnemy;
  window.hitEnemy = hitEnemy = function(e, src){ if(e.type === 'crawler' && !revealed(e)){ const d = src.dmg; src.dmg = d * .3; _hit(e, src); src.dmg = d; return; } _hit(e, src); };
  const _kill = checkKill;
  window.checkKill = checkKill = function(e, src){
    const was = e.dead; _kill(e, src);
    if(!was && e.dead && e.type === 'splitter') for(let k = 0; k < 2; k++){ const c = enemyForWave('swarm', G.wave); Object.assign(c, { x:e.x + (k ? 6 : -6), y:e.y, seg:e.seg }); G.enemies.push(c); }
  };
  const _upd = update;
  window.update = update = function(dt){
    _upd(dt); if(!G || G.paused || G.ended) return;
    for(const e of G.enemies) if(e.type === 'drone' && !e.dead) for(const t of G.towers) if(!towerDef(t).hard && Math.hypot(t.x - e.x, t.y - e.y) < TILE * 1.3) t.cd = Math.max(t.cd, 1.2);
  };
  const _draw = draw;
  window.draw = draw = function(){
    _draw(); if(!ctx || !isNight()) return;
    const W = canvas.width, H = canvas.height; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H);
    for(const t of G.towers){ const r = (towerDef(t).light || 1.3) * TILE; ctx.moveTo(t.x + r, t.y); ctx.arc(t.x, t.y, r, 0, Math.PI * 2, true); }
    const end = G.path[G.path.length - 1]; ctx.moveTo(end.x + 60, end.y); ctx.arc(end.x, end.y, 60, 0, Math.PI * 2, true);
    ctx.fillStyle = 'rgba(2,4,12,.82)'; ctx.fill('evenodd'); ctx.restore();
    for(const e of G.enemies) if(e.type === 'drone'){ ctx.strokeStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(e.x, e.y, TILE * 1.3, 0, 7); ctx.stroke(); }
  };
  const _wc = waveComplete;
  window.waveComplete = waveComplete = function(){
    _wc(); if(!G || G.nightfall == null) return; const N = NIGHTS[G.nightfall];
    if(G.wave >= N.waves){ G.ended = true; G.paused = true; const nx = Math.max(prog(), G.nightfall + 1); localStorage.setItem('ns_nightfall', nx); if(window.GXY) GXY.event('neon-siege', 'nightfall', nx);
      window._allowClose = true; showModal(`<h2>🌅 Dawn breaks. ${N.n} survived!</h2><p style="margin:8px 0">${nx >= NIGHTS.length ? 'You beat the whole Nightfall campaign!' : 'The next night is unlocked.'}</p><button class="btn" onclick="closeModal();location.reload()">Back to the menu</button>`); }
  };
  window.nfStart = function(i){ const N = NIGHTS[i]; SETUP.map = N.map; SETUP.diff = N.diff; startGame(); G.nightfall = i; toast(`🌙 ${N.n}: survive ${N.waves} waves.`); };
  const _rs = renderStart;
  window.renderStart = renderStart = function(){
    _rs(); const p = document.getElementById('nfPick'), done = prog();
    const html = `<div class="field" id="nfPick"><label>🌙 Nightfall campaign · ${done}/${NIGHTS.length}</label><div class="pickrow">${NIGHTS.map((N, i) => `<div class="pill ${i > done ? '' : 'on'}" ${i > done ? 'style="opacity:.45"' : `onclick="nfStart(${i})"`}><div class="pn">${i < done ? '✅ ' : i > done ? '🔒 ' : '▶ '}${N.n}</div><div class="pd">${MAPS[N.map].name} · ${N.waves} waves</div></div>`).join('')}</div></div>`;
    if(p) p.outerHTML = html; else host.closest('.field').insertAdjacentHTML('beforebegin', html);
  };
  renderStart();
})();
