/* GXY Hockey — Live 5-on-5 games with a GSN broadcast layer, plus Team Creator + Custom Leagues.
   Exposes window.HKLive.start({home, away, userSide, mode, careerPlayer, onEnd}).
   Uses the page's HK_CITIES, HK_CFG, HK_FN, HK_LN, showScreen2, showModal, closeModal, toast, esc, $. */
(function(){
const W = 1000, H = 500, GL = 80, GR = 920, GY1 = 226, GY2 = 274, CR = 80;   // rink, goal lines, posts, corner radius
const LS = { get:(k, d) => { try{ return JSON.parse(localStorage.getItem(k)) ?? d; }catch(e){ return d; } }, set:(k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
const rnd = (a, b) => a + Math.random() * (b - a), clampN = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const seeded = s => { let h = 2166136261; for(const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
const ROLES = ['C', 'LW', 'RW', 'LD', 'RD'];
const DIFF = { easy:{ n:'Rookie', ai:.82, g:-.08 }, medium:{ n:'Pro', ai:1, g:0 }, hard:{ n:'All-Star', ai:1.14, g:.06 } };

/* ---------------- styles + screen ---------------- */
document.head.insertAdjacentHTML('beforeend', `<style>
#scr-live{padding:0}#scr-live .lvwrap{position:relative;max-width:1100px;margin:0 auto;padding:8px}
#lvCv{width:100%;display:block;border-radius:14px;background:#cfe3f3;touch-action:none;box-shadow:0 10px 30px #0008}
.lvbug{position:absolute;top:16px;left:16px;display:flex;align-items:stretch;font:800 15px Inter,system-ui;border-radius:8px;overflow:hidden;box-shadow:0 4px 14px #0007;pointer-events:none}
.lvbug .net{background:#111827;color:#facc15;padding:6px 9px;font:900 12px Inter;letter-spacing:.08em;display:flex;align-items:center}
.lvbug .tm{display:flex;align-items:center;gap:8px;padding:6px 10px;color:#fff;min-width:78px;justify-content:space-between}
.lvbug .sc{font:900 18px Inter}.lvbug .clk{background:#0b1220;color:#fff;padding:6px 10px;display:flex;gap:8px;align-items:center}
.lvbug .pp{background:#facc15;color:#111;padding:6px 8px;font-size:12px}
.lvtick{position:absolute;left:16px;right:16px;bottom:16px;background:#0b1220e6;color:#fff;border-left:4px solid #facc15;border-radius:6px;padding:6px 10px;font:600 13px Inter,system-ui;pointer-events:none;min-height:20px}
.lvtick b{color:#facc15}
.lvov{position:absolute;inset:8px;border-radius:14px;background:radial-gradient(ellipse at center,#0b1220ee,#000e);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;z-index:3;padding:20px}
.lvov .gsn{font:900 14px Inter;letter-spacing:.3em;color:#facc15}.lvov h2{font:900 34px Anton,Inter,sans-serif;margin:0}
.lvov .vs{display:flex;gap:28px;align-items:center;font:900 26px Inter}.lvov .vs .t{padding:14px 20px;border-radius:12px;min-width:150px}
.lvov .vs small{display:block;font:600 12px Inter;opacity:.85}.lvov table{border-collapse:collapse;font:600 14px Inter}.lvov td,.lvov th{padding:4px 12px;border-bottom:1px solid #ffffff22}
.lvov .stars{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}.lvov .stars div{background:#ffffff12;border-radius:10px;padding:8px 14px}
.lvov button{margin-top:6px}
.lvrep{position:absolute;top:16px;right:16px;background:#dc2626;color:#fff;font:900 14px Inter;letter-spacing:.2em;padding:6px 12px;border-radius:6px;pointer-events:none;animation:lvBlink 1s infinite}
@keyframes lvBlink{50%{opacity:.55}}
.lvtouch{display:none;position:absolute;inset:8px;pointer-events:none}.lvtouch.on{display:block}
.lvtouch .stick{position:absolute;left:24px;bottom:60px;width:120px;height:120px;border-radius:50%;background:#0003;border:2px solid #fff6;pointer-events:auto}
.lvtouch .knob{position:absolute;left:40px;top:40px;width:40px;height:40px;border-radius:50%;background:#fffc}
.lvtouch .bt{position:absolute;right:24px;width:68px;height:68px;border-radius:50%;border:0;font:900 13px Inter;color:#fff;pointer-events:auto;opacity:.85}
.lvkeys{text-align:center;color:var(--dim,#9fb0c8);font-size:.8rem;margin:.4rem 0}
.hkteamgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:.5rem;max-height:340px;overflow-y:auto}
.hkteamgrid .tsel{cursor:pointer;padding:.5rem .3rem;border:1px solid var(--line2,#324767);border-radius:9px;text-align:center;border-top:4px solid var(--tc,#3b82f6)}
.hkteamgrid .tsel.on{box-shadow:0 0 0 2px var(--red2,#ff4b52) inset}.hkteamgrid .tsel img{width:34px;height:40px;display:block;margin:0 auto .2rem}
.hkteamgrid .ab{font-weight:800;font-family:'Anton',sans-serif}.hkteamgrid .ci{font-size:.6rem;color:var(--dim)}.hkteamgrid .rt{font-size:.58rem;color:var(--gold)}
.hkf input[type=text],.hkf input:not([type]){width:100%;background:#0a1120;border:1px solid var(--line2,#324767);border-radius:9px;color:var(--ink);padding:.6rem}
.hkf label{font-size:.72rem;color:var(--dim);text-transform:uppercase;font-weight:700;display:block;margin:.7rem 0 .4rem}
</style>`);
document.body.insertAdjacentHTML('beforeend', `<div class="screen" id="scr-live"><div class="lvwrap">
  <canvas id="lvCv" width="1000" height="500"></canvas>
  <div class="lvbug" id="lvBug"></div><div class="lvtick" id="lvTick"></div><div id="lvRep"></div>
  <div class="lvtouch" id="lvTouch"><div class="stick" id="lvStick"><div class="knob" id="lvKnob"></div></div>
    <button class="bt" data-b="shoot" style="bottom:140px;background:#dc2626">SHOOT</button><button class="bt" data-b="pass" style="bottom:60px;right:100px;background:#2563eb">PASS</button><button class="bt" data-b="switch" style="bottom:60px;background:#475569">SWITCH</button></div>
  <div id="lvOv"></div></div>
  <p class="lvkeys">WASD / arrows: skate · Space: shoot (hold for power) · E: pass · Q: switch player · Space without the puck: check / poke · P: pause</p>
  <div class="controls"><button class="btn ghost sm" onclick="HKLive.pause()">⏸ Pause</button><button class="btn ghost sm" onclick="HKLive.quit()">Quit game</button></div></div>`);

/* ---------------- rosters ---------------- */
function roster(team){
  const r = seeded(team.abbr + team.city), nm = () => HK_FN[Math.floor(r() * HK_FN.length)] + ' ' + HK_LN[Math.floor(r() * HK_LN.length)];
  const used = new Set(), num = () => { let n; do n = 2 + Math.floor(r() * 97); while(used.has(n)); used.add(n); return n; };
  return [...ROLES, 'G'].map(role => ({ role, name:nm(), num:num(), ovr:clampN(Math.round(team.rating + (r() - .5) * 10), 55, 99) }));
}

/* ---------------- game state ---------------- */
let G = null, cv, ctx, raf = 0, last = 0;
const keys = {}, touch = { x:0, y:0, on:false };

function mkSkater(team, side, p, i){
  return { team:side, role:p.role, name:p.name, num:p.num, ovr:p.ovr, x:W / 2, y:H / 2, vx:0, vy:0, dir:side === 0 ? 1 : -1, stun:0, cool:0, box:0, idx:i,
    st:{ g:0, a:0, sog:0, hits:0, saves:0, ga:0 }, you:!!p.you };
}
function start(o){
  const home = o.home, away = o.away, us = o.userSide ?? 0;
  const R = [roster(home), roster(away)];
  if(o.careerPlayer){ const cp = o.careerPlayer, want = cp.position === 'C' ? 'C' : cp.position === 'W' ? 'LW' : cp.position === 'D' ? 'LD' : 'G';
    const slot = R[us].find(p => p.role === want); Object.assign(slot, { name:cp.name, num:cp.number || 9, ovr:cp.overall, you:true }); }
  G = { o, teams:[home, away], us, diff:DIFF[o.diff || 'medium'], per:1, perLen:o.perLen || 120, clock:o.perLen || 120, score:[0, 0], shots:[0, 0], hits:[0, 0], byPer:[[0, 0, 0], [0, 0, 0]],
    sk:[], gl:[], puck:{ x:W / 2, y:H / 2, vx:0, vy:0, car:null, last:null, prev:null, lastShot:null, z:0 }, ctrl:null, state:'intro', t:0, hold:0, pp:[0, 0], buf:[], rep:null, paused:false, lines:[], ot:false };
  for(let s = 0; s < 2; s++){
    R[s].forEach((p, i) => { if(p.role === 'G') G.gl[s] = { team:s, role:'G', name:p.name, num:p.num, ovr:p.ovr, x:s === 0 ? GL + 12 : GR - 12, y:H / 2, st:{ saves:0, ga:0, g:0, a:0, sog:0, hits:0 }, you:!!p.you };
      else G.sk.push(mkSkater(G.teams[s], s, p, i)); });
  }
  // career: lock control to the user's player
  G.lock = G.sk.find(p => p.you) || null;
  // online: host simulates, guest only sends input and draws snapshots
  G.net = o.net || null; G.guest = o.netRole === 'guest'; G.rs = G.net ? 1 - us : null; G.rin = { x:0, y:0, m:0 }; G.ctrl2 = null; G.sendT = 0;
  if(G.net){
    G.net.on(m => { if(!G) return;
      if(m.t === 'in') G.rin = m.d;
      else if(m.t === 'act') act(m.b, true, m.c);
      else if(m.t === 's') snapIn(m);
      else if(m.t === 'ov') ov(m.h);
      else if(m.t === 'say'){ G.lines = m.l; say(null); }
      else if(m.t === 'bye'){ ov(''); toast('The other player left the game.'); HKLive.done(true); } });
    G.net.onclose = () => { if(G && G.state !== 'final'){ toast('Connection lost.'); const o2 = G.o; G = null; ov(''); cancelAnimationFrame(raf); (o2.onQuit || goModes)(); } };
  }
  showScreen2('live'); cv = document.getElementById('lvCv'); ctx = cv.getContext('2d');
  document.getElementById('lvTouch').classList.toggle('on', matchMedia('(pointer:coarse)').matches);
  faceoff(); intro();
  cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(loop);
}

/* ---------------- faceoffs + formations ---------------- */
// side 0 attacks right (toward GR), side 1 attacks left
const atk = s => s === 0 ? 1 : -1;
function homeSpot(p){ const d = atk(p.team), cx = W / 2 - d * 30;
  return { C:{ x:W / 2 - d * 16, y:H / 2 }, LW:{ x:cx - d * 20, y:H / 2 - 110 * d }, RW:{ x:cx - d * 20, y:H / 2 + 110 * d }, LD:{ x:W / 2 - d * 170, y:H / 2 - 80 * d }, RD:{ x:W / 2 - d * 170, y:H / 2 + 80 * d } }[p.role]; }
function faceoff(){
  const pk = G.puck; Object.assign(pk, { x:W / 2, y:H / 2, vx:0, vy:0, car:null, lastShot:null });
  G.sk.forEach(p => { const h = homeSpot(p); Object.assign(p, { x:h.x, y:h.y, vx:0, vy:0, stun:0, cool:.4 }); });
  G.gl.forEach(g => g.y = H / 2);
  G.hold = 1.1; G.buf = []; pickCtrl();
}
function onIce(p){ return !p.box; }
function pickCtrl(){
  if(G.lock){ G.ctrl = G.lock; return; }
  const mine = G.sk.filter(p => p.team === G.us && onIce(p));
  const pk = G.puck; G.ctrl = pk.car && pk.car.team === G.us ? pk.car : mine.sort((a, b) => dist(a, pk) - dist(b, pk))[0];
  if(G.rs != null){ const th = G.sk.filter(p => p.team === G.rs && onIce(p)); G.ctrl2 = pk.car && pk.car.team === G.rs ? pk.car : th.sort((a, b) => dist(a, pk) - dist(b, pk))[0]; }
}
const ctrlOf = s => s === G.us ? G.ctrl : s === G.rs ? G.ctrl2 : null;
/* ---- online snapshots ---- */
function snapOut(){
  const pk = G.puck, ix = p => p ? G.sk.indexOf(p) : -1;
  G.net.send({ t:'s', p:G.sk.map(s => [Math.round(s.x), Math.round(s.y), +(s.dir || 0).toFixed(2), s.box ? 1 : 0, s.stun > 0 ? 1 : 0]), g:G.gl.map(g => Math.round(g.y)), k:[Math.round(pk.x), Math.round(pk.y)],
    c:[ix(G.ctrl), ix(G.ctrl2), ix(pk.car)], sc:G.score, sh:G.shots, hi:G.hits, cl:G.clock, pe:G.per, ot:G.ot, pp:G.pp, st:G.state, ho:G.hold, lg:G.lastGoal ? [G.lastGoal.s, G.lastGoal.sc.name] : 0 });
}
function snapIn(m){
  m.p.forEach((a, i) => { const s = G.sk[i]; if(!s) return; s.x = a[0]; s.y = a[1]; s.dir = a[2]; s.box = a[3]; s.stun = a[4]; });
  m.g.forEach((y, i) => G.gl[i].y = y); G.puck.x = m.k[0]; G.puck.y = m.k[1];
  G.ctrl = G.sk[m.c[1]] || null; G.ctrl2 = G.sk[m.c[0]] || null; G.puck.car = G.sk[m.c[2]] || null;
  Object.assign(G, { score:m.sc, shots:m.sh, hits:m.hi, clock:m.cl, per:m.pe, ot:m.ot, pp:m.pp, hold:m.ho });
  if(m.lg) G.lastGoal = { s:m.lg[0], sc:{ name:m.lg[1] } };
  if(m.st === 'replay' && G.state !== 'replay'){ G.rep = { f:G.buf.slice(-150), t:0 }; document.getElementById('lvRep').innerHTML = '<div class="lvrep">⟲ REPLAY</div>'; }
  if(m.st !== 'replay' && G.state === 'replay') document.getElementById('lvRep').innerHTML = '';
  if(m.st === 'play' && G.state !== 'play' && m.ho > 0) G.buf = [];
  G.state = m.st;
  if(m.st === 'play'){ G.buf.push({ p:G.sk.map(s => [s.x, s.y, s.dir, s.box]), g:G.gl.map(g => g.y), k:[G.puck.x, G.puck.y] }); if(G.buf.length > 240) G.buf.shift(); }
  bug();
}

/* ---------------- broadcast: commentary, bug, overlays ---------------- */
const pickL = a => a[Math.floor(Math.random() * a.length)];
const ln = p => p.name.split(' ').slice(-1)[0];
function say(t){ if(t != null){ G.lines.unshift(t); G.lines.length = 2; if(G.net && !G.guest) G.net.send({ t:'say', l:G.lines }, true); } document.getElementById('lvTick').innerHTML = '🎙️ ' + G.lines.filter(Boolean).join(' &nbsp;·&nbsp; '); }
const C = {
  shot:p => pickL([`${ln(p)} lets it fly!`, `Shot from ${ln(p)}!`, `${ln(p)} winds up…`, `${ln(p)} fires on net!`]),
  save:g => pickL([`Big save by ${ln(g)}!`, `${ln(g)} turns it aside.`, `Glove save, ${ln(g)}!`, `${ln(g)} says no!`]),
  goal:(p, t) => pickL([`<b>GOAL!</b> ${p.name} scores for ${t.city}!`, `<b>HE SHOOTS, HE SCORES!</b> ${p.name}!`, `<b>${t.abbr} GOAL!</b> ${ln(p)} buries it!`]),
  hit:(a, b) => pickL([`${ln(a)} lays out ${ln(b)}!`, `Big hit by ${ln(a)}!`, `${ln(b)} gets rocked along the boards!`]),
  steal:p => pickL([`${ln(p)} strips the puck!`, `Takeaway, ${ln(p)}.`, `${ln(p)} pokes it free!`]),
  pen:(p, t) => `🚨 Penalty: ${p.name} (${t.abbr}), 2 minutes for roughing. Power play!`,
  post:() => pickL(['Off the post!', 'DING! Iron!', 'Rings it off the crossbar!'])
};
function bug(){
  const [h, a] = G.teams, per = G.ot ? 'OT' : ['1st', '2nd', '3rd'][G.per - 1];
  const game = Math.max(0, G.clock) / G.perLen * (G.ot ? 300 : 1200), m = Math.floor(game / 60), s = Math.floor(game % 60);
  const pp = G.pp[0] > 0 || G.pp[1] > 0 ? `<div class="pp">PP ${G.teams[G.pp[0] > 0 ? 1 : 0].abbr}</div>` : '';
  document.getElementById('lvBug').innerHTML = `<div class="net">GSN</div><div class="tm" style="background:${a.color}">${esc(a.abbr)}<span class="sc">${G.score[1]}</span></div><div class="tm" style="background:${h.color}">${esc(h.abbr)}<span class="sc">${G.score[0]}</span></div><div class="clk">${per} ${m}:${String(s).padStart(2, '0')}</div>${pp}`;
}
function ov(html){ if(G && G.net && !G.guest) G.net.send({ t:'ov', h:html || '' }, true);
  if(G && G.guest && html) html = html.replace(/<button[^>]*HKLive\.go\(\)[^>]*>.*?<\/button>/, '<div style="opacity:.8">Waiting for the host…</div>');
  document.getElementById('lvOv').innerHTML = html ? `<div class="lvov">${html}</div>` : ''; }
const tcard = t => `<div class="t" style="background:${t.color};color:${t.color2 || '#fff'}">${esc(t.abbr)}<small>${esc(t.city)} ${esc(t.name || '')}</small><small>OVR ${t.rating}</small></div>`;
function intro(){
  G.state = 'intro'; const [h, a] = G.teams;
  ov(`<div class="gsn">GSN · HOCKEY NIGHT · LIVE</div><h2>${esc(h.city)} Arena</h2><div class="vs">${tcard(a)}<span>@</span>${tcard(h)}</div>
    <div style="opacity:.8;font-size:.9rem">${G.o.label || 'Exhibition'} · ${G.diff.n} · 3 periods</div><button class="btn red big" style="max-width:260px" onclick="HKLive.go()">🏒 Drop the puck</button>`);
  say(`Welcome to GSN Hockey Night! ${a.city} visit ${h.city} tonight.`); bug();
}
function statTable(){
  const [h, a] = G.teams;
  return `<table><tr><th></th><th>${esc(a.abbr)}</th><th>${esc(h.abbr)}</th></tr><tr><td>Goals</td><td>${G.score[1]}</td><td>${G.score[0]}</td></tr><tr><td>Shots</td><td>${G.shots[1]}</td><td>${G.shots[0]}</td></tr><tr><td>Hits</td><td>${G.hits[1]}</td><td>${G.hits[0]}</td></tr></table>`;
}
function intermission(){
  G.state = 'inter';
  ov(`<div class="gsn">GSN · INTERMISSION REPORT</div><h2>End of the ${['1st', '2nd', '3rd'][G.per - 1]}</h2>${statTable()}<button class="btn red big" style="max-width:260px" onclick="HKLive.go()">Start ${G.per < 3 ? ['2nd', '3rd'][G.per - 1] + ' period' : 'overtime'} →</button>`);
  say(`That's the end of the ${['first', 'second', 'third'][G.per - 1]} period.`);
}
function stars(){
  const all = [...G.sk, ...G.gl].map(p => ({ p, v:p.st.g * 3 + p.st.a * 2 + p.st.sog * .3 + p.st.hits * .3 + p.st.saves * .12 - p.st.ga * .4 }));
  return all.sort((a, b) => b.v - a.v).slice(0, 3).map(x => x.p);
}

/* ---------------- input ---------------- */
addEventListener('keydown', e => { if(!G || !document.getElementById('scr-live').classList.contains('active')) return;
  const k = e.key.toLowerCase(); if([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  if(keys[k]) return; keys[k] = true;
  if(k === 'e') act('pass'); if(k === 'q') act('switch'); if(k === 'p' && !G.net) HKLive.pause();
  if(k === ' ' && G.state === 'play' && !(G.puck.car && G.puck.car === G.ctrl)) act('check');
  if((k === ' ' || k === 'enter') && G.state === 'replay') G.rep.t = 1e9; });
addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys[k] = false; if(k === ' ' && G) act('shootRelease'); });
let charge = 0;
function act(b, remote, rc){
  if(!G || G.state !== 'play' || G.paused || G.hold > 0) return;
  if(G.guest){ if(b === 'shootRelease' && !charge) return; G.net.send({ t:'act', b, c:charge }, true); if(b === 'shootRelease') charge = 0; return; }
  const me = remote ? G.ctrl2 : G.ctrl, side = remote ? G.rs : G.us, ch = remote ? rc : charge, d = remote ? G.rin : inputDir(), pk = G.puck; if(!me) return;
  if(b === 'switch'){ if(G.lock) return; const mine = G.sk.filter(p => p.team === side && onIce(p) && p !== me).sort((a, c) => dist(a, pk) - dist(c, pk)); if(mine[0]){ if(remote) G.ctrl2 = mine[0]; else G.ctrl = mine[0]; } }
  if(b === 'pass' && pk.car === me) pass(me, bestMate(me, d));
  if(b === 'check') check(me);
  if(b === 'shootRelease' && pk.car === me && ch > 0){ shoot(me, aimFor(me), .45 + Math.min(ch, .8) / .8 * .55); if(!remote) charge = 0; }
}
// touch controls
(function(){
  const st = document.getElementById('lvStick'), kn = document.getElementById('lvKnob');
  const mv = e => { const r = st.getBoundingClientRect(), t = e.touches[0]; let dx = t.clientX - r.left - 60, dy = t.clientY - r.top - 60; const m = Math.hypot(dx, dy); if(m > 50){ dx *= 50 / m; dy *= 50 / m; }
    touch.x = dx / 50; touch.y = dy / 50; touch.on = true; kn.style.transform = `translate(${dx}px,${dy}px)`; e.preventDefault(); };
  st.addEventListener('touchstart', mv, { passive:false }); st.addEventListener('touchmove', mv, { passive:false });
  st.addEventListener('touchend', () => { touch.on = false; touch.x = touch.y = 0; kn.style.transform = ''; });
  document.querySelectorAll('#lvTouch .bt').forEach(b => {
    b.addEventListener('touchstart', e => { e.preventDefault(); const k = b.dataset.b;
      if(k === 'shoot'){ if(G.puck.car === G.ctrl) keys[' '] = true; else act('check'); } else act(k); }, { passive:false });
    b.addEventListener('touchend', e => { e.preventDefault(); if(b.dataset.b === 'shoot'){ keys[' '] = false; act('shootRelease'); } }, { passive:false });
  });
})();
function inputDir(){
  let x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), y = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  if(touch.on){ x = touch.x; y = touch.y; }
  const m = Math.hypot(x, y); return m > .15 ? { x:x / Math.max(1, m), y:y / Math.max(1, m), m:Math.min(1, m) } : { x:0, y:0, m:0 };
}

/* ---------------- actions ---------------- */
function aimFor(p){
  const gx = atk(p.team) > 0 ? GR : GL, g = G.gl[1 - p.team];
  const ty = g.y > H / 2 ? GY1 + 6 + rnd(0, 8) : GY2 - 6 - rnd(0, 8);   // shoot for the open side
  return { x:gx, y:ty };
}
function shoot(p, tgt, power){
  const pk = G.puck, dx = tgt.x - pk.x, dy = tgt.y - pk.y, m = Math.hypot(dx, dy) || 1;
  const acc = (100 - p.ovr) / 900 + (1 - power) * .03, ang = Math.atan2(dy, dx) + rnd(-acc, acc) * 2.2, sp = 620 + power * 520 + (p.ovr - 70) * 4;
  Object.assign(pk, { car:null, vx:Math.cos(ang) * sp, vy:Math.sin(ang) * sp, last:p, lastShot:{ p, team:p.team, onNet:false } });
  p.cool = .35; G.shots; say(C.shot(p));
}
function bestMate(p, d){
  const mates = G.sk.filter(q => q.team === p.team && q !== p && onIce(q));
  let best = null, bs = -1e9;
  for(const q of mates){
    const dx = q.x - p.x, dy = q.y - p.y, m = Math.hypot(dx, dy) || 1;
    let s = -m * .25 + atk(p.team) * dx * .35;                                    // closer and further up-ice is better
    if(d && d.m) s += (dx * d.x + dy * d.y) / m * 220;                            // user aims with the stick
    for(const o of G.sk) if(o.team !== p.team && onIce(o)){ const t = clampN(((o.x - p.x) * dx + (o.y - p.y) * dy) / (m * m), 0, 1), cx = p.x + dx * t - o.x, cy = p.y + dy * t - o.y; if(Math.hypot(cx, cy) < 26) s -= 260; }
    if(s > bs){ bs = s; best = q; }
  }
  return best;
}
function pass(p, q){
  if(!q) return; const pk = G.puck, lead = .22, tx = q.x + q.vx * lead, ty = q.y + q.vy * lead, dx = tx - pk.x, dy = ty - pk.y, m = Math.hypot(dx, dy) || 1, sp = clampN(380 + m * 1.1, 420, 820);
  Object.assign(pk, { car:null, vx:dx / m * sp, vy:dy / m * sp, last:p, prev:p, lastShot:null }); p.cool = .25; pk.passTo = q;
}
function check(p){
  const pk = G.puck, opp = G.sk.filter(o => o.team !== p.team && onIce(o) && !o.stun && dist(o, p) < 30).sort((a, b) => dist(a, p) - dist(b, p))[0];
  if(!opp){ return; }
  const sp = Math.hypot(p.vx, p.vy);
  if(sp > 110){                                       // body check
    opp.stun = .9; opp.vx += p.vx * .9; opp.vy += p.vy * .9; p.vx *= .4; p.vy *= .4; G.hits[p.team]++; p.st.hits++;
    if(pk.car === opp) loose(opp);
    say(C.hit(p, opp));
    if(Math.random() < .09 && !G.pp[0] && !G.pp[1]) penalty(p);
  } else if(pk.car === opp && Math.random() < .3 + (p.ovr - opp.ovr) / 200){ loose(opp); say(C.steal(p)); }
}
function loose(c){ const pk = G.puck; pk.car = null; pk.vx = c.vx * .6 + rnd(-90, 90); pk.vy = c.vy * .6 + rnd(-90, 90); c.cool = .5; }
function penalty(p){
  p.box = G.perLen * .1; G.pp[p.team] = p.box; p.x = W / 2 + (p.team ? 40 : -40); p.y = -40;
  if(G.puck.car === p) loose(p);
  say(C.pen(p, G.teams[p.team])); if(G.ctrl === p || G.ctrl2 === p) pickCtrl();
}

/* ---------------- AI ---------------- */
function aiSkater(p, dt){
  const pk = G.puck, d = atk(p.team), have = pk.car && pk.car.team === p.team, mine = pk.car === p;
  const opps = G.sk.filter(o => o.team !== p.team && onIce(o));
  const skill = (p.ovr - 50) / 50 * (p.team === G.us ? 1 : G.diff.ai);
  let tx, ty;
  if(mine){
    const gx = d > 0 ? GR : GL; tx = gx - d * 110; ty = H / 2 + (p.y < H / 2 ? -40 : 40);
    const press = opps.some(o => dist(o, p) < 42 && (o.x - p.x) * d > -6), dn = Math.abs(gx - p.x);
    p.think = (p.think || 0) - dt;
    if(p.think <= 0){ p.think = rnd(.25, .5);
      if(dn < 270 && Math.abs(p.y - H / 2) < 150 && Math.random() < .55 + skill * .3) return shoot(p, aimFor(p), rnd(.6, 1));
      if(press && Math.random() < .55){ return pass(p, bestMate(p)); }
      if(dn > 520 && Math.random() < .18) return pass(p, bestMate(p));
    }
  } else if(have){                                   // support the carrier
    const c = pk.car, lane = { C:0, LW:-1, RW:1, LD:-.6, RD:.6 }[p.role] * d, fwd = p.role.endsWith('D') ? -150 : 70;
    tx = clampN(c.x + d * fwd, 150, W - 150); ty = H / 2 + lane * 140 * -1 * -1;
  } else {
    const chaser = G.sk.filter(q => q.team === p.team && onIce(q) && !q.stun).sort((a, b) => dist(a, pk) - dist(b, pk))[0];
    if(chaser === p && !(ctrlOf(p.team) && ctrlOf(p.team) !== p && dist(ctrlOf(p.team), pk) < 160)){ tx = pk.x + pk.vx * .15; ty = pk.y + pk.vy * .15;
      if(pk.car && dist(p, pk.car) < 30 && Math.random() < dt * (.6 + skill * .5)) check(p); }
    else {                                           // defend: between puck and own net
      const own = d > 0 ? GL : GR, lane = { C:0, LW:-1, RW:1, LD:-.5, RD:.5 }[p.role] * d * -1, f = p.role.endsWith('D') ? .38 : .62;
      tx = own + (pk.x - own) * f; ty = H / 2 + (pk.y - H / 2) * .4 + lane * 100 * -1;
    }
  }
  steer(p, tx - p.x, ty - p.y, .82 + skill * .2, dt);
}
function steer(p, dx, dy, spd, dt){
  const m = Math.hypot(dx, dy); if(m < 6){ p.vx *= .9; p.vy *= .9; return; }
  const max = 210 * spd * (G.puck.car === p ? .9 : 1), ax = dx / m * max - p.vx, ay = dy / m * max - p.vy, a = Math.hypot(ax, ay), lim = 700 * dt;
  p.vx += a > lim ? ax / a * lim : ax; p.vy += a > lim ? ay / a * lim : ay;
}

/* ---------------- physics ---------------- */
function confine(o, r, bounce){
  const minX = 20 + r, maxX = W - 20 - r, minY = 20 + r, maxY = H - 20 - r;
  for(const [cx, cy] of [[20 + CR, 20 + CR], [W - 20 - CR, 20 + CR], [20 + CR, H - 20 - CR], [W - 20 - CR, H - 20 - CR]]){
    const inX = o.x < cx === cx < W / 2, inY = o.y < cy === cy < H / 2;
    if(inX && inY){ const dx = o.x - cx, dy = o.y - cy, m = Math.hypot(dx, dy), lim = CR - r;
      if(m > lim){ const nx = dx / m, ny = dy / m; o.x = cx + nx * lim; o.y = cy + ny * lim; const vn = o.vx * nx + o.vy * ny; if(vn > 0){ o.vx -= (1 + bounce) * vn * nx; o.vy -= (1 + bounce) * vn * ny; } } }
  }
  if(o.x < minX){ o.x = minX; o.vx = Math.abs(o.vx) * bounce; } if(o.x > maxX){ o.x = maxX; o.vx = -Math.abs(o.vx) * bounce; }
  if(o.y < minY){ o.y = minY; o.vy = Math.abs(o.vy) * bounce; } if(o.y > maxY){ o.y = maxY; o.vy = -Math.abs(o.vy) * bounce; }
}
function update(dt){
  const pk = G.puck;
  if(G.hold > 0){ G.hold -= dt; if(G.hold <= 0){ const cs = G.sk.filter(p => p.role === 'C'), w = Math.random() < .5 + (cs[0].ovr - cs[1].ovr) / 100 ? cs[0] : cs[1];
    pk.car = w; say(`${ln(w)} wins the faceoff.`); pickCtrl(); } return; }
  G.clock -= dt;
  for(let s = 0; s < 2; s++) if(G.pp[s] > 0){ G.pp[s] -= dt; if(G.pp[s] <= 0){ G.pp[s] = 0; const p = G.sk.find(q => q.team === s && q.box); if(p){ p.box = 0; p.x = W / 2; p.y = 30; say(`${ln(p)} is back from the box. Full strength.`); } } }
  // user
  const me = G.ctrl, d = inputDir();
  if(me && !me.stun){ steer(me, d.x * 100, d.y * 100, d.m ? 1.05 * d.m : 0, dt); if(!d.m){ me.vx *= Math.pow(.15, dt); me.vy *= Math.pow(.15, dt); }
    if(d.m) me.dir = Math.atan2(d.y, d.x);
    if(pk.car === me && keys[' ']) charge += dt; }
  const you2 = G.ctrl2, d2 = G.rin;
  if(you2 && !you2.stun){ steer(you2, d2.x * 100, d2.y * 100, d2.m ? 1.05 * d2.m : 0, dt); if(!d2.m){ you2.vx *= Math.pow(.15, dt); you2.vy *= Math.pow(.15, dt); } if(d2.m) you2.dir = Math.atan2(d2.y, d2.x); }
  for(const p of G.sk){
    if(p.box) continue;
    if(p.stun > 0){ p.stun -= dt; p.vx *= Math.pow(.2, dt); p.vy *= Math.pow(.2, dt); }
    else if(p !== me && p !== you2) aiSkater(p, dt);
    p.cool -= dt; p.x += p.vx * dt; p.y += p.vy * dt; confine(p, 11, .2);
    if(Math.hypot(p.vx, p.vy) > 20) p.dir = Math.atan2(p.vy, p.vx);
  }
  // skater collisions
  for(let i = 0; i < G.sk.length; i++) for(let j = i + 1; j < G.sk.length; j++){ const a = G.sk[i], b = G.sk[j]; if(a.box || b.box) continue;
    const dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy); if(m < 22 && m > 0){ const o = (22 - m) / 2, nx = dx / m, ny = dy / m; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; } }
  // puck
  if(pk.car){ const c = pk.car, a = typeof c.dir === 'number' ? c.dir : 0; pk.x = c.x + Math.cos(a) * 15; pk.y = c.y + Math.sin(a) * 15; pk.vx = c.vx; pk.vy = c.vy; }
  else {
    const px = pk.x, py = pk.y; pk.x += pk.vx * dt; pk.y += pk.vy * dt; const f = Math.pow(.55, dt); pk.vx *= f; pk.vy *= f;
    goalies(px, py, dt);
    if(G.state !== 'play') return;
    netCheck(px);
    confine(pk, 5, .55);
    const sp = Math.hypot(pk.vx, pk.vy);
    for(const p of G.sk){ if(p.box || p.stun > 0 || p.cool > 0) continue;
      if(dist(p, pk) < 17 && (sp < 560 || pk.passTo === p || Math.random() < .25)){
        if(pk.last && pk.last.team === p.team && pk.last !== p && pk.lastShot == null) p._from = pk.last; else p._from = null;
        if(pk.last && pk.last.team !== p.team && pk.lastShot == null && sp > 200) {}
        pk.car = p; pk.passTo = null; pk.lastShot = null; pk.last = p; if(p.team === G.us && !G.lock) G.ctrl = p; if(p.team === G.rs) G.ctrl2 = p; break; }
    }
  }
  // goalies drift when puck carried
  if(pk.car) goalies(pk.x, pk.y, dt);
  // replay buffer
  G.buf.push({ p:G.sk.map(s => [s.x, s.y, s.dir, s.box]), g:G.gl.map(g => g.y), k:[pk.x, pk.y] }); if(G.buf.length > 240) G.buf.shift();
  if(G.clock <= 0) endPeriod();
}
function goalies(px, py, dt){
  const pk = G.puck;
  for(const g of G.gl){
    const gx = g.x, toward = g.team === 0 ? pk.vx < 0 : pk.vx > 0;
    const ty = clampN(H / 2 + (pk.y - H / 2) * .55, GY1 - 4, GY2 + 4), sp = (170 + (g.ovr - 70) * 3) * dt; g.y += clampN(ty - g.y, -sp, sp);
    // save check when a loose puck crosses the goalie's line heading in
    if(!pk.car && toward && (px - gx) * (pk.x - gx) <= 0 && pk.lastShot && G.state === 'play'){
      const t = (gx - px) / ((pk.x - px) || 1e-6), yc = py + (pk.y - py) * t;
      if(yc > GY1 - 14 && yc < GY2 + 14){
        pk.lastShot.onNet = true; const sh = pk.lastShot.p, reach = 19 + (g.ovr - 70) * .25 + (g.team === G.us ? 0 : G.diff.g * 40);
        G.shots[sh.team]++; sh.st.sog++; G.byPer[sh.team][Math.min(G.per, 3) - 1]++;
        if(Math.abs(yc - g.y) < reach && Math.random() < .86 + (g.ovr - sh.ovr) / 160 + (g.team === G.us ? 0 : G.diff.g)){
          g.st.saves++; say(C.save(g)); pk.x = gx + (g.team === 0 ? 10 : -10); pk.y = g.y;
          if(Math.random() < .45){ pk.lastShot = null; pk.car = null; G.state = 'whistle'; G.whistle = .8; say('Goalie covers it up. Faceoff.'); pk.vx = pk.vy = 0; }
          else { pk.vx = -pk.vx * .35 + 0; pk.vy = rnd(-260, 260); pk.lastShot = null; }
        } else if(yc < GY1 + 2 || yc > GY2 - 2){ if(Math.random() < .3){ say(C.post()); pk.vy = -pk.vy; pk.vx *= -.5; pk.lastShot = null; } }
      } else if(pk.lastShot){ pk.lastShot = null; }
    }
  }
}
function netCheck(px){
  const pk = G.puck;
  for(const [gx, s] of [[GL, 1], [GR, 0]]){            // s = team that scores into this net
    if((px - gx) * (pk.x - gx) <= 0 && pk.y > GY1 && pk.y < GY2 && (s === 0 ? pk.vx > 0 : pk.vx < 0)) return goal(s);
    if(Math.abs(pk.x - (gx + (s === 1 ? -14 : 14))) < 14 && pk.y > GY1 - 4 && pk.y < GY2 + 4){ pk.vx = -pk.vx * .4; pk.x = gx + (s === 1 ? -30 : 30); }
  }
}
function goal(s){
  const pk = G.puck, sc = pk.last && pk.last.team === s ? pk.last : G.sk.filter(p => p.team === s && onIce(p)).sort((a, b) => dist(a, pk) - dist(b, pk))[0];
  G.score[s]++; sc.st.g++; G.gl[1 - s].st.ga++; if(sc._from && sc._from.team === s) sc._from.st.a++;
  if(G.pp[1 - s] > 0){ G.pp[1 - s] = .01; }
  pk.vx *= .2; pk.vy *= .2;
  say(C.goal(sc, G.teams[s])); bug(); G.state = 'goal'; G.goalT = 1.4; G.lastGoal = { s, sc };
  if(window.GXY) try{ GXY.event('gxy-hockey', 'live_goals'); }catch(e){}
  if(G.ot) G.otEnd = true;
}
function endPeriod(){
  G.clock = 0; G.state = 'idle'; bug();
  if(G.ot || (G.per >= 3 && G.score[0] !== G.score[1])) return final();
  if(G.per >= 3){ if(G.o.allowTie) return final(); }
  intermission();
}

/* ---------------- replay ---------------- */
function startReplay(){
  if(G.buf.length < 30){ return afterGoal(); }
  G.state = 'replay'; G.rep = { f:G.buf.slice(-150), t:0 };
  document.getElementById('lvRep').innerHTML = '<div class="lvrep">⟲ REPLAY</div>';
}
function afterGoal(){
  document.getElementById('lvRep').innerHTML = '';
  if(G.otEnd) return final();
  G.state = 'play'; faceoff();
}

/* ---------------- end of game ---------------- */
function final(){
  G.state = 'final'; cancelAnimationFrame(raf);
  let [hs, as] = G.score, so = '';
  if(hs === as && !G.o.allowTie){ const hw = Math.random() < .5 + (G.gl[0].ovr - G.gl[1].ovr) / 100; if(hw) hs++; else as++; so = ' (SO)'; }
  const [h, a] = G.teams, win = hs > as ? h : a, st = stars();
  const you = G.sk.find(p => p.you) || null;
  ov(`<div class="gsn">GSN · FINAL${so}</div><h2>${esc(win.city)} win!</h2><div class="vs">${tcard(a)}<span>${as} – ${hs}</span>${tcard(h)}</div>${statTable()}
    <div class="gsn" style="margin-top:6px">⭐ THREE STARS</div><div class="stars">${st.map((p, i) => `<div>${'⭐'.repeat(3 - i)}<br><b>${esc(p.name)}</b><br><small>${esc(G.teams[p.team].abbr)} · ${p.role === 'G' ? p.st.saves + ' saves' : p.st.g + 'G ' + p.st.a + 'A'}</small></div>`).join('')}</div>
    <button class="btn red big" style="max-width:260px" onclick="HKLive.done()">Continue →</button>`);
  say(`That's the final: ${a.abbr} ${as}, ${h.abbr} ${hs}.`);
  const userWon = (G.us === 0 ? hs > as : as > hs);
  if(window.GXY) try{ GXY.event('gxy-hockey', 'live_games'); if(userWon) GXY.event('gxy-hockey', 'live_wins'); }catch(e){}
  G.result = { hs, as, userWon, so:!!so, you:you ? { ...you.st } : null, stars:st.map(p => p.name) };
}

/* ---------------- loop + draw ---------------- */
function loop(ts){
  if(!G) return; if(!last) last = ts; let dt = Math.min(.05, (ts - last) / 1000); last = ts;
  if(G.guest){                                       // guest: send input, draw what the host sends
    G.sendT -= dt; if(G.sendT <= 0){ G.sendT = 1 / 30; G.net.send({ t:'in', d:inputDir() }); }
    if(keys[' '] && G.puck.car && G.puck.car === G.ctrl) charge += dt;
    if(G.state === 'replay' && G.rep) G.rep.t = Math.min(G.rep.t + dt * 30, G.rep.f.length - 1);
    if(G.state !== 'final') draw(); raf = requestAnimationFrame(loop); return;
  }
  if(!G.paused){
    if(G.state === 'play') update(dt);
    else if(G.state === 'whistle'){ G.whistle -= dt; if(G.whistle <= 0){ G.state = 'play'; faceoff(); } }
    else if(G.state === 'goal'){ G.goalT -= dt; const pk = G.puck; pk.x += pk.vx * dt; pk.y += pk.vy * dt; if(G.goalT <= 0) startReplay(); }
    else if(G.state === 'replay'){ G.rep.t += dt * 30; if(G.rep.t >= G.rep.f.length - 1) afterGoal(); }
  }
  if(G && G.net && G.state !== 'final'){ G.sendT -= dt; if(G.sendT <= 0){ G.sendT = 1 / 30; snapOut(); } }
  if(G && G.state !== 'final'){ draw(); if(G.state === 'play') bug(); raf = requestAnimationFrame(loop); }
}
function rink(){
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.beginPath(); ctx.roundRect(20, 20, W - 40, H - 40, CR); ctx.fillStyle = '#eef6fd'; ctx.fill(); ctx.clip();
  const [h] = G.teams;
  ctx.globalAlpha = .08; ctx.fillStyle = h.color; ctx.beginPath(); ctx.arc(W / 2, H / 2, 70, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#d61f26'; ctx.fillRect(W / 2 - 3, 20, 6, H - 40);
  ctx.fillStyle = '#1f5fd6'; ctx.fillRect(W * .34 - 4, 20, 8, H - 40); ctx.fillRect(W * .66 - 4, 20, 8, H - 40);
  ctx.strokeStyle = '#d61f26'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(GL, 20); ctx.lineTo(GL, H - 20); ctx.moveTo(GR, 20); ctx.lineTo(GR, H - 20); ctx.stroke();
  ctx.strokeStyle = '#1f5fd6'; ctx.beginPath(); ctx.arc(W / 2, H / 2, 60, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#d61f26'; for(const [x, y] of [[200, 140], [200, 360], [800, 140], [800, 360]]){ ctx.beginPath(); ctx.arc(x, y, 45, 0, 7); ctx.stroke(); ctx.fillStyle = '#d61f26'; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#9cc8f055'; ctx.beginPath(); ctx.arc(GL, H / 2, 40, -Math.PI / 2, Math.PI / 2); ctx.fill(); ctx.beginPath(); ctx.arc(GR, H / 2, 40, Math.PI / 2, Math.PI * 1.5); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#d0dae6'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(20, 20, W - 40, H - 40, CR); ctx.stroke();
  // nets
  ctx.lineWidth = 3; ctx.strokeStyle = '#d61f26'; ctx.fillStyle = '#ffffffaa';
  ctx.beginPath(); ctx.rect(GL - 24, GY1, 24, GY2 - GY1); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.rect(GR, GY1, 24, GY2 - GY1); ctx.fill(); ctx.stroke();
  // boards ads (broadcast feel)
  ctx.fillStyle = '#ffffff'; ctx.font = '800 10px Inter'; ctx.textAlign = 'center';
  ['GSN', 'GXY ARCADE', h.city.toUpperCase() + ' ARENA', 'GXY HOCKEY'].forEach((t, i) => ctx.fillText(t, 250 + i * 170, 14));
}
function drawSk(x, y, dir, team, num, ring, stun){
  const t = G.teams[team];
  ctx.fillStyle = '#0005'; ctx.beginPath(); ctx.ellipse(x + 2, y + 4, 11, 7, 0, 0, 7); ctx.fill();
  ctx.fillStyle = t.color; ctx.strokeStyle = t.color2 || '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#5b3a1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + Math.cos(dir) * 8, y + Math.sin(dir) * 8); ctx.lineTo(x + Math.cos(dir + .5) * 22, y + Math.sin(dir + .5) * 22); ctx.stroke();
  ctx.fillStyle = t.color2 || '#fff'; ctx.font = '800 10px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(num, x, y + .5);
  if(ring){ ctx.strokeStyle = ring; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.stroke(); ctx.fillStyle = ring; ctx.beginPath(); ctx.moveTo(x - 6, y - 26); ctx.lineTo(x + 6, y - 26); ctx.lineTo(x, y - 19); ctx.fill(); }
  if(stun > 0){ ctx.fillStyle = '#fff'; ctx.font = '12px serif'; ctx.fillText('💫', x, y - 18); }
}
function drawG(g, y){
  const t = G.teams[g.team];
  ctx.fillStyle = t.color; ctx.strokeStyle = t.color2 || '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(g.x - 9, y - 17, 18, 34, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(g.x, y, 6, 0, 7); ctx.fill();
}
function draw(){
  rink(); const pk = G.puck;
  if(G.state === 'replay'){
    const f = G.rep && G.rep.f[Math.floor(G.rep.t)]; if(!f){ G.gl.forEach(g => drawG(g, g.y)); return; }
    G.gl.forEach((g, i) => drawG(g, f.g[i]));
    f.p.forEach((s, i) => { if(!s[3]) drawSk(s[0], s[1], s[2], G.sk[i].team, G.sk[i].num, false, 0); });
    ctx.fillStyle = '#0a0f18'; ctx.beginPath(); ctx.arc(f.k[0], f.k[1], 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#0006'; ctx.fillRect(0, 0, W, 4); return;
  }
  G.gl.forEach(g => drawG(g, g.y));
  for(const p of G.sk) if(!p.box) drawSk(p.x, p.y, typeof p.dir === 'number' ? p.dir : 0, p.team, p.num, p === G.ctrl ? '#facc15' : p === G.ctrl2 ? '#38bdf8' : 0, p.stun);
  if(!(window.NX_GLITCH && Math.random() < .12)){ ctx.fillStyle = window.NX_GLITCH && Math.random() < .2 ? '#a855f7' : '#0a0f18'; ctx.beginPath(); ctx.arc(pk.x, pk.y, 5, 0, 7); ctx.fill(); }
  if(pk.car === G.ctrl && charge > 0){ ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(G.ctrl.x, G.ctrl.y, 20, -Math.PI / 2, -Math.PI / 2 + Math.min(charge, .8) / .8 * Math.PI * 2); ctx.stroke(); }
  if(G.state === 'goal'){ ctx.fillStyle = G.teams[G.lastGoal.s].color + 'cc'; ctx.fillRect(0, H / 2 - 40, W, 80); ctx.fillStyle = '#fff'; ctx.font = '900 46px Anton,Inter'; ctx.textAlign = 'center'; ctx.fillText('🚨 GOAL! ' + G.lastGoal.sc.name.toUpperCase(), W / 2, H / 2 + 2); }
  if(G.hold > 0 && G.state === 'play'){ ctx.fillStyle = '#0b1220aa'; ctx.font = '800 22px Inter'; ctx.textAlign = 'center'; ctx.fillText('FACEOFF', W / 2, 60); }
  if(G.paused){ ctx.fillStyle = '#000a'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#fff'; ctx.font = '900 40px Inter'; ctx.textAlign = 'center'; ctx.fillText('PAUSED', W / 2, H / 2); }
}

/* ---------------- public API ---------------- */
window.HKLive = {
  start,
  _g:() => G,
  _sim(sec){ for(let t = 0; t < sec && G && G.state !== 'final'; t += 1 / 60){ if(G.state === 'play') update(1 / 60); else if(G.state === 'whistle'){ G.state = 'play'; faceoff(); } else if(G.state === 'goal' || G.state === 'replay'){ afterGoal(); } else if(G.state === 'inter') HKLive.go(); else break; } return G && { s:G.score, sh:G.shots, hits:G.hits, per:G.per, st:G.state }; },
  go(){ ov(''); if(G.state === 'intro'){ G.state = 'play'; say('The puck is dropped!'); }
    else if(G.state === 'inter'){ if(G.per >= 3){ G.ot = true; G.clock = G.perLen / 2; say('Sudden-death overtime! Next goal wins.'); } else { G.per++; G.clock = G.perLen; } G.state = 'play'; faceoff(); } },
  pause(){ if(G && G.state === 'play') G.paused = !G.paused; },
  quit(){ if(!confirm('Leave this game? It won\'t count.')) return; cancelAnimationFrame(raf); const o = G.o, n = G.net; if(n){ n.send({ t:'bye' }, true); n.onclose = null; setTimeout(() => n.close(), 300); } G = null; ov(''); (o.onQuit || goModes)(); },
  done(quiet){ if(!G) return; ov(''); cancelAnimationFrame(raf); const o = G.o, r = G.result, n = G.net; if(n){ n.onclose = null; setTimeout(() => n.close(), 1500); } G = null; if(o.net && !r) return (o.onQuit || goModes)(); o.onEnd && o.onEnd(r); }
};

/* ================= Team Creator + Custom Leagues ================= */
const OFFICIAL = HK_CITIES.map(t => ({ ...t }));
const OFFICIAL_LEN = HK_CFG.seasonLength;
const EMBLEMS = ['🦅','🐻','🐺','🦁','🐯','🐂','🐍','⚡','🔥','❄️','⭐','🌪️','🦈','🐉','⚓','🚀','👑','🗡️','🌲','🏔️','🍁','🦌'];
function logo(t){
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140"><path d="M60 4 L112 22 V70 C112 104 88 126 60 136 C32 126 8 104 8 70 V22 Z" fill="${t.color}" stroke="${t.color2}" stroke-width="7"/><text x="60" y="72" font-size="44" text-anchor="middle">${t.emblem || '⭐'}</text><text x="60" y="114" font-family="Arial Black,Arial" font-weight="900" font-size="26" fill="${t.color2}" text-anchor="middle">${t.abbr}</text></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg).replace(/'/g, '%27');
}
const myTeams = () => LS.get('hk_my_teams', []), leagues = () => LS.get('hk_leagues', []);
const allTeams = () => [...OFFICIAL.map(t => ({ ...t, key:'o:' + t.abbr })), ...myTeams().map(t => ({ city:t.city, name:t.name, abbr:t.abbr, color:t.color, color2:t.color2, logo:logo(t), custom:true, key:'c:' + t.id }))];
function applyLeague(){
  const id = LS.get('hk_active_league', null), L = leagues().find(l => l.id === id);
  const teams = L ? L.teams.map(k => allTeams().find(t => t.key === k)).filter(Boolean) : OFFICIAL.map(t => ({ ...t }));
  HK_CITIES.splice(0, HK_CITIES.length, ...teams.map(({ key, ...t }) => t));
  HK_CFG.seasonLength = L ? L.games : OFFICIAL_LEN;
  const b = document.getElementById('hkLeagueBanner');
  if(b) b.innerHTML = L ? `🛠️ Playing in <b>${esc(L.name)}</b> · ${teams.length} teams <a style="color:var(--gold);cursor:pointer;text-decoration:underline" onclick="hkUse(null)">switch to official</a>` : '';
}
window.hkUse = id => { LS.set('hk_active_league', id); applyLeague(); hkCreator(); };
const pillSel = "[...this.parentNode.children].forEach(p=>p.classList.toggle('on',p===this))";
window.hkCreator = function(){
  const act = LS.get('hk_active_league', null);
  showScreen2('setup');
  $('#setupBody').innerHTML = `<div class="logo" style="margin-bottom:1rem"><h1 style="font-size:2rem">🛠️ League &amp; Team Creator</h1><p>Design clubs, then build your own league from any teams.</p></div>
    <div class="hkcard hkf"><label>Active league</label><div class="pickrow">${[{ id:null, name:'GXY Hockey (official)' }, ...leagues()].map(l => `<div class="pill ${act === l.id ? 'on' : ''}" onclick='hkUse(${JSON.stringify(l.id)})'><div class="pn">${esc(l.name)}</div><div class="pd">${l.teams ? l.teams.length : OFFICIAL.length} teams</div></div>`).join('')}</div>
      <p style="color:var(--dim);font-size:.8rem;margin-top:.5rem">Used by Play Now, Franchise and Player Career.</p></div>
    <div class="hkcard hkf"><label>Your teams (${myTeams().length})</label><div class="hkteamgrid">${myTeams().map(t => `<div class="tsel" style="--tc:${t.color}" onclick="hkTeamEdit('${t.id}')"><img src="${logo(t)}" alt=""><div class="ab">${esc(t.abbr)}</div><div class="ci">${esc(t.city)} ${esc(t.name)}</div><div class="rt">Edit</div></div>`).join('') || '<p style="color:var(--dim)">No custom teams yet.</p>'}</div>
      <button class="btn red big" style="margin-top:.6rem" onclick="hkTeamEdit()">➕ Create a team</button></div>
    <div class="hkcard hkf"><label>Your leagues (${leagues().length})</label>${leagues().map(l => `<div style="display:flex;gap:.5rem;align-items:center;margin:.3rem 0"><b style="flex:1">${esc(l.name)} <span style="color:var(--dim);font-weight:400">· ${l.teams.length} teams · ${l.games} games</span></b><button class="btn ghost sm" onclick="hkLeagueEdit('${l.id}')">Edit</button></div>`).join('') || '<p style="color:var(--dim)">No custom leagues yet.</p>'}
      <button class="btn red big" style="margin-top:.6rem" onclick="hkLeagueEdit()">➕ Create a league</button></div>`;
};
window.hkTeamEdit = function(id){
  const t = myTeams().find(x => x.id === id) || { city:'', name:'', abbr:'', color:'#b91c1c', color2:'#ffffff', emblem:'🍁' };
  window._hkPrev = () => { document.getElementById('hkPrev').src = logo(readT()); };
  $('#setupBody').innerHTML = `<div class="logo" style="margin-bottom:1rem"><h1 style="font-size:2rem">${id ? '✏️ Edit team' : '➕ New team'}</h1></div>
    <div class="hkcard hkf"><img id="hkPrev" src="${logo(t)}" style="width:110px;height:128px;display:block;margin:0 auto" alt="">
      <label>City</label><input id="tC" maxlength="18" value="${esc(t.city)}" oninput="_hkPrev()" placeholder="e.g. Thunder Bay">
      <label>Team name</label><input id="tN" maxlength="16" value="${esc(t.name)}" oninput="_hkPrev()" placeholder="e.g. Lakers">
      <label>Abbreviation (2–3 letters)</label><input id="tA" maxlength="3" value="${esc(t.abbr)}" oninput="this.value=this.value.toUpperCase().replace(/[^A-Z]/g,'');_hkPrev()" placeholder="TBL">
      <div style="display:flex;gap:1rem"><div><label>Primary</label><input type="color" id="tP" value="${t.color}" oninput="_hkPrev()"></div><div><label>Secondary</label><input type="color" id="tS" value="${t.color2}" oninput="_hkPrev()"></div></div>
      <label>Emblem</label><div class="pickrow" id="tE">${EMBLEMS.map(e => `<div class="pill ${e === t.emblem ? 'on' : ''}" style="min-width:auto;padding:.4rem .6rem;font-size:1.3rem" onclick="${pillSel};_hkPrev()">${e}</div>`).join('')}</div>
      <p id="tErr" style="color:var(--red2,#ff4b52);min-height:1.2em"></p>
      <button class="btn red big" onclick="hkTeamSave('${t.id || ''}')">💾 Save team</button>
      ${id ? `<button class="btn ghost big" style="margin-top:.5rem" onclick="hkTeamDel('${id}')">Delete team</button>` : ''}
      <button class="btn ghost big" style="margin-top:.5rem" onclick="hkCreator()">Cancel</button></div>`;
};
function readT(){ const on = document.querySelector('#tE .on'); return { city:$('#tC').value.trim(), name:$('#tN').value.trim(), abbr:$('#tA').value.trim() || '???', color:$('#tP').value, color2:$('#tS').value, emblem:on ? on.textContent : '⭐' }; }
window.hkTeamSave = function(id){
  const v = readT(), err = $('#tErr');
  if(!v.city || !v.name) return err.textContent = 'Give your team a city and a name.';
  if(v.abbr.length < 2) return err.textContent = 'Use a 2–3 letter abbreviation.';
  if(allTeams().some(t => t.abbr === v.abbr && t.key !== 'c:' + id)) return err.textContent = `${v.abbr} is already taken.`;
  const ts = myTeams(), i = ts.findIndex(x => x.id === id); if(i >= 0) ts[i] = { ...ts[i], ...v }; else ts.push({ id:Date.now().toString(36), ...v });
  LS.set('hk_my_teams', ts); applyLeague(); hkCreator();
};
window.hkTeamDel = function(id){
  if(!confirm('Delete this team? It will be removed from your leagues.')) return;
  LS.set('hk_my_teams', myTeams().filter(t => t.id !== id)); LS.set('hk_leagues', leagues().map(l => ({ ...l, teams:l.teams.filter(k => k !== 'c:' + id) })));
  applyLeague(); hkCreator();
};
window.hkLeagueEdit = function(id){
  const L = leagues().find(l => l.id === id) || { name:'', teams:[], games:16 };
  $('#setupBody').innerHTML = `<div class="logo" style="margin-bottom:1rem"><h1 style="font-size:2rem">${id ? '✏️ Edit league' : '➕ New league'}</h1></div>
    <div class="hkcard hkf"><label>League name</label><input id="lN" maxlength="24" value="${esc(L.name)}" placeholder="e.g. Pond Hockey League">
      <label>Season length</label><div class="pickrow" id="lW">${[8, 12, 16, 24].map(w => `<div class="pill ${w === L.games ? 'on' : ''}" data-v="${w}" onclick="${pillSel}"><div class="pn">${w} games</div></div>`).join('')}</div>
      <label>Teams (<span id="lCount">${L.teams.length}</span> picked · 4–32, even number)</label>
      <div style="display:flex;gap:.4rem;margin-bottom:.5rem"><button class="btn ghost sm" onclick="document.querySelectorAll('#lT .tsel').forEach(e=>e.classList.add('on'));hkCount()">All</button><button class="btn ghost sm" onclick="document.querySelectorAll('#lT .tsel').forEach(e=>e.classList.remove('on'));hkCount()">None</button></div>
      <div class="hkteamgrid" id="lT">${allTeams().map(t => `<div class="tsel ${L.teams.includes(t.key) ? 'on' : ''}" data-k="${t.key}" style="--tc:${t.color}" onclick="this.classList.toggle('on');hkCount()">${t.logo ? `<img src="${t.logo}" alt="">` : ''}<div class="ab">${esc(t.abbr)}</div><div class="ci">${esc(t.city)}</div><div class="rt">${t.custom ? '🛠️ yours' : 'Official'}</div></div>`).join('')}</div>
      <p id="lErr" style="color:var(--red2,#ff4b52);min-height:1.2em"></p>
      <button class="btn red big" onclick="hkLeagueSave('${L.id || ''}')">💾 Save &amp; play this league</button>
      ${id ? `<button class="btn ghost big" style="margin-top:.5rem" onclick="hkLeagueDel('${id}')">Delete league</button>` : ''}
      <button class="btn ghost big" style="margin-top:.5rem" onclick="hkCreator()">Cancel</button></div>`;
};
window.hkCount = () => $('#lCount').textContent = document.querySelectorAll('#lT .tsel.on').length;
window.hkLeagueSave = function(id){
  const name = $('#lN').value.trim(), teams = [...document.querySelectorAll('#lT .tsel.on')].map(e => e.dataset.k), w = document.querySelector('#lW .on'), err = $('#lErr');
  if(!name) return err.textContent = 'Name your league.';
  if(teams.length < 4 || teams.length > 32 || teams.length % 2) return err.textContent = 'Pick an even number of teams from 4 to 32.';
  const L = { id:id || Date.now().toString(36), name, teams, games:w ? +w.dataset.v : 16 }, ls = leagues(), i = ls.findIndex(l => l.id === L.id);
  if(i >= 0) ls[i] = L; else ls.push(L); LS.set('hk_leagues', ls); hkUse(L.id);
};
window.hkLeagueDel = id => { if(!confirm('Delete this league?')) return; LS.set('hk_leagues', leagues().filter(l => l.id !== id)); if(LS.get('hk_active_league') === id) LS.set('hk_active_league', null); applyLeague(); hkCreator(); };

/* ================= Play Now: full game setup ================= */
const PN = { home:0, away:1, side:0, diff:'medium', len:120 };
window.hkPlayNow = function(){
  const teams = HK_CITIES.map((c, i) => ({ ...c, id:i, rating:c.rating || 80 - (i % 7) * 2 }));
  showScreen2('setup');
  const grid = (k) => `<div class="hkteamgrid" id="pn_${k}">${teams.map(t => `<div class="tsel ${PN[k] === t.id ? 'on' : ''}" style="--tc:${t.color}" onclick="hkPN('${k}',${t.id})">${t.logo ? `<img src="${t.logo}" alt="">` : ''}<div class="ab">${esc(t.abbr)}</div><div class="ci">${esc(t.city)}</div></div>`).join('')}</div>`;
  const pills = (k, opts) => `<div class="pickrow">${opts.map(([v, n, d]) => `<div class="pill ${PN[k] === v ? 'on' : ''}" onclick="hkPN('${k}',${JSON.stringify(v).replace(/"/g, '&quot;')})"><div class="pn">${n}</div>${d ? `<div class="pd">${d}</div>` : ''}</div>`).join('')}</div>`;
  $('#setupBody').innerHTML = `<div class="logo" style="margin-bottom:1rem"><h1 style="font-size:2rem">🏒 Play Now</h1><p>Full 5-on-5 game, live on GSN.</p></div>
    <div class="hkcard hkf"><label>Home</label>${grid('home')}<label>Away</label>${grid('away')}
      <label>You play as</label>${pills('side', [[0, 'Home'], [1, 'Away']])}
      <label>Difficulty</label>${pills('diff', [['easy', 'Rookie'], ['medium', 'Pro'], ['hard', 'All-Star']])}
      <label>Period length</label>${pills('len', [[60, '1 min'], [120, '2 min'], [180, '3 min'], [300, '5 min']])}</div>
    <button class="btn red big" onclick="hkPNGo()">Drop the Puck →</button><button class="btn big" style="margin-top:.5rem;background:#2563eb" onclick="hkOnline()">🌐 Play Online vs a Friend</button>`;
  window._pnTeams = teams;
};
window.hkPNState = () => PN;
window.hkPN = (k, v) => { PN[k] = v; hkPlayNow(); };
window.hkPNGo = function(){
  const t = window._pnTeams; if(PN.home === PN.away) return toast('Pick two different teams.');
  const home = t[PN.home] || t[0], away = t[PN.away] || t[1];
  start({ home, away, userSide:PN.side, diff:PN.diff, perLen:PN.len, label:'Exhibition', onEnd:r => { if(window.gxyReportScore) gxyReportScore(r.userWon ? 2500 + (PN.side ? r.as : r.hs) * 400 : (PN.side ? r.as : r.hs) * 300); hkPlayNow(); }, onQuit:hkPlayNow });
};

/* ================= hook into the menu, Franchise and Career ================= */
const modes = document.querySelector('#hkModes');
if(modes){
  modes.insertAdjacentHTML('afterbegin', `<div class="mode" onclick="hkPlayNow()" style="border-color:var(--red2,#ff4b52)"><span class="mic">🏒</span><div class="mt"><h3>Play Now — Full Game <span style="font-size:.6rem;background:#dc2626;color:#fff;padding:.1rem .4rem;border-radius:5px;vertical-align:middle">NEW</span></h3><p>Live 5-on-5 hockey with the GSN broadcast: hits, power plays, replays and Three Stars.</p></div><span class="arrow">→</span></div>`);
  modes.insertAdjacentHTML('beforeend', `<div class="mode" onclick="hkCreator()"><span class="mic">🛠️</span><div class="mt"><h3>League &amp; Team Creator</h3><p>Design your own clubs and build a custom league to play in.</p></div><span class="arrow">→</span></div>`);
  modes.insertAdjacentHTML('beforebegin', '<div id="hkLeagueBanner" style="text-align:center;margin:.4rem 0 .8rem;font-size:.9rem"></div>');
}
applyLeague();

// Franchise: play the next game live
window.hkPlayLive = function(oppId){
  const L = HKFR.league, me = hkMyTeam(), opp = L.teams[oppId];
  const g = (L.schedule[L.week] || []).find(x => x.home === HKFR.teamId || x.away === HKFR.teamId), home = !g || g.home === HKFR.teamId;
  start({ home:home ? me : opp, away:home ? opp : me, userSide:home ? 0 : 1, diff:'medium', perLen:90, label:`Season ${L.season} · Game ${L.week + 1}`,
    onEnd:r => { const my = home ? r.hs : r.as, th = home ? r.as : r.hs;
      HKC.recordUserGame(L, HKFR.teamId, oppId, my, th); HKC.simWeek(L, HKFR.teamId); HKC.advanceWeek(L);
      showScreen2('hub'); renderHkFranchise(); toast((my > th ? '✅ Won ' : '❌ Lost ') + my + '-' + th + ' vs ' + opp.abbr); },
    onQuit:() => { showScreen2('hub'); renderHkFranchise(); } });
};
// Career: play as your player (skaters only; goalies keep the quick sim)
window.hkCareerLive = function(){
  const p = HKPC.player, opp = HKPC.league.teams.filter(x => x.id !== HKPC.team.id)[Math.floor(Math.random() * (HKPC.league.teams.length - 1))];
  start({ home:HKPC.team, away:opp, userSide:0, diff:'medium', perLen:90, careerPlayer:p, label:`${p.name} · Season ${p.season}`,
    onEnd:r => { const s = r.you || {}, line = {};
      const pd = HK_CFG.positions.find(x => x.key === p.position);
      pd.stats.forEach(st => line[st.key] = st.key === 'goals' ? s.g || 0 : st.key === 'assists' ? s.a || 0 : st.key === 'shots' ? s.sog || 0 : st.key === 'blocks' ? s.hits || 0 : 0);
      line.grade = clampN(Math.round(50 + (s.g || 0) * 14 + (s.a || 0) * 9 + (s.sog || 0) * 2 + (s.hits || 0) * 2 + (r.userWon ? 8 : -4)), 10, 99);
      HKC.addStats(p.seasonStats, line, HK_CFG, p); HKC.addStats(HKPC.careerStats, line, HK_CFG, p);
      HKC.simWeek(HKPC.league); HKC.advanceWeek(HKPC.league); HKPC.week++;
      showScreen2('hub'); renderHkCareer(); toast('Game done — grade ' + line.grade); },
    onQuit:() => { showScreen2('hub'); renderHkCareer(); } });
};
})();

/* ================= Online play (2 players, room code) ================= */
(function(){
  const lobby = html => { showScreen2('setup'); $('#setupBody').innerHTML = `<div class="logo" style="margin-bottom:1rem"><h1 style="font-size:2rem">🌐 Play Online</h1><p>You vs a friend, live. Each of you controls one player on your team at a time.</p></div>${html}`; };
  let pending = null;
  window.hkOnline = function(){
    if(!window.GXYNet) return toast('Online is still loading. Try again in a second.');
    lobby(`<div class="hkcard hkf"><label>Host a game</label><p style="color:var(--dim);font-size:.85rem">Uses the teams, side and period length picked on the Play Now screen. You get a code to send your friend.</p>
        <button class="btn red big" onclick="hkHost()">🏠 Host game</button></div>
      <div class="hkcard hkf"><label>Join a game</label><input id="hkCode" maxlength="5" placeholder="Room code" style="text-transform:uppercase;font:800 1.3rem Inter;letter-spacing:.2em;text-align:center">
        <button class="btn red big" style="margin-top:.6rem" onclick="hkJoin()">🔗 Join</button><p id="hkErr" style="color:var(--red2,#ff4b52);min-height:1.2em"></p></div>
      <button class="btn ghost big" onclick="hkPlayNow()">← Back</button>`);
  };
  const cancel = () => { if(pending){ pending.cancel(); pending = null; } };
  window.hkHostCancel = () => { cancel(); hkOnline(); };
  window.hkHost = async function(){
    const t = window._pnTeams || []; const P = window.hkPNState(); if(P.home === P.away) return toast('Pick two different teams on Play Now first.');
    const home = t[P.home], away = t[P.away], meta = { home, away, len:P.len, guestSide:1 - P.side };
    lobby('<div class="hkcard" style="text-align:center"><p>Setting up the room…</p></div>');
    try{ pending = await GXYNet.host('hockey', meta); }catch(e){ return lobby(`<div class="hkcard"><p>Couldn't create a room: ${esc(e.message || e.code || e)}</p></div><button class="btn ghost big" onclick="hkOnline()">← Back</button>`); }
    lobby(`<div class="hkcard" style="text-align:center"><p style="color:var(--dim)">Send this code to your friend:</p><div style="font:900 3rem Anton,Inter;letter-spacing:.25em;color:var(--gold);margin:.4rem 0">${pending.code}</div>
      <p style="font-size:.9rem">${esc(away.abbr)} @ ${esc(home.abbr)} · you are <b>${P.side ? esc(away.abbr) : esc(home.abbr)}</b></p><p class="pulse" style="color:var(--dim)">Waiting for them to join…</p></div>
      <button class="btn ghost big" onclick="hkHostCancel()">Cancel</button>`);
    const me = pending; const conn = await me.connected; if(pending !== me) return conn.close(); pending = null;
    HKLive.start({ home, away, userSide:P.side, diff:'medium', perLen:P.len, label:'Online · GSN', net:conn, netRole:'host', onEnd:() => hkOnline(), onQuit:() => hkOnline() });
  };
  window.hkJoin = async function(){
    const c = $('#hkCode').value, err = $('#hkErr'); if(c.trim().length < 5) return err.textContent = 'Enter the 5-letter code.';
    err.textContent = 'Connecting…';
    try{ const j = await GXYNet.join(c, 'hockey'), m = j.meta, conn = await j.connected;
      HKLive.start({ home:m.home, away:m.away, userSide:m.guestSide, diff:'medium', perLen:m.len, label:'Online · GSN', net:conn, netRole:'guest', onEnd:() => hkOnline(), onQuit:() => hkOnline() });
    }catch(e){ err.textContent = e.message || 'Could not join.'; }
  };
})();
