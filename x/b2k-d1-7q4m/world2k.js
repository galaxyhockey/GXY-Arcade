// Back in the 2000s: The Game — 2000s open-world extras.
// 1) Glossy cars that reflect the sky, and streets that go wet and shiny in the rain (and get a slick sheen at night).
// 2) 50 lost mix CDs hidden around town, 10 speed traps on the long roads, and a STATS · 100% screen in the pause menu.
// Progress is kept in its own save key (b2k_2k) so story saves are untouched.
import * as E from './engine.js';
import { SV } from './game.js';
const { G, THREE, P } = E; const $ = id => document.getElementById(id);
const KEY = 'b2k_2k';
const S = Object.assign({ cds:[], traps:{}, walk:0, drive:0, top:0, crashes:0, play:0 }, (() => { try{ return JSON.parse(localStorage.getItem(KEY)) || {}; }catch(e){ return {}; } })());
const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} };
setInterval(save, 10000);
const STORY = ['M01', 'M02', 'M03', 'M04', 'S01', 'M05', 'S02', 'S06', 'M06', 'S03', 'M07', 'M08', 'S07', 'M09', 'S04', 'S05', 'M10'];
let seed = 20031; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- reflections: a little sky panorama used as the environment map ---------- */
let env = null, envTime = '';
function makeEnv(){
  const t = G.indoors ? 'indoor' : G.time; if(env && envTime === t) return env; envTime = t;
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), sk = G.skyU;
  const top = '#' + sk.top.value.getHexString(), bot = '#' + sk.bot.value.getHexString(), night = t === 'night';
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 512, 128);
  g.fillStyle = night ? '#07080c' : '#2b2d33'; g.fillRect(0, 128, 512, 128);                       // the ground
  for(let x = 0; x < 512; x += 6 + rand() * 14){ const h = 6 + rand() * 26; g.fillStyle = night ? '#0d0f18' : '#3a3f4a'; g.fillRect(x, 128 - h, 5 + rand() * 12, h);   // rooftops on the horizon
    if(night && rand() < .5){ g.fillStyle = '#ffd98a'; g.fillRect(x + 2, 128 - h * rand(), 2, 2); } }
  if(!night){ g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(380, 46, 26, 9, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(120, 30, 34, 8, 0, 0, 7); g.fill(); }
  else for(let i = 0; i < 26; i++){ g.fillStyle = '#ffe6a0'; g.beginPath(); g.arc(rand() * 512, 132 + rand() * 6, 2.5, 0, 7); g.fill(); }   // street lights
  if(env) env.dispose(); env = new THREE.CanvasTexture(c); env.mapping = THREE.EquirectangularReflectionMapping; env.colorSpace = THREE.SRGBColorSpace; return env;
}
const paint = {}, glass = {};
function shinyCar(g){
  if(g.userData.shiny) return; g.userData.shiny = true; const [body, gl] = g.children;
  if(body && body.material && body.material.color){ const k = body.material.color.getHex();
    body.material = paint[k] || (paint[k] = new THREE.MeshPhysicalMaterial({ color:k, metalness:.35, roughness:.42, clearcoat:1, clearcoatRoughness:.08, envMap:makeEnv(), envMapIntensity:1.1 })); }
  if(gl && gl.material && gl.material.color){ const k = gl.material.color.getHex();
    gl.material = glass[k] || (glass[k] = new THREE.MeshStandardMaterial({ color:k, metalness:.9, roughness:.05, envMap:makeEnv(), envMapIntensity:1.4 })); }
}
// roads: swap the asphalt materials (merged or not) for one that can turn wet
const roadMats = new Map(); let wet = 0;
function scanRoads(){
  const tc = G.texCache || {}, src = new Set(['asph', 'twroad', 'twhwy'].map(k => tc[k] && tc[k].source).filter(Boolean)); if(!src.size) return;
  G.scene.traverse(o => { if(!o.isMesh || !o.material || !o.material.map || !src.has(o.material.map.source)) return; const m0 = o.material;
    let m = roadMats.get(m0); if(!m){ m = new THREE.MeshStandardMaterial({ map:m0.map, color:m0.color.clone(), roughness:1, metalness:0, envMap:makeEnv(), envMapIntensity:0, polygonOffset:m0.polygonOffset, polygonOffsetFactor:m0.polygonOffsetFactor, polygonOffsetUnits:m0.polygonOffsetUnits });
      m.userData.base = m0.color.clone(); roadMats.set(m0, m); roadMats.set(m, m); }
    o.material = m; });
}
let scanT = 0;
const T0 = G.ticks.length;   // ticks from here on survive mission resets (game.js keeps only .amb ticks)
G.ticks.push(dt => {
  if((scanT -= dt) <= 0){ scanT = 2.5; if(G.look !== 'MODERN'){ G.scene.traverse(o => { if(o.userData && o.userData.wheels) shinyCar(o); }); if(!roadMats.size) scanRoads(); } }
  const want = G.look === 'MODERN' ? 0 : G.wet ? 1 : G.time === 'night' ? .38 : G.time === 'dusk' ? .18 : 0; wet += (want - wet) * Math.min(1, dt * .5);
  const e = makeEnv(); for(const m of new Set(roadMats.values())){ if(!m.isMeshStandardMaterial) continue; m.roughness = 1 - wet * .78; m.envMapIntensity = wet * 1.15; m.color.copy(m.userData.base).multiplyScalar(1 - wet * .35); if(m.envMap !== e) m.envMap = e; }
  for(const m of [...Object.values(paint), ...Object.values(glass)]) if(m.envMap !== e) m.envMap = e;
});

