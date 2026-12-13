/* GXY Arcade live event: The Nexus Collapse (Season 2 finale). Loaded on every page by gxy.js.
   Live moment: Dec 31 2026, 11:30 PM ET. Build-up glitches start 7 days before.
   Test any phase (Admin Console → Nexus Event): ?nexus=buildup | live | rescue | finale | replay | off
   Test runs keep their tally in this browser only and never grant the badge or titles. */
(function(){
  if(window.NX) return;
  const LIVE = Date.UTC(2027, 0, 1, 4, 30), BUILD = LIVE - 7 * 864e5, END = LIVE + 40 * 6e4, POST = LIVE + 14 * 864e5;
  const TARGET = 120;                                   // community rescues that seal the Nexus
  const ROOT = (window.GXY && GXY.ROOT) || '';
  const ss = sessionStorage, ls = localStorage;
  const q = new URLSearchParams(location.search).get('nexus');
  if(q){ if(q === 'off') ss.removeItem('nx_test'); else ss.setItem('nx_test', JSON.stringify({ mode:q, at:Date.now() + (q === 'live' ? 15000 : 0) }));
    history.replaceState(null, '', location.pathname + location.hash); }
  let T = null; try{ T = JSON.parse(ss.getItem('nx_test')); }catch(e){}
  const liveAt = () => T ? (T.mode === 'buildup' ? LIVE : T.at) : LIVE;
  function phase(){
    const n = Date.now();
    if(T) return T.mode === 'buildup' ? 'buildup' : T.mode === 'live' ? (n < T.at ? 'buildup' : 'live') : T.mode;
    if(n < BUILD) return '';
    if(n < LIVE) return 'buildup';
    if(n < END && !ls.getItem('nx_fin')) return 'live';
    return n < POST ? 'post' : '';
  }
  const css = s => { const e = document.createElement('style'); e.textContent = s; document.head.appendChild(e); return e; };
  const P = '#a855f7';

  /* ---------- build-up glitches inside games ---------- */
  const ph0 = phase();
  if(ph0 === 'buildup' || ph0 === 'live' || ph0 === 'rescue'){
    window.NX_GLITCH = 1;
    css(`@keyframes nxq{0%,86%,100%{text-shadow:none;filter:none}88%{text-shadow:3px 0 ${P},-3px 0 #22d3ee;filter:hue-rotate(40deg)}91%{text-shadow:-4px 1px ${P};transform:skewX(-6deg)}94%{text-shadow:2px -1px #22d3ee}}
.q{animation:nxq 2.7s infinite;position:relative}.q::after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,#a855f722 0 2px,transparent 2px 4px);animation:nxq 2.7s infinite;mix-blend-mode:screen}
.field-viz::after{content:'';position:absolute;inset:0;pointer-events:none;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 20' preserveAspectRatio='none'%3E%3Cpath d='M0 9 L14 12 L22 6 L35 11 L44 8 L52 14 L63 7 L74 12 L86 9 L100 11' fill='none' stroke='%23d8b4fe' stroke-width='1.2'/%3E%3C/svg%3E") center/100% 100%;filter:drop-shadow(0 0 4px ${P});animation:nxcr 1.6s infinite alternate}
@keyframes nxcr{to{opacity:.45}}@keyframes nxpk{0%,80%,100%{opacity:1}83%{opacity:0}86%{opacity:1;filter:drop-shadow(0 0 8px ${P})}90%{opacity:.1}}.puck{animation:nxpk 1.9s infinite}`);
  }
  /* admin menu: Ctrl+Shift+J (session only, same shortcut as Brand Clicker's) */
  addEventListener('keydown', e => {
    if(!(e.ctrlKey && e.shiftKey && e.code === 'KeyJ')) return;
    if(/brand-clicker/.test(location.pathname)) return;           // Brand Clicker keeps its own admin menu
    e.preventDefault(); let m = document.getElementById('nxAdm'); if(m){ m.remove(); return; }
    const home = /\/games\//.test(location.pathname) ? '../' : '', b = (u, l) => `<a href="${u}" style="display:block;margin:4px 0;padding:7px 10px;border-radius:8px;background:#3b0764;color:#fff;text-decoration:none;font-weight:700">${l}</a>`;
    m = document.createElement('div'); m.id = 'nxAdm';
    m.style.cssText = 'position:fixed;right:14px;top:14px;z-index:200;width:270px;background:#0b0418f2;border:1px solid #a855f7;border-radius:12px;padding:12px;color:#f3e8ff;font:600 13px Inter,Arial,sans-serif;box-shadow:0 10px 40px #000a';
    m.innerHTML = `<b style="font-size:15px">🛠 Admin · Nexus Event</b><div style="opacity:.7;margin:2px 0 6px">Test runs stay in this tab, no badge or tally. Now: ${phase() || 'off'}${T ? ' (test)' : ''}</div>`
      + b(home + 'index.html?nexus=buildup', '⏳ Build-up') + b(home + 'index.html?nexus=live', '💥 Live moment (15s)') + b(home + 'index.html?nexus=rescue', '🛟 Rescue')
      + b(home + 'index.html?nexus=finale', '✨ Finale + Season 3') + b(home + 'index.html?nexus=replay', '▶ Replay')
      + b(home + 'games/trivia.html?nexus=buildup', '🧠 Trivia glitch') + b(home + 'games/gxy-football.html?nexus=buildup', '🏈 YOUFL glitch') + b(home + 'games/gxy-hockey.html?nexus=buildup', '🏒 Hockey glitch')
      + b(location.pathname + '?nexus=off', '✖ End test mode');
    document.body.appendChild(m);
  });
  const lib = document.getElementById('library');
  window.NX = { phase, LIVE, TARGET };
  if(!lib) return;

  /* ---------- homepage ---------- */
  css(`#nxBar{position:sticky;top:0;z-index:60;display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap;padding:9px 14px;background:linear-gradient(90deg,#1e0b36,#3b0764,#1e0b36);border-bottom:1px solid ${P};font:700 14px Inter,sans-serif;color:#f3e8ff}
#nxBar b{font:900 18px "Arial Black",Arial;color:#fff;letter-spacing:.04em;font-variant-numeric:tabular-nums}#nxBar button{all:unset;cursor:pointer;background:${P};color:#fff;padding:6px 12px;border-radius:8px;font-weight:800}
@keyframes nxsh{0%,100%{transform:none}25%{transform:translate(-2px,1px) rotate(-1.5deg)}50%{transform:translate(2px,-1px) rotate(1deg)}75%{transform:translate(-1px,-2px) rotate(-.5deg)}}.nxsh{animation:nxsh .12s 5}
#nxO{position:fixed;inset:0;z-index:90;pointer-events:none;transition:background 1.2s}#nxO.dark{background:radial-gradient(circle at 50% 40%,#3b076488,#05010df2 70%)}
#nxCore{position:fixed;left:50%;top:40%;width:10px;height:10px;margin:-5px;border-radius:50%;background:radial-gradient(circle,#fff,${P} 35%,#3b0764 60%,transparent 70%);box-shadow:0 0 60px 20px #a855f799;transition:width 1.4s,height 1.4s,margin 1.4s;z-index:91}
#nxCore::before{content:'';position:absolute;inset:-30%;border-radius:50%;background:conic-gradient(from 0deg,transparent,#c084fc88,transparent 40%,#22d3ee55,transparent 70%);animation:nxspin 2s linear infinite}
@keyframes nxspin{to{transform:rotate(360deg)}}.nxorb{position:fixed;left:50%;top:40%;font-size:30px;z-index:92;animation:nxorbit var(--d) linear infinite}.nxorb img{width:38px;height:38px;object-fit:contain;filter:drop-shadow(0 0 6px ${P})}
@keyframes nxorbit{from{transform:rotate(0) translateX(var(--r)) rotate(0)}to{transform:rotate(360deg) translateX(var(--r)) rotate(-360deg)}}
#nxP{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,94vw);pointer-events:auto;z-index:95;background:#0b0418ee;border:1px solid ${P};border-radius:16px;padding:16px;color:#f3e8ff;font:600 14px Inter,sans-serif;box-shadow:0 0 50px #a855f766;text-align:center}
#nxP h2{margin:0 0 4px;font:900 22px "Arial Black",Arial;color:#fff}.nxbar{height:12px;border-radius:6px;background:#2e1065;overflow:hidden;margin:8px 0}.nxbar i{display:block;height:100%;background:linear-gradient(90deg,${P},#22d3ee);transition:width .6s}
.nxt{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}.nxt button{all:unset;cursor:pointer;background:#1e0b36;border:1px solid #6b21a8;border-radius:10px;padding:10px 4px;font-weight:800;font-size:12px}.nxt button span{display:block;font-size:26px}.nxt button.ok{opacity:.35;border-color:#22c55e}
.nxt button:not(.ok){animation:nxsh .4s infinite}.nxt button:hover{background:#3b0764}
.nxa{position:relative;height:230px;margin-top:10px;border-radius:12px;background:radial-gradient(circle,#2e1065,#0b0418);overflow:hidden;touch-action:none;user-select:none}.nxbtn{all:unset;cursor:pointer;display:inline-block;background:${P};color:#fff;padding:9px 16px;border-radius:9px;font-weight:800;margin:4px}
.nxbtn.g{background:#1e0b36;border:1px solid #6b21a8}.nxwarp{animation:nxw 1.2s infinite alternate}@keyframes nxw{to{transform:skew(-8deg,3deg) scale(1.05);filter:hue-rotate(60deg)}}
.nxtile{display:inline-flex;width:40px;height:44px;align-items:center;justify-content:center;margin:3px;background:#3b0764;border:1px solid ${P};border-radius:7px;font:900 22px Arial;color:#fff}
#nxP input{font:800 20px Arial;text-transform:uppercase;text-align:center;width:180px;padding:8px;border-radius:8px;border:1px solid ${P};background:#1e0b36;color:#fff}
@keyframes nxpop{0%{transform:scale(0) rotate(-30deg);filter:brightness(3)}100%{transform:none}}.nxback{animation:nxpop .6s ease-out}
#nxF{position:fixed;inset:0;z-index:99;background:#fff;opacity:0;pointer-events:none;transition:opacity .25s}`);
  const gameList = () => typeof GAMES !== 'undefined' ? GAMES : [];
  const take = (pred) => gameList().filter(pred).map(g => g.id);
  const used = new Set();
  const grp = (k, name, ic, ids) => { ids.forEach(i => used.add(i)); return { k, name, ic, ids }; };
  let G = null;
  function groups(){
    if(G) return G;
    G = [grp('trivia', 'GXY Trivia', '🧠', ['trivia']), grp('catch', 'YOUFL', '🏈', take(g => /football|youfl/.test(g.id))), grp('shoot', 'GXY Hockey', '🏒', ['gxy-hockey']),
      grp('word', 'Daily Word', '🔤', ['gxy-daily']), grp('price', 'Price Guess', '🏷️', ['price-guess']), grp('brands', "Brand Clicker", '🖱️', take(g => /brand-clicker/.test(g.id))),
      grp('tap', 'Tycoons', '🏢', take(g => g.c === 'Tycoon')), grp('dodge', 'Neon Siege', '👾', ['neon-siege'])];
    G.push(grp('tap', 'Everything else', '🕹️', take(g => !used.has(g.id))));
    return G;
  }

  /* tally: real = Firestore (trivia_rooms/nexus_s2/players/{uid}), test = this browser only */
  const mine = () => +(T ? ss.getItem('nx_tn') : ls.getItem('nx_n')) || 0;
  const saved = () => { try{ return JSON.parse((T ? ss : ls).getItem('nx_saved')) || []; }catch(e){ return []; } };
  let total = 0, top = [], fbP = null;
  function fb(){
    return fbP = fbP || (async () => {
      const v = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
      const A = await import(v + 'app.js'), Au = await import(v + 'auth.js'), F = await import(v + 'firestore.js');
      const app = A.getApps()[0] || A.initializeApp({ apiKey:"AIzaSyCN4mEtGMjSxdgsTlthhzX6FXIjxltJKHQ", authDomain:"gxyhockey.firebaseapp.com", projectId:"gxyhockey",
        storageBucket:"gxyhockey.firebasestorage.app", messagingSenderId:"474584991663", appId:"1:474584991663:web:b8986544418d6b85fa115a" });
      const auth = Au.getAuth(app); await auth.authStateReady(); if(!auth.currentUser) await Au.signInAnonymously(auth);
      return { F, db:F.getFirestore(app), uid:auth.currentUser.uid };
    })();
  }
  async function pull(){
    if(T){ total = mine(); return; }
    try{ const { F, db, uid } = await fb(); const s = await F.getDocs(F.collection(db, 'trivia_rooms', 'nexus_s2', 'players'));
      let t = 0; const all = []; s.forEach(d => { const n = +d.data().n || 0; t += n; all.push({ uid:d.id, n }); });
      total = Math.max(t, mine()); top = all.sort((a, b) => b.n - a.n).slice(0, 3).filter(x => x.n > 0).map(x => x.uid); NX.uid = uid; }catch(e){ total = Math.max(total, mine()); }
  }
  async function push(){
    if(T) return;
    try{ const { F, db, uid } = await fb(); await F.setDoc(F.doc(db, 'trivia_rooms', 'nexus_s2', 'players', uid), { n:mine(), name:(window.GXY ? GXY.profile().name : 'Player').slice(0, 24), t:Date.now() }); }catch(e){}
  }
  const goal = () => T ? groups().length : TARGET;
  const revealed = () => { const gs = groups(), s = saved(), step = goal() / gs.length; return gs.filter((g, i) => s.includes(g.name) || total >= step * (i + 1)); };

  /* hide lost games on the shelf (CSS survives re-renders) */
  const hideCss = css('');
  function shelf(on){
    if(!on){ hideCss.textContent = ''; return; }
    const back = new Set(revealed().flatMap(g => g.ids));
    hideCss.textContent = gameList().filter(g => !back.has(g.id)).map(g => `[data-open="${g.id}"]`).join(',') + '{visibility:hidden!important}';
  }
  let lastBack = new Set();
  function popBack(){ const now = new Set(revealed().flatMap(g => g.ids));
    now.forEach(id => { if(!lastBack.has(id)) document.querySelectorAll(`[data-open="${id}"]`).forEach(e => { e.classList.remove('nxback'); void e.offsetWidth; e.classList.add('nxback'); }); });
    lastBack = now; }

  /* ---------- build-up: countdown + trembling covers ---------- */
  let bar = null;
  function countdown(){
    if(!bar){ bar = document.createElement('div'); bar.id = 'nxBar'; document.body.prepend(bar); }
    const ph = phase();
    if(ph === 'buildup'){
      let s = Math.max(0, Math.floor((liveAt() - Date.now()) / 1000));
      const d = Math.floor(s / 86400); s %= 86400; const h = Math.floor(s / 3600); s %= 3600;
      bar.innerHTML = `🌀 THE NEXUS IS UNSTABLE · Season 2 finale in <b>${d ? d + 'd ' : ''}${String(h).padStart(2, '0')}:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}</b> · Dec 31, 11:30 PM ET${T ? ' · <i>TEST</i>' : ''}`;
      if(Math.random() < .5){ const c = [...lib.querySelectorAll('[data-open]')]; for(let i = 0; i < 3 && c.length; i++){ const e = c[Math.floor(Math.random() * c.length)]; e.classList.remove('nxsh'); void e.offsetWidth; e.classList.add('nxsh'); } }
    } else if(ph === 'post'){
      bar.innerHTML = `🌀 The Nexus Collapse is over · Season 3 has begun <button id="nxRep">▶ Watch the replay</button>`;
      document.getElementById('nxRep').onclick = () => { T = { mode:'replay', at:Date.now() }; ss.setItem('nx_test', JSON.stringify(T)); ss.removeItem('nx_saved'); ss.removeItem('nx_tn'); collapse(); };
      return;
    } else { bar.remove(); bar = null; return; }
  }

  /* ---------- the live moment ---------- */
  let O, core, panel, running = false;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function collapse(skipAnim){
    if(running) return; running = true;
    if(bar){ bar.remove(); bar = null; }
    O = document.createElement('div'); O.id = 'nxO'; document.body.appendChild(O);
    core = document.createElement('div'); core.id = 'nxCore'; O.appendChild(core);
    const grow = s => { core.style.width = core.style.height = s + 'px'; core.style.margin = -s / 2 + 'px'; };
    const cx = innerWidth / 2, cy = innerHeight * .4;
    if(!skipAnim){
      await wait(50); grow(120); await wait(1200);
      const els = [...document.querySelectorAll('[data-open]')].filter(e => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width; }).slice(0, 40);
      els.forEach((e, i) => {
        const r = e.getBoundingClientRect(), c = e.cloneNode(true);
        Object.assign(c.style, { position:'fixed', left:r.left + 'px', top:r.top + 'px', width:r.width + 'px', height:r.height + 'px', margin:0, zIndex:93, pointerEvents:'none' });
        O.appendChild(c); e.style.visibility = 'hidden';
        const dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy, r0 = Math.hypot(dx, dy), a0 = Math.atan2(dy, dx), kf = [];
        for(let k = 0; k <= 8; k++){ const f = k / 8, rr = r0 * (1 - f) ** 1.4, a = a0 + f * 4;
          kf.push({ transform:`translate(${cx + rr * Math.cos(a) - r.left - r.width / 2}px,${cy + rr * Math.sin(a) - r.top - r.height / 2}px) rotate(${f * 540}deg) scale(${1 - f * .97})`, opacity:k === 8 ? 0 : 1 }); }
        c.animate([{ transform:'none' }, { transform:'translate(3px,-2px) rotate(2deg)' }, { transform:'translate(-3px,2px) rotate(-2deg)' }, { transform:'none' }], { duration:200, iterations:3 });
        setTimeout(() => c.animate(kf, { duration:1800, easing:'cubic-bezier(.5,0,.9,.6)', fill:'forwards' }).onfinish = () => c.remove(), 500 + i * 70);
      });
      [...document.querySelectorAll('[data-open]')].forEach(e => e.style.visibility = 'hidden');
      await wait(900); grow(190);
    } else grow(160);
    const logos = ['nike', 'google', 'cocacola', 'nintendoswitch'].map(n => `<img src="${ROOT}games/bc27/logos/${n}.svg" alt="">`);
    ['🏈', '🏒', '🃏', '🏷️', '🔤', ...logos].forEach((x, i) => { const o = document.createElement('div'); o.className = 'nxorb'; o.innerHTML = x;
      o.style.cssText = `--r:${110 + (i % 3) * 38}px;--d:${3 + (i % 4)}s;animation-delay:-${i * .7}s`; O.appendChild(o); });
    await wait(skipAnim ? 100 : 2800);
    [...document.querySelectorAll('[data-open]')].forEach(e => e.style.visibility = '');
    document.body.classList.add('nx-on'); shelf(true); lastBack = new Set(revealed().flatMap(g => g.ids));
    O.classList.add('dark');
    if(T && T.mode === 'finale') return finale();
    rescue();
  }

  /* ---------- rescue ---------- */
  async function rescue(){
    panel = document.createElement('div'); panel.id = 'nxP'; O.appendChild(panel);
    core.style.top = '16%';
    O.querySelectorAll('.nxorb').forEach(o => o.style.top = '16%');
    const draw = () => {
      const s = saved(), g = goal();
      panel.innerHTML = `<h2>🌀 The Nexus took the arcade</h2><div>Pick a game and pull it back out. Every rescue counts for everyone.</div>
        <div class="nxbar"><i style="width:${Math.min(100, total / g * 100)}%"></i></div><div><b>${total}</b> / ${g} community rescues · you: ${mine()}${T ? ' · <i>TEST (nothing saved)</i>' : ''}</div>
        <div class="nxt">${groups().map((x, i) => `<button data-i="${i}" class="${s.includes(x.name) ? 'ok' : ''}"><span>${x.ic}</span>${x.name}</button>`).join('')}</div>`;
      panel.querySelectorAll('[data-i]').forEach(b => b.onclick = () => play(groups()[+b.dataset.i]));
    };
    NX._draw = draw;
    const tick = async () => { if(!running) return; if(!panel.querySelector('.nxa')){ await pull(); draw(); } shelf(true); popBack();
      if(total >= goal() || (!T && Date.now() >= END)) return finale(); setTimeout(tick, T ? 1000 : 5000); };
    await pull(); draw(); tick();
  }
  async function play(g){
    const ok = await CH[g.k](panel);
    if(ok){
      const k = T ? 'nx_tn' : 'nx_n'; (T ? ss : ls).setItem(k, mine() + 1);
      const s = saved(); if(!s.includes(g.name)){ s.push(g.name); (T ? ss : ls).setItem('nx_saved', JSON.stringify(s)); }
      if(window.GXY && !T) GXY.addXP(25, 'Nexus rescue: ' + g.name);
      await push(); await pull();
    }
    NX._draw(); shelf(true); popBack();
    if(ok){ const m = document.createElement('div'); m.style.cssText = 'margin-top:8px;color:#86efac;font-weight:800'; m.textContent = `✅ ${g.name} pulled free!`; panel.appendChild(m); }
    if(total >= goal()) finale();
  }

  /* ---------- mini-challenges: each resolves true (rescued) or false ---------- */
  const shuf = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
  const R = (a, b) => a + Math.random() * (b - a);
  function stage(p, title, html){
    p.innerHTML = `<h2>${title}</h2><div class="nxa">${html || ''}</div><div id="nxMsg" style="margin-top:8px;min-height:20px"></div>`;
    return p.querySelector('.nxa');
  }
  const done = (res, a, ok, msg) => { a.querySelectorAll('*').forEach(e => e.onclick = e.onpointerdown = null); document.getElementById('nxMsg').textContent = msg || (ok ? 'Rescued!' : 'The Nexus held on. Try again!'); setTimeout(() => res(ok), 900); };
  const QS = [['What planet is known as the Red Planet?', ['Mars', 'Venus', 'Jupiter', 'Mercury']], ['How many players does a hockey team have on the ice (with the goalie)?', ['6', '5', '7', '11']],
    ['How many points is a touchdown worth?', ['6', '7', '3', '2']], ['What is H2O?', ['Water', 'Salt', 'Hydrogen gas', 'Oxygen']], ['How many minutes are in a day?', ['1,440', '1,240', '1,600', '960']],
    ['Which ocean is the largest?', ['Pacific', 'Atlantic', 'Indian', 'Arctic']], ['What color do you get mixing blue and yellow?', ['Green', 'Purple', 'Orange', 'Brown']], ['How many sides does a hexagon have?', ['6', '8', '5', '7']]];
  const CH = {
    trivia:p => new Promise(res => { const [qq, ans] = QS[Math.floor(Math.random() * QS.length)];
      const a = stage(p, '🧠 Answer before it dissolves', `<div id="nxQ" style="padding:18px 12px;font:800 18px Inter;transition:filter 8s linear,opacity 8s linear">${qq}</div><div>${shuf(ans).map(x => `<button class="nxbtn g">${x}</button>`).join('')}</div>`);
      requestAnimationFrame(() => { const e = a.querySelector('#nxQ'); e.style.filter = 'blur(6px)'; e.style.opacity = '.1'; });
      const to = setTimeout(() => done(res, a, false, 'It dissolved into the Nexus!'), 8000);
      a.querySelectorAll('button').forEach(b => b.onclick = () => { clearTimeout(to); done(res, a, b.textContent === ans[0]); }); }),
    catch:p => new Promise(res => { const a = stage(p, '🏈 Catch the pass flying out of the swirl'); let tries = 3;
      const fly = () => { const b = document.createElement('div'); b.textContent = '🏈'; b.style.cssText = 'position:absolute;font-size:40px;cursor:pointer;left:0;top:0'; a.appendChild(b);
        const W = a.clientWidth, y0 = R(40, 180), y1 = R(40, 180), dir = Math.random() < .5;
        const an = b.animate([{ transform:`translate(${dir ? -50 : W}px,${y0}px) rotate(0)` }, { transform:`translate(${W / 2 - 20}px,${R(-10, 40)}px) rotate(300deg)` }, { transform:`translate(${dir ? W : -50}px,${y1}px) rotate(600deg)` }], { duration:1500 - (3 - tries) * 150 });
        b.onpointerdown = () => { an.cancel(); b.remove(); done(res, a, true, 'Caught it! YOUFL is free!'); };
        an.onfinish = () => { b.remove(); if(--tries > 0){ document.getElementById('nxMsg').textContent = `Missed! ${tries} left`; fly(); } else done(res, a, false); }; };
      setTimeout(fly, 500); }),
    shoot:p => new Promise(res => { const a = stage(p, '🏒 Shoot the puck back through the rift', `<div style="position:absolute;top:30px;bottom:30px;width:54px;border-radius:30px;background:radial-gradient(#fff,${P} 40%,#3b0764);box-shadow:0 0 30px ${P}" id="nxRift"></div><div id="nxPk" style="position:absolute;bottom:30px;font-size:34px">🏒</div><div style="position:absolute;bottom:6px;width:100%;font-size:12px">Click or press Space when the stick lines up with the rift</div>`);
      const W = a.clientWidth, rx = R(40, W - 94), rift = a.querySelector('#nxRift'), pk = a.querySelector('#nxPk'); rift.style.left = rx + 'px'; let x = 0, t0 = performance.now(), live = true, shots = 3;
      const loop = t => { if(!live) return; x = (W - 40) / 2 * (1 + Math.sin((t - t0) / 380)); pk.style.left = x + 'px'; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
      const shoot = () => { if(!live) return; const hit = Math.abs(x + 20 - (rx + 27)) < 30;
        if(hit || --shots <= 0){ live = false; removeEventListener('keydown', key); done(res, a, hit, hit ? 'Through the rift! GXY Hockey is free!' : null); } else document.getElementById('nxMsg').textContent = `Wide! ${shots} shots left`; };
      const key = e => { if(e.code === 'Space'){ e.preventDefault(); shoot(); } }; addEventListener('keydown', key); a.onpointerdown = shoot; }),
    word:p => new Promise(res => { const w = ['GALAXY', 'ARCADE', 'PORTAL', 'RESCUE', 'SEASON', 'TYCOON', 'HOCKEY', 'PLANET', 'COSMIC', 'PUZZLE'][Math.floor(Math.random() * 10)];
      let sc = w; while(sc === w) sc = shuf([...w]).join('');
      const a = stage(p, '🔤 Unscramble the Nexus letters', `<div style="padding-top:26px">${[...sc].map(c => `<span class="nxtile nxwarp">${c}</span>`).join('')}</div><div style="margin-top:20px"><input id="nxW" maxlength="8" autocomplete="off"> <button class="nxbtn" id="nxWb">Free it</button></div><div id="nxWt" style="margin-top:10px;font-size:12px"></div>`);
      const inp = a.querySelector('#nxW'); inp.focus(); let left = 20; const iv = setInterval(() => { a.querySelector('#nxWt').textContent = left + 's'; if(--left < 0){ clearInterval(iv); done(res, a, false, `It was ${w}. Try again!`); } }, 1000);
      const go = () => { if(inp.value.toUpperCase().trim() === w){ clearInterval(iv); done(res, a, true, 'Word restored! Daily Word is free!'); } else { inp.value = ''; document.getElementById('nxMsg').textContent = 'Not it, keep trying'; } };
      a.querySelector('#nxWb').onclick = go; inp.onkeydown = e => { if(e.key === 'Enter') go(); }; }),
    price:p => new Promise(res => { const [ic, nm, pr] = [['🥛', 'A gallon of milk', 3.99], ['🍕', 'A large pizza', 14.99], ['🎧', 'Wireless headphones', 79.99], ['⚽', 'A soccer ball', 24.99], ['🔋', 'A 4-pack of AA batteries', 6.49], ['🍫', 'A chocolate bar', 1.79], ['🧸', 'A teddy bear', 19.99]][Math.floor(Math.random() * 7)];
      const opts = shuf([pr, +(pr * .4).toFixed(2), +(pr * 2.6).toFixed(2)]);
      const a = stage(p, '🏷️ Guess the price of the warped item', `<div class="nxwarp" style="font-size:70px;padding-top:12px">${ic}</div><div style="font-weight:800;margin-bottom:10px">${nm}</div>${opts.map(o => `<button class="nxbtn g" data-v="${o}">$${o.toFixed(2)}</button>`).join('')}`);
      a.querySelectorAll('button').forEach(b => b.onclick = () => done(res, a, +b.dataset.v === pr, +b.dataset.v === pr ? 'Price Guess is free!' : `It was $${pr.toFixed(2)}. Try again!`)); }),
    brands:p => new Promise(res => { const ns = shuf(['nike', 'google', 'cocacola', 'discord', 'ebay', 'ford', 'ikea', 'kfc', 'nasa', 'nintendoswitch', 'adidas', 'duolingo']).slice(0, 6);
      const a = stage(p, '🖱️ Tap your brands free', ns.map(n => `<button data-n style="all:unset;cursor:pointer;position:absolute;width:62px;height:62px;border-radius:50%;background:#ffffffee;box-shadow:0 0 0 4px ${P},0 0 22px ${P};display:flex;align-items:center;justify-content:center"><img src="${ROOT}games/bc27/logos/${n}.svg" alt="" style="width:42px;height:42px;object-fit:contain"></button>`).join(''));
      const W = a.clientWidth; let left = ns.length;
      a.querySelectorAll('[data-n]').forEach(b => { b.style.left = R(6, W - 70) + 'px'; b.style.top = R(6, 160) + 'px';
        b.animate([{ transform:'translate(0,0)' }, { transform:`translate(${R(-40, 40)}px,${R(-30, 30)}px)` }], { duration:R(700, 1200), iterations:Infinity, direction:'alternate' });
        b.onpointerdown = () => { b.remove(); if(--left === 0){ clearTimeout(to); done(res, a, true, 'All brands freed! Brand Clicker is back!'); } }; });
      const to = setTimeout(() => done(res, a, false), 7000); }),
    tap:p => new Promise(res => { const a = stage(p, '⚡ Tap the Nexus sparks before they fade'); let n = 0, need = 8, live = true;
      const spawn = () => { if(!live) return; const o = document.createElement('div'); o.style.cssText = `position:absolute;width:46px;height:46px;border-radius:50%;cursor:pointer;background:radial-gradient(#fff,${P} 45%,transparent 70%);left:${R(5, a.clientWidth - 50)}px;top:${R(5, 180)}px`;
        a.appendChild(o); o.onpointerdown = () => { o.remove(); document.getElementById('nxMsg').textContent = `${++n} / ${need}`; if(n >= need){ live = false; clearTimeout(to); done(res, a, true, 'Sparks cleared! They are free!'); } else spawn(); }; };
      spawn(); const to = setTimeout(() => { live = false; done(res, a, false); }, 9000); }),
    dodge:p => new Promise(res => { const a = stage(p, '👾 Dodge the Nexus shards for 6 seconds', `<div id="nxShip" style="position:absolute;bottom:8px;font-size:28px;left:50%">🚀</div>`);
      const ship = a.querySelector('#nxShip'), W = a.clientWidth, H = a.clientHeight; let sx = W / 2, sh = [], t0 = performance.now(), last = t0, live = true;
      a.onpointermove = e => { sx = Math.max(14, Math.min(W - 14, e.clientX - a.getBoundingClientRect().left)); };
      const keys = {}; const kd = e => keys[e.key] = e.type === 'keydown'; addEventListener('keydown', kd); addEventListener('keyup', kd);
      const loop = t => { if(!live) return; const dt = (t - last) / 1000; last = t;
        if(keys.ArrowLeft || keys.a) sx -= 320 * dt; if(keys.ArrowRight || keys.d) sx += 320 * dt; sx = Math.max(14, Math.min(W - 14, sx)); ship.style.left = sx - 14 + 'px';
        if(Math.random() < dt * 7){ const e = document.createElement('div'); e.style.cssText = `position:absolute;width:12px;height:22px;border-radius:4px;background:${P};box-shadow:0 0 10px ${P}`; a.appendChild(e); sh.push({ e, x:R(6, W - 6), y:-20, v:R(150, 260) }); }
        for(const s of sh){ s.y += s.v * dt; s.e.style.transform = `translate(${s.x - 6}px,${s.y}px)`; if(s.y > H - 44 && s.y < H - 6 && Math.abs(s.x - sx) < 18) return end(false); }
        sh = sh.filter(s => s.y < H || (s.e.remove(), false));
        if(t - t0 > 6000) return end(true); requestAnimationFrame(loop); };
      const end = ok => { live = false; removeEventListener('keydown', kd); removeEventListener('keyup', kd); done(res, a, ok, ok ? 'You made it through! Neon Siege is free!' : 'Hit by a shard! Try again'); };
      requestAnimationFrame(loop); })
  };

  /* ---------- finale ---------- */
  let fin = false;
  async function finale(){
    if(fin) return; fin = true; running = false;
    if(panel) panel.remove();
    document.body.classList.remove('nx-on'); shelf(false);
    if(!core){ return collapse(true).then(() => {}); }
    core.style.top = '40%'; O.querySelectorAll('.nxorb').forEach(o => { o.style.top = '40%'; o.style.transition = 'opacity 1.5s'; o.style.opacity = '0'; });
    const grow = s => { core.style.width = core.style.height = s + 'px'; core.style.margin = -s / 2 + 'px'; };
    grow(320); await wait(1500); grow(4); await wait(1500);
    const F = document.createElement('div'); F.id = 'nxF'; document.body.appendChild(F); F.style.opacity = '1'; await wait(300);
    core.remove(); O.querySelectorAll('.nxorb').forEach(o => o.remove());
    document.querySelectorAll('[data-open]').forEach(e => { e.classList.remove('nxback'); void e.offsetWidth; e.classList.add('nxback'); });
    F.style.transition = 'opacity 1.6s'; F.style.opacity = '0'; setTimeout(() => F.remove(), 1700);
    let award = '';
    if(!T && mine() > 0 && window.GXY){
      await pull(); GXY.grant('frame-nexus'); GXY.grant('title-nexus-there'); award = '🏅 You earned the <b>I Was There</b> title and the <b>Nexus</b> frame.';
      if(NX.uid && top.includes(NX.uid)){ GXY.grant('title-nexus-hero'); award += '<br>🌟 Top 3 rescuer: <b>Nexus Hero</b> title unlocked!'; }
    } else award = T ? '<i>Test run: no badge or titles were saved.</i>' : 'Join the next live event to earn the I Was There badge.';
    if(!T) ls.setItem('nx_fin', '1');
    O.classList.remove('dark'); O.style.pointerEvents = 'auto'; O.style.background = '#05010dcc';
    O.innerHTML = `<div id="nxP" style="animation:nxpop .7s ease-out"><div style="color:#c084fc;font:900 13px Arial;letter-spacing:.3em">THE NEXUS IS SEALED</div>
      <h2 style="font-size:46px;margin:8px 0;background:linear-gradient(90deg,#c084fc,#22d3ee);-webkit-background-clip:text;color:transparent">SEASON 3</h2>
      <div style="margin-bottom:10px">Every game made it home, but the Nexus left its mark:</div>
      <div style="text-align:left;display:inline-block;line-height:1.8">🧠 A purple Nexus Trivia set<br>🏈 A Nexus-colored YOUFL uniform<br>🏒 A glowing Nexus hockey rink<br>🖱️ Nexus editions in Brand Clicker</div>
      <div style="margin:12px 0">${award}</div><button class="nxbtn" id="nxDone">Back to the arcade</button></div>`;
    document.getElementById('nxDone').onclick = () => { O.remove(); O = core = panel = null; fin = false; if(T){ ss.removeItem('nx_test'); ss.removeItem('nx_saved'); ss.removeItem('nx_tn'); T = null; } countdown(); };
  }

  /* ---------- scheduler ---------- */
  NX.test = m => { location.search = '?nexus=' + m; };
  const start = () => {
    const ph = phase();
    if(ph === 'live' || ph === 'rescue' || ph === 'replay'){ (ph === 'live' || ph === 'replay' ? pull() : Promise.resolve()).then(() => (!T && total >= TARGET) ? (ls.setItem('nx_fin', '1'), countdown()) : collapse(ph === 'rescue')); return; }
    if(ph === 'finale'){ total = goal(); collapse(true); return; }
    countdown(); if(ph === 'buildup') { const iv = setInterval(() => { if(phase() !== 'buildup'){ clearInterval(iv); start(); } else countdown(); }, 1000); }
  };
  if(document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else setTimeout(start, 0);
})();
