// Back in the 2000s: The Game — production polish (2003 console style, all original art and sound).
// Cards that slam in with a sting, a MISSION PASSED stamp with counted-up stats, textured dialogue panels,
// a title-screen flyover of town, loading tips, menu sounds, a car-entry wipe, HUD pops, area ambience and a credits roll.
import * as E from './engine.js';
const { G, P } = E; const $ = id => document.getElementById(id);

/* ---------- sound: tiny synth so every UI move has a voice ---------- */
let AC = null; const ac = () => AC || (AC = new (window.AudioContext || window.webkitAudioContext)());
function tone(f, t0, len, type = 'square', vol = .05, f2){ try{ const a = ac(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0; o.type = type; o.frequency.setValueAtTime(f, t); if(f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(a.destination); o.start(t); o.stop(t + len + .02); }catch(e){} }
function noise(len, vol = .08, hp = 800, t0 = 0){ try{ const a = ac(), b = a.createBuffer(1, a.sampleRate * len, a.sampleRate), d = b.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol; s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + t0); }catch(e){} }
const SND = {
  move: () => tone(880, 0, .05, 'square', .025),
  pick: () => { tone(660, 0, .06, 'square', .04); tone(990, .05, .09, 'square', .04); },
  whoosh: () => noise(.35, .06, 1800),
  sting: () => { noise(.25, .05, 2500); [196, 247, 294].forEach(f => tone(f, .02, .7, 'sawtooth', .025)); tone(98, 0, .5, 'triangle', .08, 60); },
  stamp: () => { tone(70, 0, .3, 'sine', .25, 40); noise(.15, .12, 200); },
  tick: () => tone(1400, 0, .03, 'square', .02),
  wipe: () => noise(.28, .05, 3000),
};
G.uiSnd = SND;

/* ---------- look ---------- */
const css = document.createElement('style'); css.textContent = `
@keyframes pSlamL{0%{transform:translateX(-120vw) skewX(-12deg)}70%{transform:translateX(2vw) skewX(-12deg)}100%{transform:translateX(0) skewX(-12deg)}}
@keyframes pSlamR{0%{transform:translateX(120vw)}75%{transform:translateX(-1vw)}100%{transform:translateX(0)}}
@keyframes pOut{to{transform:translateX(120vw) skewX(-12deg);opacity:0}}
@keyframes pStamp{0%{transform:scale(3) rotate(-14deg);opacity:0}60%{transform:scale(.92) rotate(-6deg);opacity:1}100%{transform:scale(1) rotate(-6deg)}}
@keyframes pShine{0%{background-position:-200% 0}100%{background-position:200% 0}}
@keyframes pPop{0%{transform:scale(1)}40%{transform:scale(1.25)}100%{transform:scale(1)}}
@keyframes pBlink{50%{opacity:0}}
#card.pc{background:radial-gradient(ellipse at center,#0008 0,#0000 70%);gap:0}
#card.pc .pband{position:relative;padding:18px 70px 20px 60px;background:repeating-linear-gradient(0deg,#0000 0 2px,#ffffff08 2px 3px),linear-gradient(180deg,#232a3a,#0c0f18);border-top:3px solid #ffd23f;border-bottom:3px solid #ffd23f;box-shadow:0 10px 40px #000c;transform:skewX(-12deg);animation:pSlamL .55s cubic-bezier(.2,.9,.3,1)}
#card.pc.out .pband{animation:pOut .35s ease-in forwards}
#card.pc .pband > *{display:block;transform:skewX(12deg)}
#card.pc .pnum{font:italic 900 13px 'Arial Black',Arial;letter-spacing:6px;color:#9fb4d8;margin-bottom:6px;text-shadow:none}
#card.pc b{font:italic 900 clamp(30px,5vw,64px) 'Arial Black',Impact,sans-serif;color:#fff;-webkit-text-stroke:2px #000;text-shadow:4px 4px 0 #000;background:linear-gradient(100deg,#fff 40%,#ffe9a0 50%,#fff 60%) 0 0/300% 100%;-webkit-background-clip:text;-webkit-text-fill-color:transparent;animation:pShine 1.6s .4s linear}
#card.pc span{font:italic 700 clamp(12px,1.5vw,17px) Arial,sans-serif;color:#ffd23f;letter-spacing:2px;margin-top:8px}
#card.pc .pline{height:3px;width:0;background:#ffd23f;margin-top:10px;transition:width .6s .2s}#card.pc.in .pline{width:100%}
#banner.pb{top:22%}#banner.pb b{display:inline-block;font:italic 900 clamp(40px,7vw,92px) 'Arial Black',Impact,sans-serif;color:#ffd23f;-webkit-text-stroke:3px #000;text-shadow:6px 6px 0 #000,0 0 40px #ffb000aa;animation:pStamp .5s cubic-bezier(.2,1.4,.4,1) both}
#banner.pb.fail b{color:#ff4040;text-shadow:6px 6px 0 #000,0 0 40px #f00a}
#banner.pb span{display:block;margin-top:12px;font:italic 900 clamp(13px,1.6vw,19px) 'Arial Black',Arial;color:#fff;-webkit-text-stroke:1px #000;text-shadow:2px 2px 0 #000}
#banner.pb .pstats{display:inline-block;margin-top:14px;padding:10px 26px;background:linear-gradient(180deg,#1c2436ee,#0a0d16ee);border:2px solid #ffd23f;border-radius:6px;font:italic 900 15px 'Arial Black',Arial;color:#fff;text-align:left;min-width:280px;text-shadow:2px 2px 0 #000}
#banner.pb .pstats div{display:flex;justify-content:space-between;gap:30px;padding:3px 0;animation:pSlamR .35s both}
#banner.pb .pstats i{font-style:normal;color:#ffd23f}
#dlg{background:repeating-linear-gradient(0deg,#0000 0 2px,#0000000a 2px 3px),linear-gradient(180deg,#fdfdfd,#e4e8f0) !important;border-color:#1c2232 !important;box-shadow:inset 0 0 0 3px #aeb8d0,0 8px 0 #0007,0 18px 40px #0009 !important}
#dlg .who{background:linear-gradient(180deg,#ffe27a,#f2b820) !important;font:italic 900 13px 'Arial Black',Arial !important;letter-spacing:1px;transform:skewX(-8deg)}
#dlg .arrow{color:#c8202a}
#dlg.thought{background:linear-gradient(180deg,#eef3ff,#d8e2fa) !important}
.ppop{animation:pPop .35s}
#pWipe{position:fixed;inset:0;z-index:40;pointer-events:none;background:linear-gradient(100deg,#0000 0,#000 30%,#000 70%,#0000 100%);transform:translateX(-140%)}
#pWipe.go{transition:transform .5s cubic-bezier(.6,0,.4,1);transform:translateX(140%)}
#pLoad{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;justify-content:flex-end;padding:0 6vw 7vh;background:radial-gradient(ellipse at 70% 30%,#3a4a7a,#0a0d18 70%);color:#fff;font-family:'Arial Black',Arial;font-style:italic;transition:opacity .6s}
#pLoad h2{font-size:clamp(30px,5vw,64px);margin:0;color:#ffd23f;-webkit-text-stroke:2px #000;text-shadow:5px 5px 0 #000}
#pLoad .tip{max-width:720px;margin:18px 0 26px;font:italic 700 clamp(13px,1.5vw,18px) Arial;line-height:1.5;background:#0008;border-left:5px solid #ffd23f;padding:12px 16px}
#pLoad .bar{height:10px;width:min(520px,80vw);border:2px solid #fff;border-radius:6px;overflow:hidden}#pLoad .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd23f,#ff8a00);transition:width .4s}
#pLoad .ld{margin-top:8px;font-size:12px;letter-spacing:4px;animation:pBlink 1s steps(2) infinite}
#pCred{position:fixed;inset:0;z-index:80;background:#000;overflow:hidden;display:none;cursor:pointer}
#pCred .roll{position:absolute;left:0;right:0;text-align:center;color:#fff;font:italic 900 18px 'Arial Black',Arial;line-height:1.9;top:100%}
#pCred h3{color:#ffd23f;font-size:14px;letter-spacing:5px;margin:46px 0 4px}#pCred .big{font-size:44px;color:#ffd23f;-webkit-text-stroke:2px #000;line-height:1.1}
#title.pfly{background:linear-gradient(90deg,#000d 0,#0008 40%,#0000 75%) !important}`;
document.head.appendChild(css);

/* ---------- cards: watch #card / #banner and dress them up ---------- */
let mStart = performance.now(), crashes0 = 0;
const card = $('card'), banner = $('banner');
new MutationObserver(() => {
  if(card.style.display !== 'flex' || card.dataset.p === card.innerHTML) return;
  const b = card.querySelector('b'), s = card.querySelector('span'); if(!b) return;
  const big = b.innerHTML, small = s ? s.innerHTML : '', isPlace = /\|/.test(big);
  const id = G.mission || '', lab = isPlace ? 'LOCATION' : /^M\d/.test(id) ? 'MISSION ' + id.slice(1) : /^S\d/.test(id) ? 'SIDE STORY ' + id.slice(1) : 'BELLEVILLE · 2003';
  card.className = 'pc'; card.innerHTML = `<div class="pband"><i class="pnum">${lab}</i><b>${big}</b>${small ? `<span>${small}</span>` : ''}<i class="pline"></i></div>`;
  card.dataset.p = card.innerHTML; requestAnimationFrame(() => card.classList.add('in')); SND.whoosh(); setTimeout(SND.sting, 120);
  mStart = performance.now(); crashes0 = (G.stats2k && G.stats2k.S.crashes) || 0;
}).observe(card, { attributes:true, attributeFilter:['style'] });
new MutationObserver(() => {
  if(banner.style.display !== 'block' || banner.dataset.p === banner.innerHTML) return;
  const fail = banner.classList.contains('fail'), b = banner.querySelector('b'), s = banner.querySelector('span'); if(!b) return;
  let stats = '';
  if(!fail){ const secs = Math.round((performance.now() - mStart) / 1000), cr = ((G.stats2k && G.stats2k.S.crashes) || 0) - crashes0;
    const rows = [['TIME', `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`], ['CRASHES', cr], ['STYLE', cr ? 'ROUGH' : 'CLEAN ★']];
    stats = `<div class="pstats">${rows.map((r, i) => `<div style="animation-delay:${.5 + i * .25}s"><span>${r[0]}</span><i>${r[1]}</i></div>`).join('')}</div>`;
    rows.forEach((_, i) => setTimeout(SND.tick, 500 + i * 250)); }
  banner.className = 'pb' + (fail ? ' fail' : ''); banner.innerHTML = `<b>${b.innerHTML}</b>${s && s.innerHTML ? `<span>${s.innerHTML}</span>` : ''}${stats}`; banner.dataset.p = banner.innerHTML; SND.stamp();
}).observe(banner, { attributes:true, attributeFilter:['style'] });

/* ---------- loading screen with tips ---------- */
const TIPS = ['Blockbuster wants that tape back by noon tomorrow. Be kind, rewind.', 'Lost mix CDs are hiding on sidewalks all over town. Check STATS · 100% in the pause menu.', 'Yellow speed-trap cameras sit on the long roads. Floor it past them.', 'St. Clair Square is up Route 159 in Fairview Heights, just south of I-64.', 'Your progress saves automatically. Watch for the memory card icon.', 'Rain makes the streets slick and shiny. Brake early.', 'Press the pause button any time to check the map, stats and settings.', 'The Skyview Drive-In shows movies on Friday, Saturday and Sunday nights.'];
{ const L = document.createElement('div'); L.id = 'pLoad'; L.innerHTML = `<h2>BACK IN THE 2000s</h2><div class="tip">💡 ${TIPS[Math.floor(Math.random() * TIPS.length)]}</div><div class="bar"><i></i></div><div class="ld">LOADING</div>`; document.body.appendChild(L);
  const bar = L.querySelector('.bar i'); let k = 0; const iv = setInterval(() => { k++; bar.style.width = Math.min(100, G.t > 2 ? 100 : 20 + k * 8) + '%'; if(G.t > 2 || k > 40){ clearInterval(iv); bar.style.width = '100%'; setTimeout(() => { L.style.opacity = 0; setTimeout(() => L.remove(), 650); }, 350); } }, 250); }

/* ---------- title screen: slow flyover of town behind the logo ---------- */
const SHOTS = [[-426, 252, 'PUBLIC SQUARE'], [1238, 323, 'ST. CLAIR SQUARE'], [401, 481, 'SKYVIEW DRIVE-IN'], [0, 0, 'HOME']];
let ft = 0;
const T0 = G.ticks.length;   // ticks from here on survive mission resets (game.js keeps only .amb ticks)
G.ticks.push(dt => {
  const t = $('title'), on = t && t.style.display !== 'none' && getComputedStyle(t).display !== 'none';
  if(on){ t.classList.add('pfly'); ft += dt; const i = Math.floor(ft / 9) % SHOTS.length, u = (ft % 9) / 9, [x, z] = SHOTS[i], a = u * .9 + i;
    G.camOverride = () => { G.cam.position.set(x + Math.cos(a) * 70, 34 - u * 8, z + Math.sin(a) * 70); G.cam.lookAt(x, 4, z); }; G._fly = true; }
  else if(G._fly){ G._fly = false; G.camOverride = null; }
});

/* ---------- menu sounds ---------- */
document.addEventListener('focusin', e => { if(e.target.tagName === 'BUTTON') SND.move(); });
document.addEventListener('mouseover', e => { if(e.target.tagName === 'BUTTON' && e.target !== document.activeElement) SND.move(); });
document.addEventListener('click', e => { if(e.target.tagName === 'BUTTON') SND.pick(); }, true);

/* ---------- feel: car-entry wipe, HUD pops ---------- */
{ const w = document.createElement('div'); w.id = 'pWipe'; document.body.appendChild(w); let was = false;
  G.ticks.push(() => { const d = !!G.driving; if(d !== was){ was = d; w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); SND.wipe(); setTimeout(() => { w.classList.remove('go'); }, 520); } }); }
