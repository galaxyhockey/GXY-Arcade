/* Neon Siege: OVERDRIVE update. 12-sector campaign with stars, Tech Lab, tower specializations (Lv 3) and Lv 5 cap,
   targeting modes, abilities (Overcharge, Orbital Strike, Cryo Pulse), interest, wave preview,
   new enemies (Shielded, Medic, Phaser, Juggernaut, Overlord) and four new maps.
   Loaded last; wraps the page's globals the same way neon-extra.js and neon-dark.js do. */
(function(){
  const LS = (k, d) => { try{ return JSON.parse(localStorage.getItem(k)) ?? d; }catch(e){ return d; } };
  const SV = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} };
  const ev = (t, v) => { if(window.GXY) GXY.event('neon-siege', t, v); };

  /* ---------- maps ---------- */
  Object.assign(MAPS, {
    lattice:{ name:'Lattice', dd:'Three long switchbacks', path:[[-1,2],[4,2],[4,11],[9,11],[9,2],[13,2],[13,11],[18,11]] },
    hourglass:{ name:'Hourglass', dd:'The path crosses itself', path:[[-1,6],[5,6],[5,1],[12,1],[12,12],[5,12],[5,8],[18,8]] },
    serpent:{ name:'Serpent', dd:'Drops in from the top', path:[[2,-1],[2,11],[6,11],[6,2],[10,2],[10,11],[14,11],[14,2],[18,2]] },
    fortress:{ name:'Fortress', dd:'Spirals into the core', path:[[-1,1],[16,1],[16,12],[1,12],[1,4],[13,4],[13,9],[4,9],[4,7],[18,7]] } });

  /* ---------- enemies ---------- */
  Object.assign(ENEMY_TYPES, {
    shield:{ name:'Shielded', hp:34, speed:1.15, gold:10, color:'#60a5fa', r:12 },
    medic:{ name:'Medic', hp:30, speed:1.2, gold:11, color:'#4ade80', r:11 },
    phaser:{ name:'Phaser', hp:26, speed:1.4, gold:11, color:'#c084fc', r:10 },
    jugg:{ name:'Juggernaut', hp:260, speed:0.75, gold:55, color:'#f97316', r:18 },
    overlord:{ name:'Overlord', hp:1500, speed:0.55, gold:300, color:'#e11d48', r:25 } });
  const _efw = enemyForWave;
  window.enemyForWave = enemyForWave = function(type, n){
    const e = _efw(type, n);
    if(type === 'shield') e.shield = e.maxShield = Math.round(e.maxHp * 0.8);
    e.tick = 0;
    return e;
  };
  const _bw = buildWave;
  window.buildWave = buildWave = function(n){
    if(G.preview && G.preview.n === n){ const s = G.preview.s; G.preview = null; return s; }
    const s = _bw(n);
    if(n % 20 === 0) s.forEach(sp => { if(sp.type === 'boss') sp.type = 'overlord'; });
    else if(n % 5 === 0 && n % 10) s.unshift({ type:'jugg', delay:0 });
    if(n >= 7) s.forEach((sp, i) => { if(i % 5 === 2 && ['grunt','runner','swarm'].includes(sp.type)) sp.type = n >= 12 ? ['shield','medic','phaser'][i % 3] : ['shield','medic'][i % 2]; });
    return s;
  };
  function makePreview(){ const n = G.wave + 1; G.preview = null; G.preview = { n, s:buildWave(n) }; showPreview(); }
  function showPreview(){
    const el = document.getElementById('nsPreview'); if(!el || !G.preview) return;
    const c = {}; G.preview.s.forEach(sp => c[sp.type] = (c[sp.type] || 0) + 1);
    el.innerHTML = `<b>Next wave ${G.preview.n}:</b> ` + Object.entries(c).map(([k, v]) => `<span style="color:${ENEMY_TYPES[k].color}">●</span> ${v} ${esc(ENEMY_TYPES[k].name)}`).join(' · ');
  }

  /* ---------- specializations ---------- */
  const SPECS = {
    blaster:[['minigun','🌀 Minigun','Fires twice as fast',{rate:.5}],['piercer','🗡️ Piercer','Double damage',{dmg:2}]],
    cannon:[['mortar','🎇 Mortar','+2 range, bigger blasts',{range:2, splash:.5}],['cluster','💣 Cluster','+60% blast size, +30% damage',{splashX:1.6, dmg:1.3}]],
    frost:[['glacier','🧊 Glacier','Much stronger slow',{slowMul:.3}],['shatter','💎 Shatter','2.5× damage to slowed foes',{}]],
    sniper:[['deadeye','👁️ Deadeye','25% chance to hit for 3×',{}],['breaker','🔨 Armor Breaker','Marked foes take +25% from all towers',{}]],
    tesla:[['storm','🌩️ Storm','Chains to 6 targets',{chain:6}],['overload','🔋 Overload','+80% damage',{dmg:1.8}]] };
  const GENERIC = [['overclock','⏩ Overclock','Fires 35% faster',{rate:.65}],['longshot','🔭 Longshot','+35% range',{rangeX:1.35}]];
  const specsFor = k => SPECS[k] || GENERIC;
  function applyBoost(t){ t.level++; t.dmg *= 1.4; t.range *= 1.08; t.rate *= 0.92; }
  window.upgradeTower = upgradeTower = function(){
    const t = G.selectedPlaced; if(!t || t.level >= 5 || (t.level === 3 && !t.spec)) return;
    const cost = UPGRADE_COST(t); if(G.gold < cost){ toast('Not enough gold.'); return; }
    G.gold -= cost; applyBoost(t); refreshHUD(); renderSelInfo(); toast(t.emoji + ' Upgraded to Lv ' + t.level);
  };
  window.nsSpec = function(i){
    const t = G.selectedPlaced; if(!t || t.spec) return; const cost = UPGRADE_COST(t);
    if(G.gold < cost){ toast('Not enough gold.'); return; }
    const [id, name, , m] = specsFor(t.key)[i];
    G.gold -= cost; applyBoost(t); t.spec = id;
    if(m.rate) t.rate *= m.rate; if(m.dmg) t.dmg *= m.dmg; if(m.range) t.range += m.range * TILE; if(m.rangeX) t.range *= m.rangeX;
    if(m.splash) t.splash += m.splash; if(m.splashX) t.splash *= m.splashX; if(m.chain) t.chain = m.chain; if(m.slowMul) t.slowMul = m.slowMul;
    ev('spec', 1); refreshHUD(); renderSelInfo(); toast(name + ' online!');
  };
  window.nsAim = function(m){ if(G.selectedPlaced){ G.selectedPlaced.aim = m; renderSelInfo(); } };
  const _rsi = renderSelInfo;
  window.renderSelInfo = renderSelInfo = function(){
    _rsi(); const t = G.selectedPlaced, box = document.querySelector('#selInfo .sel-info'); if(!t || !box) return;
    const up = box.querySelector('button.cyan'), cost = UPGRADE_COST(t);
    if(t.spec){ const s = specsFor(t.key).find(x => x[0] === t.spec); box.firstElementChild.insertAdjacentHTML('afterend', `<div style="color:var(--purple);font-weight:700;font-size:.75rem">${s[1]}</div>`); }
    if(t.level >= 5 && up){ up.disabled = true; up.textContent = '★ MAX LEVEL'; }
    else if(t.level === 3 && !t.spec && up){
      up.parentElement.insertAdjacentHTML('beforebegin', `<div style="margin-top:.5rem;font-weight:800;font-size:.75rem;color:var(--gold)">CHOOSE A SPECIALIZATION · ${cost}g</div>` +
        specsFor(t.key).map((s, i) => `<button class="btn sm" style="width:100%;margin-top:.3rem;text-align:left" ${G.gold < cost ? 'disabled' : ''} onclick="nsSpec(${i})"><b>${s[1]}</b><br><span style="font-size:.7rem;color:var(--dim)">${s[2]}</span></button>`).join(''));
      up.remove();
    }
    box.insertAdjacentHTML('beforeend', `<div style="display:flex;gap:.25rem;margin-top:.45rem">${[['first','First'],['last','Last'],['strong','Strong'],['close','Close']].map(([k, n]) => `<button class="btn sm ${(t.aim || 'first') === k ? 'cyan' : 'ghost'}" style="flex:1;padding:.35rem 0;font-size:.7rem" onclick="nsAim('${k}')">${n}</button>`).join('')}</div>`);
  };

  /* ---------- combat hooks ---------- */
  const _hit = hitEnemy;
  window.hitEnemy = hitEnemy = function(e, src){
    if(e.dead) return _hit(e, src);
    const tw = src.src || src, d = src.dmg; let k = 1;
    if(e.markT > 0) k *= 1.25;
    if(tw.spec === 'deadeye' && Math.random() < .25){ k *= 3; G.effects.push({ type:'burst', x:e.x, y:e.y, color:'#fde047', r:22, life:.3, maxLife:.3 }); }
    if(tw.spec === 'shatter' && e.slowT > 0) k *= 2.5;
    let dmg = d * k;
    if(e.shield > 0){ const a = Math.min(e.shield, dmg); e.shield -= a; dmg -= a; }
    src.dmg = dmg; _hit(e, src); src.dmg = d;
    if(tw.spec === 'breaker') e.markT = 3;
  };
  const _upd = update;
  window.update = update = function(dt){
    _upd(dt); if(!G || G.paused || G.ended) return;
    const s = dt * G.speed;
    if(G.overT > 0) G.overT -= s;
    for(const k in G.cd) G.cd[k] = Math.max(0, G.cd[k] - s);
    for(const e of G.enemies){
      if(e.dead) continue;
      if(e.markT > 0) e.markT -= s;
      e.tick += s;
      if(e.type === 'medic' && e.tick >= 1){ e.tick = 0; for(const o of G.enemies) if(o !== e && !o.dead && dist(o.x, o.y, e.x, e.y) < TILE * 1.6) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * .05); G.effects.push({ type:'burst', x:e.x, y:e.y, color:'#4ade80', r:TILE * 1.6 / 1.4, life:.3, maxLife:.3 }); }
      if(e.type === 'phaser' && e.tick >= 3){ e.tick = 0; const n = G.path[e.seg + 1]; if(n){ const dd = dist(e.x, e.y, n.x, n.y), m = Math.min(dd, TILE * 1.6); spawnEffect(e.x, e.y, '#c084fc'); e.x += (n.x - e.x) / dd * m; e.y += (n.y - e.y) / dd * m; } }
      if(e.type === 'overlord' && e.tick >= 4){ e.tick = 0; for(let i = 0; i < 2; i++){ const c = enemyForWave('runner', G.wave); Object.assign(c, { x:e.x, y:e.y, seg:e.seg }); G.enemies.push(c); } }
    }
    if(++G.uiT % 15 === 0) renderAbilities();
  };
  const _draw = draw;
  window.draw = draw = function(){
    _draw(); if(!ctx || !G) return;
    for(const e of G.enemies){
      if(e.dead) continue;
      if(e.shield > 0){ ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * e.shield / e.maxShield); ctx.stroke(); }
      if(e.markT > 0){ ctx.fillStyle = '#f43f5e'; ctx.font = 'bold 11px Inter'; ctx.textAlign = 'center'; ctx.fillText('✖', e.x, e.y - e.r - 11); }
      if(e.type === 'medic'){ ctx.fillStyle = '#fff'; ctx.fillRect(e.x - 5, e.y - 1.5, 10, 3); ctx.fillRect(e.x - 1.5, e.y - 5, 3, 10); }
    }
    for(const t of G.towers) if(t.spec){ ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 2; roundRect(t.x - 17, t.y - 17, 34, 34, 8); ctx.stroke(); }
    if(G.overT > 0){ ctx.fillStyle = 'rgba(245,196,81,.07)'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    if(G.aiming && G.mouse){ ctx.strokeStyle = '#f97316'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(G.mouse.x, G.mouse.y, TILE * 1.8, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
  };

  /* ---------- abilities ---------- */
  const lab = () => LS('ns_lab', {});
  const AB = { over:['⚡','Overcharge','Towers fire 2× for 6s',50], strike:['☄️','Orbital Strike','Tap the grid to blast an area',40], cryo:['🧊','Cryo Pulse','Slow every enemy for 4s',60] };
  const cdMax = k => AB[k][3] * (1 - .1 * (lab().cool || 0));
  window.nsAbility = function(k){
    if(!G || G.ended || G.cd[k] > 0) return;
    if(k === 'strike'){ G.aiming = !G.aiming; toast(G.aiming ? '☄️ Tap the grid to fire the Orbital Strike' : 'Strike cancelled'); renderAbilities(); return; }
    G.cd[k] = cdMax(k);
    if(k === 'over'){ G.overT = 6; toast('⚡ OVERCHARGE!'); }
    if(k === 'cryo'){ for(const e of G.enemies) if(!e.dead){ e.slowT = 4; e.slowMul = .35; } toast('🧊 Cryo Pulse!'); }
    renderAbilities();
  };
  function renderAbilities(){
    const el = document.getElementById('nsAbil'); if(!el || !G) return;
    el.innerHTML = Object.entries(AB).map(([k, [ic, n, d]]) => { const c = G.cd[k] || 0;
      return `<button class="btn sm ${G.aiming && k === 'strike' ? 'gold' : ''}" style="flex:1;padding:.45rem .2rem" title="${d}" ${c > 0 ? 'disabled' : ''} onclick="nsAbility('${k}')">${ic}<br><span style="font-size:.66rem">${c > 0 ? Math.ceil(c) + 's' : n}</span></button>`; }).join('');
  }
  const _tap = boardTap;
  window.boardTap = boardTap = function(cx, cy){
    if(!G.aiming) return _tap(cx, cy);
    const r = canvas.getBoundingClientRect(), sc = canvas.width / r.width, x = (cx - r.left) * sc, y = (cy - r.top) * sc;
    G.aiming = false; G.cd.strike = cdMax('strike');
    const k0 = G.kills, dmg = 200 + G.wave * 35;
    for(const e of G.enemies) if(!e.dead && dist(x, y, e.x, e.y) < TILE * 1.8){ e.hp -= dmg; checkKill(e, {}); }
    G.effects.push({ type:'burst', x, y, color:'#f97316', r:TILE * 1.8, life:.5, maxLife:.5 });
    if(G.kills > k0) ev('strike', G.kills - k0);
    renderAbilities();
  };

  /* ---------- campaign + lab ---------- */
  const SECTORS = [
    ['Boot Up','zigzag','normal',8], ['Crossfire','cross','normal',10], ['Lattice Run','lattice','normal',10], ['The Gauntlet','spiral','normal',12],
    ['Hourglass','hourglass','hard',12], ['Serpent Drop','serpent','hard',14], ['Old Switchbacks','zigzag','hard',15], ['The Fortress','fortress','hard',15],
    ['Short Fuse','cross','brutal',15], ['Lattice Lockdown','lattice','brutal',18], ['Time Bomb','hourglass','brutal',20], ['Core Meltdown','fortress','brutal',25] ];
  const best = () => LS('ns_sectors', {});
  const totalStars = () => Object.values(best()).reduce((a, b) => a + b, 0);
  const LAB = { gold:['💰','Starting gold','+40 gold per level',5], lives:['❤️','Reinforced core','+3 lives per level',3], disc:['🏷️','Bulk contracts','Towers cost 4% less per level',5], cool:['⏱️','Fast recharge','Abilities recharge 10% faster',3], interest:['🏦','Grid bank','+15 interest cap per level',3] };
  const spent = () => Object.values(lab()).reduce((a, l) => a + l * (l + 1) / 2, 0);
  window.nsLab = function(buy){
    const L = lab();
    if(buy){ const lv = L[buy] || 0, c = lv + 1; if(lv < LAB[buy][3] && totalStars() - spent() >= c){ L[buy] = lv + 1; SV('ns_lab', L); } }
    const avail = totalStars() - spent();
    window._allowClose = true;
    showModal(`<h2>🧪 Tech Lab</h2><p style="color:var(--dim);font-size:.85rem;margin:.3rem 0 .8rem">Earn ⭐ in the Sector Campaign and spend them on permanent upgrades. They work in every mode.</p>
      <div style="font-weight:800;color:var(--gold);margin-bottom:.6rem">⭐ ${avail} available</div>
      ${Object.entries(LAB).map(([k, [ic, n, d, mx]]) => { const lv = L[k] || 0, c = lv + 1;
        return `<div class="lb-row"><span style="font-size:1.3rem">${ic}</span><div style="flex:1"><b>${n}</b> <span class="mono" style="color:var(--cyan)">${lv}/${mx}</span><div style="font-size:.74rem;color:var(--dim)">${d}</div></div>
        <button class="btn sm cyan" ${lv >= mx || avail < c ? 'disabled' : ''} onclick="nsLab('${k}')">${lv >= mx ? 'MAX' : '⭐ ' + c}</button></div>`; }).join('')}
      <button class="btn ghost big" style="margin-top:.8rem" onclick="closeModal();renderStart()">Close</button>`);
  };
  window.nsSector = function(i){ const S = SECTORS[i]; SETUP.map = S[1]; SETUP.diff = S[2]; SETUP.mode = 'classic'; startGame(); G.sector = i; toast(`🎯 Sector ${i + 1} · ${S[0]}: survive ${S[3]} waves.`); };

  const BASE = {}; for(const k in TOWERS) BASE[k] = TOWERS[k].cost;
  const _sg = startGame;
  window.startGame = startGame = function(){
    for(const k in TOWERS) TOWERS[k].cost = Math.round((BASE[k] || TOWERS[k].cost) * (1 - .04 * (lab().disc || 0)));
    _sg.apply(this, arguments);
    const L = lab(); G.gold += 40 * (L.gold || 0); G.lives += 3 * (L.lives || 0); G.startLives = G.lives;
    G.cd = { over:0, strike:0, cryo:0 }; G.overT = 0; G.uiT = 0;
    if(!document.getElementById('nsAbil')){
      document.getElementById('waveHint').insertAdjacentHTML('afterend', '<div id="nsPreview" class="hint" style="color:var(--dim)"></div>');
      document.querySelector('.controls').insertAdjacentHTML('beforebegin', '<div id="nsAbil" class="controls" style="margin-bottom:.6rem"></div>');
      canvas.addEventListener('mousemove', e => { const r = canvas.getBoundingClientRect(), sc = canvas.width / r.width; G.mouse = { x:(e.clientX - r.left) * sc, y:(e.clientY - r.top) * sc }; });
    }
    refreshHUD(); renderTowerList(); renderAbilities(); makePreview();
  };
  const _wc = waveComplete;
  window.waveComplete = waveComplete = function(){
    _wc.apply(this, arguments);
    if(!G) return;
    const cap = 30 + 15 * (lab().interest || 0), gain = Math.min(cap, Math.floor(G.gold * .05));
    if(gain > 0){ G.gold += gain; const h = document.getElementById('waveHint'); if(h) h.textContent += ` 🏦 +${gain}g interest.`; refreshHUD(); renderTowerList(); }
    if(G.sector != null && !G.ended){
      const i = G.sector, S = SECTORS[i];
      if(G.wave >= S[3]){
        G.ended = true; G.paused = true;
        const f = G.lives / G.startLives, st = f >= .9 ? 3 : f >= .5 ? 2 : 1, B = best(), prev = B[i] || 0;
        if(st > prev){ B[i] = st; SV('ns_sectors', B); }
        ev('sectormax', Object.keys(best()).length); ev('starsmax', totalStars());
        window._allowClose = false;
        showModal(`<h2 style="color:var(--lime)">🎯 Sector ${i + 1} Secured!</h2><div style="font-size:2.2rem;margin:.4rem 0">${'⭐'.repeat(st)}${'☆'.repeat(3 - st)}</div>
          <p style="color:var(--dim);font-size:.88rem;margin-bottom:1rem">${S[0]} held with ${G.lives}/${G.startLives} lives.${st > prev ? ` +${st - prev} ⭐ for the Tech Lab!` : ''}</p>
          ${i + 1 < SECTORS.length ? `<button class="btn gold big" onclick="window._allowClose=true;closeModal();nsSector(${i + 1})">Next: Sector ${i + 2} →</button>` : '<p style="color:var(--gold);font-weight:800">You liberated the whole grid! 🏁</p>'}
          <button class="btn ghost big" style="margin-top:.5rem" onclick="location.reload()">Back to menu</button>`);
        return;
      }
    }
    if(!G.over) makePreview();
  };

  const _rs = renderStart;
  window.renderStart = renderStart = function(){
    _rs(); const B = best(), done = Object.keys(B).length, old = document.getElementById('secPick');
    const html = `<div class="field" id="secPick"><label>🎯 Sector Campaign · ⭐ ${totalStars()}/${SECTORS.length * 3}</label>
      <div class="pickrow" style="max-height:230px;overflow-y:auto">${SECTORS.map((S, i) => { const lock = i > done, st = B[i] || 0;
        return `<div class="pill" style="min-width:140px;${lock ? 'opacity:.4' : ''}" ${lock ? '' : `onclick="nsSector(${i})"`}><div class="pn">${lock ? '🔒' : st ? '⭐'.repeat(st) : '▶'} ${i + 1}. ${S[0]}</div><div class="pd">${esc(MAPS[S[1]].name)} · ${DIFFS[S[2]].name} · ${S[3]} waves</div></div>`; }).join('')}</div>
      <button class="btn ghost" style="margin-top:.6rem" onclick="nsLab()">🧪 Tech Lab · ⭐ ${totalStars() - spent()} to spend</button></div>`;
    if(old) old.outerHTML = html; else document.getElementById('mapPick').closest('.field').insertAdjacentHTML('beforebegin', html);
  };
  renderStart();
})();
