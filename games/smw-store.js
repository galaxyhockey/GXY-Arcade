/* Supermarket Wars: Grand Opening, part 1. Walk-in store view.
   A top-down floor plan for each store: place aisles, checkouts and specialty counters, then watch shoppers walk in.
   The layout feeds the weekly sim through GXY_ENGINE.simTown: missing or blocked departments, too few checkouts,
   dirty floors, empty shelves and unhappy shoppers all lower sales. State: G.sv[storeId], lazily created. */
(function(){
const ev = (t, v) => { try{ if(window.GXY) GXY.event('supermarket-wars', t, v); }catch(e){} };
const DEPTS = ['🥦 Produce','🥩 Meat','🥛 Dairy','🥖 Bakery','🍿 Snacks','🧊 Frozen','🥤 Beverages','🧻 Household'];
const FIX = {
  aisle: { n:'Aisle',          ic:'🛒', cost:4000,  col:'#334155' },
  check: { n:'Checkout',       ic:'💳', cost:6000,  col:'#1e3a8a', lane:1,   svc:2.2 },
  self:  { n:'Self-checkout',  ic:'🖥️', cost:9000,  col:'#0e7490', lane:1.5, svc:1.3 },
  deli:  { n:'Deli counter',   ic:'🥪', cost:15000, col:'#7c2d12', bonus:.03 },
  bake:  { n:'Fresh bakery',   ic:'🧁', cost:15000, col:'#9a3412', bonus:.03 },
  pharm: { n:'Pharmacy',       ic:'💊', cost:25000, col:'#065f46', bonus:.04 },
  flor:  { n:'Flower stand',   ic:'💐', cost:5000,  col:'#831843', bonus:.01 },
  cafe:  { n:'Seating area',   ic:'☕', cost:7000,  col:'#3f3f46', bonus:.015 },
};
const SHOPPERS = [
  { t:'Bargain hunter', ic:'💰', col:'#22c55e', want:['🍿 Snacks','🧊 Frozen','🧻 Household'], likes:[],              price:true },
  { t:'Family',         ic:'👨‍👩‍👧', col:'#3b82f6', want:['🥛 Dairy','🥩 Meat','🥦 Produce','🍿 Snacks'], likes:['pharm'] },
  { t:'Student',        ic:'🎓', col:'#a855f7', want:['🍿 Snacks','🥤 Beverages','🧊 Frozen'], likes:['cafe'] },
  { t:'Health nut',     ic:'🥗', col:'#84cc16', want:['🥦 Produce','🥛 Dairy','🥤 Beverages'], likes:['flor'] },
  { t:'Big spender',    ic:'💎', col:'#eab308', want:['🥩 Meat','🥖 Bakery','🥦 Produce'],     likes:['deli','bake'] },
];
const fmt = n => (window.money ? money(n) : '$' + Math.round(n).toLocaleString());
const dims = s => ({ w: Math.max(12, Math.min(22, 10 + Math.round((s.capacity || 1200) / 500))), h: 11 });
const lanesNeeded = s => Math.max(2, Math.ceil((s.capacity || 1200) / 600));
const upkeepAuto = s => Math.round(150 + (s.capacity || 1200) * 0.1);

/* ---------- state ---------- */
function defaultLayout(s){
  const { w, h } = dims(s), cells = Array(w * h).fill(null), mid = w >> 1;
  DEPTS.forEach((d, i) => {
    const y = 1 + 2 * (i >> 1), x0 = i % 2 ? mid + 1 : 1, x1 = i % 2 ? w - 2 : mid - 2;
    for(let x = x0; x <= x1; x++) cells[y * w + x] = ['aisle', d];
  });
  for(let k = 0; k < lanesNeeded(s); k++){ const x = 1 + k * 2; if(x < w - 1) cells[(h - 3) * w + x] = ['check']; }
  return { w, h, cells, clean:1, stock:1, happy:.5, auto:true, wk:null };
}
function SV(s){
  if(!G.sv) G.sv = {};
  let v = G.sv[s.id];
  if(!v) v = G.sv[s.id] = defaultLayout(s);
  const d = dims(s);
  if(d.w > v.w){                                   // store was expanded: widen the floor, keep the layout
    const cells = Array(d.w * v.h).fill(null);
    for(let y = 0; y < v.h; y++) for(let x = 0; x < v.w; x++) cells[y * d.w + x] = v.cells[y * v.w + x];
    v.cells = cells; v.w = d.w;
  }
  return v;
}
const door = v => ({ x: v.w >> 1, y: v.h - 1 });

/* ---------- pathing: BFS over free floor ---------- */
function blocked(v, x, y){ if(x < 0 || y < 0 || x >= v.w || y >= v.h) return true; const d = door(v); if(y === v.h - 1 && x !== d.x) return true; return !!v.cells[y * v.w + x]; }
function bfs(v, sx, sy){
  const dist = new Int16Array(v.w * v.h).fill(-1), prev = new Int16Array(v.w * v.h).fill(-1), q = [sy * v.w + sx];
  dist[q[0]] = 0;
  for(let i = 0; i < q.length; i++){
    const c = q[i], x = c % v.w, y = (c / v.w) | 0;
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy, n = ny * v.w + nx;
      if(!blocked(v, nx, ny) && dist[n] < 0){ dist[n] = dist[c] + 1; prev[n] = c; q.push(n); } });
  }
  return { dist, prev };
}
const nbrs = (v, c) => { const x = c % v.w, y = (c / v.w) | 0; return [[1,0],[-1,0],[0,1],[0,-1]].map(([dx, dy]) => [x + dx, y + dy]).filter(([nx, ny]) => !blocked(v, nx, ny)).map(([nx, ny]) => ny * v.w + nx); };
function reachSpot(v, map, c){ let best = -1; nbrs(v, c).forEach(n => { if(map.dist[n] >= 0 && (best < 0 || map.dist[n] < map.dist[best])) best = n; }); return best; }
function pathTo(v, map, goal){ const p = []; for(let c = goal; c >= 0 && map.dist[c] > 0; c = map.prev[c]) p.unshift(c); return p; }