for(const id of ['clock', 'timer', 'cash', 'money']){ const el = $(id); if(!el) continue; let last = el.textContent;
  new MutationObserver(() => { if(id === 'clock' || el.textContent === last) return; last = el.textContent; el.classList.remove('ppop'); void el.offsetWidth; el.classList.add('ppop'); }).observe(el, { childList:true, characterData:true, subtree:true }); }

/* ---------- ambience: crowd murmur near the mall, traffic hum near big roads ---------- */
{ let src = null, gain = null, filt = null;
  const start = () => { if(src) return; try{ const a = ac(), b = a.createBuffer(1, a.sampleRate * 3, a.sampleRate), d = b.getChannelData(0); let v = 0; for(let i = 0; i < d.length; i++){ v = v * .98 + (Math.random() * 2 - 1) * .02; d[i] = v * 6; }
    src = a.createBufferSource(); src.buffer = b; src.loop = true; filt = a.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 400; gain = a.createGain(); gain.gain.value = 0; src.connect(filt).connect(gain).connect(a.destination); src.start(); }catch(e){} };
  addEventListener('pointerdown', start, { once:true }); addEventListener('keydown', start, { once:true });
  G.ticks.push(dt => { if(!gain) return; const p = G.driving ? G.driving.car.position : P.p, mall = G.indoors && Math.hypot(p.x - 1238, p.z - 323) < 80;
    let hum = 0; if(!G.indoors){ const lines = G.townLines || []; for(const l of lines){ if(l.k !== 0) continue; for(let i = 0; i < l.p.length; i += 3){ const d = Math.hypot(l.p[i][0] - p.x, l.p[i][1] - p.z); if(d < 60) hum = Math.max(hum, 1 - d / 60); } } }
    const want = G.paused ? 0 : mall ? .05 : hum * .035; gain.gain.value += (want - gain.gain.value) * Math.min(1, dt * 2); filt.frequency.value = mall ? 900 : 300; }); }