/* ---------- 50 hidden mix CDs ---------- */
const cdTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createConicGradient ? g.createConicGradient(0, 64, 64) : null;
  if(gr){ ['#ff6bd6', '#7ef', '#ffe66b', '#8f8', '#b9f', '#ff6bd6'].forEach((col, i) => gr.addColorStop(i / 5, col)); g.fillStyle = gr; } else g.fillStyle = '#ccd';
  g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.fillText('MIX 03', 64, 40); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(64, 64, 9, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const cdMat = new THREE.MeshBasicMaterial({ map:cdTex, transparent:true, side:THREE.DoubleSide }), cdGeo = new THREE.CircleGeometry(.42, 24);
const CDS = [];
function placeCDs(){
  const lines = (G.townLines || []).filter(l => l.p && l.p.length > 1); if(!lines.length) return false; seed = 20031;
  let tries = 0; while(CDS.length < 50 && tries++ < 2000){ const l = lines[Math.floor(rand() * lines.length)], i = Math.floor(rand() * (l.p.length - 1)), a = l.p[i], b = l.p[i + 1], f = rand();
    const x0 = a[0] + (b[0] - a[0]) * f, z0 = a[1] + (b[1] - a[1]) * f, len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len, side = rand() < .5 ? -1 : 1, off = (l.hw || 4) + 2.4 + rand() * 2;
    const x = x0 + nx * off * side, z = z0 + nz * off * side; if(CDS.some(c => Math.hypot(c.x - x, c.z - z) < 40)) continue;
    const y = E.groundAt ? E.groundAt(x, z, 5) : 0; if(!isFinite(y)) continue;
    const id = CDS.length, m = new THREE.Mesh(cdGeo, cdMat); m.position.set(x, y + 1.1, z); m.visible = !S.cds.includes(id); G.scene.add(m); CDS.push({ id, x, z, y, m }); }
  return true;
}
/* ---------- 10 speed traps on the longest straight stretches ---------- */
const TRAPS = [];
function placeTraps(){
  const segs = []; for(const l of (G.townLines || [])) for(let i = 1; i < (l.p || []).length; i++){ const a = l.p[i - 1], b = l.p[i]; segs.push({ a, b, len:Math.hypot(b[0] - a[0], b[1] - a[1]), n:l.n || 'the road' }); }
  segs.sort((p, q) => q.len - p.len);
  for(const s of segs){ if(TRAPS.length >= 10) break; const x = (s.a[0] + s.b[0]) / 2, z = (s.a[1] + s.b[1]) / 2; if(TRAPS.some(t => Math.hypot(t.x - x, t.z - z) < 120)) continue;
    const goal = 45 + TRAPS.length * 3, id = 'T' + TRAPS.length, y = E.groundAt ? E.groundAt(x, z, 5) : 0;
    const pole = new THREE.Mesh(new THREE.BoxGeometry(.3, 3.4, .3), new THREE.MeshLambertMaterial({ color:0x555a60 })), box = new THREE.Mesh(new THREE.BoxGeometry(.9, .6, .6), new THREE.MeshLambertMaterial({ color:0xffd23f }));
    const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], L = Math.hypot(dx, dz), px = x - dz / L * 6.5, pz = z + dx / L * 6.5; pole.position.set(px, y + 1.7, pz); box.position.set(px, y + 3.5, pz); G.scene.add(pole, box);
    TRAPS.push({ id, x, z, goal, name:s.n, box }); }
}
let near = null, best = 0;
/* ---------- ticking: pickups, traps, stats ---------- */
let ready = false, lastP = null;
G.ticks.push(dt => {
  if(!ready){ if(G.t > 3 && G.townLines){ ready = placeCDs(); placeTraps(); } return; }
  if(G.paused || ($('title') && $('title').style.display !== 'none')) return;
  S.play += dt; const p = G.driving ? G.driving.car.position : P.p;
  if(lastP){ const d = Math.hypot(p.x - lastP.x, p.z - lastP.z); if(d < 20){ if(G.driving) S.drive += d; else S.walk += d; } } lastP = { x:p.x, z:p.z };
  const mph = G.driving ? Math.abs(G.driving.speed) * 2.24 : 0; if(mph > S.top) S.top = mph;
  for(const c of CDS){ if(!c.m.visible) continue; c.m.rotation.y += dt * 2.4; c.m.position.y = c.y + 1.1 + Math.sin(G.t * 2.5 + c.id) * .15;
    if(Math.abs(p.x - c.x) < 2.4 && Math.abs(p.z - c.z) < 2.4){ c.m.visible = false; S.cds.push(c.id); save(); E.sfx('ring');
      const n = S.cds.length; E.toast(`💿 MIX CD <b>${n}/50</b>${n === 10 ? ' · 10 found! Keep looking.' : n === 25 ? ' · HALFWAY!' : n === 50 ? ' · ALL 50 FOUND! 🏆' : ''}`, 2200); } }
  // speed traps: crossing within 9 m while driving
  for(const t of TRAPS){ const d = Math.hypot(p.x - t.x, p.z - t.z); t.box.rotation.y += dt;
    if(G.driving && d < 9){ if(near !== t){ near = t; best = 0; } best = Math.max(best, mph); }
    else if(near === t && d > 12){ near = null; const prev = S.traps[t.id] || 0, got = Math.round(best); if(got > prev) S.traps[t.id] = got; save();
      E.toast(`📸 SPEED TRAP · ${t.name.toUpperCase()}<br><b>${got} MPH</b> ${got >= t.goal ? '✅ BEAT ' + t.goal : '· need ' + t.goal}${got > prev && prev ? ' · NEW BEST' : ''}`, 2600); if(got >= t.goal && prev < t.goal) E.sfx('pass'); } }
});
G.onCrash = () => { S.crashes++; };