/* ---------- layout score (used by the weekly sim) ---------- */
function analyze(s){
  const v = SV(s), d = door(v), map = bfs(v, d.x, d.y), got = {}, spec = {};
  let lanes = 0, aisles = 0;
  v.cells.forEach((f, c) => {
    if(!f) return;
    const ok = reachSpot(v, map, c) >= 0;
    if(f[0] === 'aisle'){ aisles++; if(ok) got[f[1]] = (got[f[1]] || 0) + 1; }
    else if(FIX[f[0]].lane){ if(ok) lanes += FIX[f[0]].lane; }
    else if(ok) spec[f[0]] = 1;
  });
  const cov = DEPTS.filter(x => got[x]).length / DEPTS.length;
  const laneR = Math.min(1, lanes / lanesNeeded(s));
  const bonus = Object.keys(spec).reduce((a, k) => a + FIX[k].bonus, 0);
  const extra = Math.min(.06, Math.max(0, aisles - 8 * Math.max(2, (v.w - 4) >> 1)) * .004);
  let m = (0.7 + 0.3 * cov) * (0.85 + 0.15 * laneR) * (1 + bonus + extra) * (0.95 + 0.05 * v.clean) * (0.92 + 0.08 * v.stock) * (0.96 + 0.08 * v.happy);
  m = Math.max(.6, Math.min(1.25, m));
  return { m, cov, got, lanes, need:lanesNeeded(s), spec, missing: DEPTS.filter(x => !got[x]) };
}
window.SMW_STORE = { SV, analyze, DEPTS, FIX };

/* ---------- weekly hook ---------- */
const E = window.GXY_ENGINE, _sim = E && E.simTown;
if(E) E.simTown = function(town, mine, rivals){
  const res = _sim.apply(this, arguments);
  if(typeof G === 'undefined' || !G || !G.stores) return res;
  const wk = G.year + '/' + G.week;
  res.forEach(r => {
    const s = r.store; if(s.isRival || !G.stores.includes(s)) return;
    const v = SV(s);
    if(v.wk !== wk){
      v.wk = wk;
      if(v.auto){ v.clean = 1; v.stock = 1; r.net -= upkeepAuto(s); }
      else { v.clean = Math.max(0, v.clean - .2); v.stock = Math.max(0, v.stock - .25); }
      v.happy += (.5 - v.happy) * .25;               // live-visit mood fades back toward neutral
    }
    const m = analyze(s).m, delta = r.grossProfit * (m - 1);
    r.revenue *= m; r.grossProfit *= m; r.net += delta;
  });
  return res;
};