/* ---------- credits ---------- */
function credits(){ let el = $('pCred'); if(!el){ el = document.createElement('div'); el.id = 'pCred'; document.body.appendChild(el); }
  el.innerHTML = `<div class="roll"><div class="big">BACK IN<br>THE 2000s</div><div>THE GAME</div>
  <h3>BASED ON THE BOOK BY</h3>The Author<h3>A GXY ARCADE ORIGINAL</h3>GXY Games<h3>GAME DESIGN & STORY ADAPTATION</h3>The Author<h3>PROGRAMMING, ART & SOUND</h3>Built with Claude
  <h3>MAP DATA</h3>© OpenStreetMap contributors (ODbL)<h3>3D ENGINE</h3>three.js<h3>SET IN</h3>Belleville · Swansea · Fairview Heights, Illinois<h3>SPECIAL THANKS</h3>Everyone who grew up in 2003<br><br><br>Thanks for playing.<br><br><br></div>`;
  el.style.display = 'block'; const r = el.querySelector('.roll'), h = r.offsetHeight; r.animate([{ top:'100%' }, { top:-h + 'px' }], { duration:Math.max(20000, h * 22), easing:'linear' }).onfinish = () => el.style.display = 'none';
  el.onclick = () => el.style.display = 'none'; }
{ const ab = $('bAbout'); if(ab){ const b = document.createElement('button'); b.id = 'bCred'; b.textContent = 'CREDITS'; ab.after(b); b.onclick = credits; } }
G.credits = credits;

G.ticks.slice(T0).forEach(t => t.amb = true);