/* ---------- STATS · 100% screen ---------- */
function pct(){ const st = STORY.filter(id => SV.done[id]).length / STORY.length, cd = S.cds.length / 50, tr = TRAPS.length ? TRAPS.filter(t => (S.traps[t.id] || 0) >= t.goal).length / TRAPS.length : 0;
  return { all:Math.floor((st * .6 + cd * .25 + tr * .15) * 100), st, cd, tr }; }
function stats(){
  const q = pct(), mi = v => (v * 5.5 / 1609).toFixed(1), hm = s => `${Math.floor(s / 3600)}h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}m`;
  const bar = (n, c) => `<div style="height:10px;background:#0b1430;border:2px solid #000;border-radius:5px;overflow:hidden;margin:4px 0 10px"><i style="display:block;height:100%;width:${n * 100}%;background:${c}"></i></div>`;
  let el = $('stats2k'); if(!el){ el = document.createElement('div'); el.id = 'stats2k'; document.body.appendChild(el); }
  el.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:#000c';
  el.innerHTML = `<div style="width:min(620px,94vw);max-height:90vh;overflow:auto;background:linear-gradient(180deg,#16244d,#0b1430);border:4px solid #ffd23f;border-radius:16px;padding:20px 24px;font-family:'Arial Black',Arial;font-style:italic;color:#fff;text-shadow:2px 2px 0 #000">
    <div style="font-size:30px;color:#ffd23f;-webkit-text-stroke:1px #000">STATS · ${q.all}% COMPLETE</div>
    ${bar(q.all / 100, 'linear-gradient(90deg,#ffd23f,#ff8a00)')}
    <div>📖 STORY: ${STORY.filter(id => SV.done[id]).length}/${STORY.length}</div>${bar(q.st, '#7ef')}
    <div>💿 LOST MIX CDS: ${S.cds.length}/50</div>${bar(q.cd, '#ff6bd6')}
    <div>📸 SPEED TRAPS BEATEN: ${TRAPS.filter(t => (S.traps[t.id] || 0) >= t.goal).length}/${TRAPS.length}</div>${bar(q.tr, '#8f8')}
    <div style="font-size:12px;line-height:1.8;columns:2;margin:6px 0">${TRAPS.map(t => `${(S.traps[t.id] || 0) >= t.goal ? '✅' : '⬜'} ${t.name} · best ${S.traps[t.id] || 0}/${t.goal}`).join('<br>')}</div>
    <div style="font-size:14px;line-height:1.9;margin-top:8px">⏱️ TIME PLAYED: ${hm(S.play)}<br>🚶 DISTANCE ON FOOT: ${mi(S.walk)} mi<br>🚗 DISTANCE DRIVEN: ${mi(S.drive)} mi<br>🏁 TOP SPEED: ${Math.round(S.top)} MPH<br>💥 CRASHES: ${S.crashes}</div>
    <div style="font-size:11px;opacity:.75;margin-top:8px;font-style:normal">CDs hide on sidewalks all over town. Speed traps are the yellow cameras on the long roads: drive past fast.</div>
    <button id="stats2kX" style="margin-top:14px;font:italic 900 15px 'Arial Black',Arial;padding:10px 18px;border:3px solid #000;border-radius:10px;background:#ffd23f;cursor:pointer">BACK</button></div>`;
  $('stats2kX').onclick = () => el.style.display = 'none'; $('stats2kX').focus();
}
{ const b = document.createElement('button'); b.id = 'pStats'; b.textContent = 'STATS · 100%'; const r = $('pResume'); if(r) r.after(b); b.onclick = stats; }
G.stats2k = { S, CDS, TRAPS, stats, pct };

G.ticks.slice(T0).forEach(t => t.amb = true);