/* ---------- store detail button + card line ---------- */
const _sd = window.storeDetailHTML;
window.storeDetailHTML = function(s, town){
  const h = _sd(s, town);
  try{
    const a = analyze(s), pct = Math.round((a.m - 1) * 100);
    const line = `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:4px 0 12px"><button class="big-cta" style="padding:10px 16px;font-size:15px" onclick="closeModal();smwWalkIn('${s.id}')">🏪 Walk in</button><span style="font-size:12px;color:var(--dim)">Store layout: <b style="color:${pct >= 0 ? '#2ecc71' : '#e74c3c'}">${pct >= 0 ? '+' : ''}${pct}% sales</b>${a.missing.length ? ` · missing ${a.missing.map(x => x.split(' ')[0]).join('')}` : ''}${a.lanes < a.need ? ' · lines too long' : ''}</span></div>`;
    return h.replace('</h2>', '</h2>' + line);
  }catch(e){ return h; }
};

/* ---------- the walk-in view ---------- */
let W = null;
window.smwWalkIn = function(id){
  const s = G.stores.find(x => x.id === id); if(!s) return;
  if(W) W.close();
  ev('walkin');
  const v = SV(s), ov = document.createElement('div');
  ov.id = 'smwWalk';
  ov.style.cssText = 'position:fixed;inset:0;z-index:150;background:#0b1220;display:flex;flex-direction:column;color:#e5e7eb;font-family:inherit';
  ov.innerHTML = `
    <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid #1f2937;flex-wrap:wrap">
      <b style="font-size:18px">🏪 ${s.name.replace(/</g,'&lt;')}</b><span id="swStat" style="font-size:12px;color:#94a3b8"></span>
      <span style="flex:1"></span>
      <button id="swMode" class="btn">✏️ Edit layout</button><button id="swX" class="btn">✕ Close</button>
    </div>
    <div id="swPal" style="display:none;gap:6px;padding:8px 14px;flex-wrap:wrap;border-bottom:1px solid #1f2937"></div>
    <div style="flex:1;display:flex;min-height:0">
      <div style="flex:1;display:flex;align-items:center;justify-content:center;min-width:0;padding:8px"><canvas id="swC" style="max-width:100%;max-height:100%;touch-action:none;border-radius:10px"></canvas></div>
      <div id="swSide" style="width:230px;padding:10px 12px;border-left:1px solid #1f2937;font-size:13px;overflow:auto"></div>
    </div>`;
  document.body.appendChild(ov);
  const cv = ov.querySelector('#swC'), ctx = cv.getContext('2d'), T = 40;
  cv.width = v.w * T; cv.height = v.h * T;
  const live = { shop:[], spills:[], stock:v.cells.map(f => f && f[0] === 'aisle' ? v.stock : 0), edit:false, tool:['aisle', DEPTS[0]], served:0, happySum:0, t:0, spawn:0, spill:4, sel:null, map:null, queues:{} };
  const rebuild = () => { const d = door(v); live.map = bfs(v, d.x, d.y); };
  rebuild();
  const traffic = Math.max(.6, Math.min(3.5, (s.lastRev || 40000) / 40000));   // shoppers per second-ish, from last week's revenue
  const center = c => ({ x:(c % v.w + .5) * T, y:(((c / v.w) | 0) + .5) * T });

  function newShopper(){
    const k = SHOPPERS[(Math.random() * SHOPPERS.length) | 0], d = door(v), want = k.want.slice().sort(() => Math.random() - .5).slice(0, 2 + (Math.random() * 2 | 0));
    const tasks = want.map(dep => ({ dep })).concat(k.likes.filter(f => v.cells.some(c => c && c[0] === f) && Math.random() < .6).map(f => ({ fix:f })));
    const p = center(d.y * v.w + d.x);
    live.shop.push({ k, x:p.x, y:p.y, c:d.y * v.w + d.x, tasks, path:[], mood:.7, wait:0, state:'shop', think:'', thinkT:0, bought:0 });
  }
  const think = (p, msg, dm) => { p.think = msg; p.thinkT = 2.5; p.mood = Math.max(0, Math.min(1, p.mood + dm)); };
  function plan(p){
    const map = bfs(v, p.c % v.w, (p.c / v.w) | 0);
    while(p.tasks.length){
      const t = p.tasks[0]; let best = -1, bestSpot = -1;
      v.cells.forEach((f, c) => { if(!f) return; if(t.dep ? (f[0] === 'aisle' && f[1] === t.dep) : f[0] === t.fix){ const sp = reachSpot(v, map, c); if(sp >= 0 && (best < 0 || map.dist[sp] < map.dist[bestSpot])){ best = c; bestSpot = sp; } } });
      if(best < 0){ p.tasks.shift(); if(t.dep) think(p, `😠 No ${t.dep.split(' ')[1]}?!`, -.25); continue; }
      t.cell = best; p.path = pathTo(v, map, bestSpot); return;
    }
    // checkout: shortest line among reachable lanes
    let best = -1, bestSpot = -1, bestQ = 1e9;
    v.cells.forEach((f, c) => { if(f && FIX[f[0]].lane){ const sp = reachSpot(v, map, c); if(sp >= 0){ const q = (live.queues[c] || []).length / FIX[f[0]].lane + map.dist[sp] * .05; if(q < bestQ){ bestQ = q; best = c; bestSpot = sp; } } } });
    if(p.state === 'shop' && best >= 0 && p.bought){ p.state = 'line'; p.lane = best; (live.queues[best] = live.queues[best] || []).push(p); p.path = pathTo(v, map, bestSpot); return; }
    if(p.state === 'shop' && p.bought && best < 0) think(p, '😡 Can’t check out!', -.4);
    p.state = 'leave'; const d = door(v); p.path = pathTo(v, map, d.y * v.w + d.x);
  }
  function step(dt){
    live.t += dt;
    if(!live.edit){
      live.spawn -= dt * traffic * 1.3;
      if(live.spawn <= 0 && live.shop.length < 40){ newShopper(); live.spawn = 1; }
      live.spill -= dt;
      if(live.spill <= 0){ live.spill = 5 + Math.random() * 8 * (v.auto ? 2 : 1); const free = []; for(let c = 0; c < v.w * (v.h - 1); c++) if(!v.cells[c] && live.map.dist[c] > 0) free.push(c); if(free.length && live.spills.length < 6) live.spills.push(free[(Math.random() * free.length) | 0]); }
      if(v.auto) live.stock.forEach((x, i) => { if(v.cells[i] && v.cells[i][0] === 'aisle') live.stock[i] = Math.min(1, x + dt * .01); });
    }
    for(const p of live.shop.slice()){
      p.thinkT -= dt;
      if(p.path.length){
        const tg = center(p.path[0]), dx = tg.x - p.x, dy = tg.y - p.y, dd = Math.hypot(dx, dy), sp = T * 2.6 * dt;
        if(dd <= sp){ p.x = tg.x; p.y = tg.y; p.c = p.path.shift(); if(live.spills.includes(p.c)) think(p, '🤢 Sticky floor', -.08); }
        else { p.x += dx / dd * sp; p.y += dy / dd * sp; }
        continue;
      }
      if(p.state === 'shop'){
        if(p.busy === undefined) p.busy = .7;
        p.busy -= dt; if(p.busy > 0) continue; p.busy = undefined;
        const t = p.tasks.shift();
        if(t && t.cell != null){
          if(t.dep){ if(live.stock[t.cell] < .08) think(p, '📭 Empty shelf!', -.2); else { live.stock[t.cell] -= .05; p.bought++; const PR = window.SMW_PRODUCTS; if(PR){ const miss = PR.missingFav(t.dep); if(miss && Math.random() < .5) think(p, `🙁 No ${miss}?`, -.08); else if(Math.random() < .35){ const n = PR.pick(t.dep); if(n) think(p, `😊 ${n}!`, .03); } } } }
          else { p.bought++; think(p, '😊 ' + FIX[t.fix].n + '!', .1); }
        }
        plan(p);
      } else if(p.state === 'line'){
        const q = live.queues[p.lane] || [], f = v.cells[p.lane];
        if(!f){ p.state = 'shop'; p.tasks = []; plan(p); continue; }
        if(q[0] === p){ p.svc = (p.svc ?? FIX[f[0]].svc) - dt; if(p.svc <= 0){ q.shift(); live.served++; ev('served'); p.state = 'paid'; think(p, p.mood > .55 ? '🙂' : '😐', 0); plan(p); } }
        else { p.wait += dt; if(p.wait > 9 && !p.grumbled){ p.grumbled = 1; think(p, '⏳ This line…', -.2); } }
      } else {
        live.shop.splice(live.shop.indexOf(p), 1);
        if(p.bought){ live.happySum += p.mood; live.left = (live.left || 0) + 1; }
      }
    }
  }
  function draw(){
    ctx.fillStyle = '#e7e5e4'; ctx.fillRect(0, 0, cv.width, cv.height);
    for(let y = 0; y < v.h; y++) for(let x = 0; x < v.w; x++){ if((x + y) % 2){ ctx.fillStyle = '#d6d3d1'; ctx.fillRect(x * T, y * T, T, T); } }
    ctx.fillStyle = '#1f2937'; ctx.fillRect(0, (v.h - 1) * T, cv.width, T);
    const d = door(v); ctx.fillStyle = '#16a34a'; ctx.fillRect(d.x * T, (v.h - 1) * T, T, T);
    ctx.font = `${T * .5}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🚪', (d.x + .5) * T, (v.h - .5) * T);
    live.spills.forEach(c => { const p = center(c); ctx.fillStyle = 'rgba(234,179,8,.55)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, T * .35, T * .22, 0, 0, 7); ctx.fill(); });
    v.cells.forEach((f, c) => {
      if(!f) return; const x = (c % v.w) * T, y = ((c / v.w) | 0) * T, F = FIX[f[0]];
      ctx.fillStyle = F.col; ctx.fillRect(x + 2, y + 4, T - 4, T - 8);
      ctx.fillStyle = '#fff'; ctx.font = `${T * .45}px sans-serif`;
      ctx.fillText(f[0] === 'aisle' ? f[1].split(' ')[0] : F.ic, x + T / 2, y + T / 2);
      if(f[0] === 'aisle'){ const st = live.stock[c]; ctx.fillStyle = st < .2 ? '#ef4444' : st < .5 ? '#f59e0b' : '#22c55e'; ctx.fillRect(x + 4, y + T - 7, (T - 8) * Math.max(0, st), 3); }
      if(F.lane){ const n = (live.queues[c] || []).length; if(n > 1){ ctx.fillStyle = n > 4 ? '#ef4444' : '#f8fafc'; ctx.font = `bold ${T * .3}px sans-serif`; ctx.fillText('×' + n, x + T - 8, y + 8); } }
    });
    if(!live.edit){ ctx.font = `${T * .42}px sans-serif`; live.shop.forEach(p => {
      ctx.fillStyle = p.k.col; ctx.beginPath(); ctx.arc(p.x, p.y, T * .3, 0, 7); ctx.fill();
      ctx.strokeStyle = p.mood < .4 ? '#ef4444' : '#0f172a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillText(p.k.ic, p.x, p.y + 1);
      if(p.thinkT > 0 && p.think){ ctx.font = `bold ${T * .3}px sans-serif`; const w2 = ctx.measureText(p.think).width + 10; ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fillRect(p.x - w2 / 2, p.y - T * .95, w2, T * .4); ctx.fillStyle = '#111'; ctx.fillText(p.think, p.x, p.y - T * .75); ctx.font = `${T * .42}px sans-serif`; }
    }); }
    if(live.edit){ ctx.strokeStyle = 'rgba(15,23,42,.15)'; for(let x = 0; x <= v.w; x++){ ctx.beginPath(); ctx.moveTo(x * T, 0); ctx.lineTo(x * T, cv.height); ctx.stroke(); } for(let y = 0; y <= v.h; y++){ ctx.beginPath(); ctx.moveTo(0, y * T); ctx.lineTo(cv.width, y * T); ctx.stroke(); } }
  }
  function side(){
    const a = analyze(s), pct = Math.round((a.m - 1) * 100); if(pct > 0 && pct !== live.pct){ live.pct = pct; ev('layoutmax', pct); }
    const h = live.left ? live.happySum / live.left : null;
    ov.querySelector('#swStat').textContent = `${live.shop.length} shoppers inside · ${live.served} checked out${h != null ? ` · ${Math.round(h * 100)}% happy` : ''}`;
    const nStock = v.cells.filter(f => f && f[0] === 'aisle').length;
    ov.querySelector('#swSide').innerHTML = `
      <div style="font-size:20px;font-weight:700;color:${pct >= 0 ? '#22c55e' : '#ef4444'}">${pct >= 0 ? '+' : ''}${pct}% sales</div><div style="color:#94a3b8;margin-bottom:8px">from this store’s layout</div>
      <div>🛒 Departments: <b>${Math.round(a.cov * 8)}/8</b>${a.missing.length ? `<div style="color:#f87171">Missing or blocked: ${a.missing.join(', ')}</div>` : ''}</div>
      <div>💳 Checkout lanes: <b>${a.lanes}/${a.need}</b> needed${a.lanes < a.need ? ' <span style="color:#f87171">(long lines)</span>' : ''}</div>
      <div>✨ Specialties: ${Object.keys(a.spec).map(k => FIX[k].ic).join(' ') || '<span style="color:#94a3b8">none</span>'}</div>
      <div>🧽 Clean ${Math.round(v.clean * 100)}% · 📦 Stocked ${Math.round(v.stock * 100)}%</div>
      <hr style="border-color:#1f2937;margin:10px 0">
      <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="swAuto" ${v.auto ? 'checked' : ''}> Crew keeps it clean and stocked (${fmt(upkeepAuto(s))}/wk)</label>
      ${v.auto ? '' : `<button class="btn" id="swRestock" style="margin-top:6px;width:100%">📦 Restock everything (${fmt(nStock * 150)})</button><button class="btn" id="swClean" style="margin-top:6px;width:100%">🧽 Deep clean (${fmt(1500)})</button>`}
      <hr style="border-color:#1f2937;margin:10px 0">
      <div style="color:#94a3b8">Tap a spill to mop it. Tap a low shelf to restock it. Tap a shopper to see who they are.</div>
      <div style="margin-top:6px">${SHOPPERS.map(k => `<div><span style="display:inline-block;width:10px;height:10px;border-radius:5px;background:${k.col}"></span> ${k.ic} ${k.t}</div>`).join('')}</div>
      ${live.sel ? `<div style="margin-top:8px;padding:8px;background:#111827;border-radius:8px">${live.sel.k.ic} <b>${live.sel.k.t}</b><br>Mood ${Math.round(live.sel.mood * 100)}% · ${live.sel.state === 'line' ? 'in line' : live.sel.state === 'shop' ? 'shopping' : 'leaving'}<br>Wants: ${live.sel.tasks.map(t => t.dep ? t.dep.split(' ')[0] : FIX[t.fix].ic).join(' ') || 'done'}</div>` : ''}`;
    ov.querySelector('#swAuto').onchange = e => { v.auto = e.target.checked; side(); };
    const rs = ov.querySelector('#swRestock'), cl = ov.querySelector('#swClean');
    if(rs) rs.onclick = () => { const c = nStock * 150; if(G.cash < c) return toast('Not enough cash'); G.cash -= c; v.stock = 1; live.stock = live.stock.map((x, i) => v.cells[i] && v.cells[i][0] === 'aisle' ? 1 : 0); refreshHUD(); side(); };
    if(cl) cl.onclick = () => { if(G.cash < 1500) return toast('Not enough cash'); G.cash -= 1500; v.clean = 1; live.spills = []; refreshHUD(); side(); };
  }
  function palette(){
    const pal = ov.querySelector('#swPal'); pal.style.display = live.edit ? 'flex' : 'none';
    pal.innerHTML = DEPTS.map(d => `<button class="btn" data-t="aisle" data-d="${d}" style="${live.tool[1] === d ? 'outline:2px solid #22c55e' : ''}">${d}</button>`).join('') +
      Object.keys(FIX).filter(k => k !== 'aisle').map(k => `<button class="btn" data-t="${k}" style="${live.tool[0] === k ? 'outline:2px solid #22c55e' : ''}">${FIX[k].ic} ${FIX[k].n} ${fmt(FIX[k].cost)}</button>`).join('') +
      `<button class="btn" data-t="erase" style="${live.tool[0] === 'erase' ? 'outline:2px solid #ef4444' : ''}">🧹 Remove (50% back)</button><span style="font-size:12px;color:#94a3b8;align-self:center">Aisles ${fmt(FIX.aisle.cost)} each. Shoppers need a path from the door to every shelf.</span>`;
    pal.querySelectorAll('button').forEach(b => b.onclick = () => { live.tool = [b.dataset.t, b.dataset.d]; palette(); });
  }
  function cellAt(ev){ const r = cv.getBoundingClientRect(), x = ((ev.clientX - r.left) / r.width * v.w) | 0, y = ((ev.clientY - r.top) / r.height * v.h) | 0; return { x, y, c:y * v.w + x }; }
  cv.addEventListener('pointerdown', ev => {
    const { x, y, c } = cellAt(ev);
    if(live.edit){
      if(y >= v.h - 1 || x < 0 || x >= v.w) return;
      const cur = v.cells[c];
      if(live.tool[0] === 'erase'){ if(cur){ G.cash += Math.round(FIX[cur[0]].cost / 2); v.cells[c] = null; } }
      else {
        const F = FIX[live.tool[0]];
        if(cur && cur[0] === live.tool[0] && cur[1] === live.tool[1]) return;
        if(G.cash < F.cost) return toast('Not enough cash');
        if(cur) G.cash += Math.round(FIX[cur[0]].cost / 2);
        G.cash -= F.cost; v.cells[c] = live.tool[0] === 'aisle' ? ['aisle', live.tool[1]] : [live.tool[0]];
        if(live.tool[0] === 'aisle') live.stock[c] = 1;
      }
      rebuild(); refreshHUD(); side(); return;
    }
    const sp = live.spills.indexOf(c); if(sp >= 0){ live.spills.splice(sp, 1); ev('mop'); return; }
    const f = v.cells[c];
    if(f && f[0] === 'aisle' && live.stock[c] < .6){ if(G.cash < 150) return toast('Not enough cash'); G.cash -= 150; live.stock[c] = 1; refreshHUD(); return; }
    const r = cv.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * cv.width, py = (ev.clientY - r.top) / r.height * cv.height;
    live.sel = live.shop.find(p => Math.hypot(p.x - px, p.y - py) < T * .45) || null; side();
  });
  ov.querySelector('#swMode').onclick = e => { live.edit = !live.edit; e.target.textContent = live.edit ? '▶ Open the doors' : '✏️ Edit layout'; if(live.edit){ live.shop = []; live.queues = {}; } palette(); };
  let last = performance.now(), raf, sideT = 0;
  function loop(now){ const dt = Math.min(.1, (now - last) / 1000); last = now; step(dt); draw(); sideT -= dt; if(sideT <= 0){ sideT = .5; side(); } raf = requestAnimationFrame(loop); }
  W = { close(){
    cancelAnimationFrame(raf);
    const aisles = live.stock.filter((x, i) => v.cells[i] && v.cells[i][0] === 'aisle');
    if(aisles.length) v.stock = aisles.reduce((a, b) => a + b, 0) / aisles.length;
    v.clean = Math.max(0, Math.min(1, v.clean - live.spills.length * .05));
    if(live.left) v.happy = v.happy * .5 + (live.happySum / live.left) * .5;
    ov.remove(); W = null; refreshHUD();
    const act = document.querySelector('#gameTabs .tab.on'); if(act) switchTab(act.dataset.tab);
  } };
  ov.querySelector('#swX').onclick = () => W.close();
  if(innerWidth < 700){ ov.querySelector('#swSide').style.display = 'none'; }
  side(); raf = requestAnimationFrame(loop);
};
})();
