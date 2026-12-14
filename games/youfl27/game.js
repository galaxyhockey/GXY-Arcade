/* YOUFL '27 — 3D football. Play-calling + live control (pass, run, tackle), full rules, GSN broadcast layer.
   Home (team 0) always attacks +X, away (team 1) attacks -X. Yard lines are measured from the offense's own goal (0..100). */
import * as THREE from 'three';
import { TEAMS } from './teams.js';
import { FIELD, makeRenderer, buildWorld, makePlayer, animatePlayer, makeBall, drawJumbo, LOGO, LEAGUE, kitPreview } from './world.js';

const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.floor(Math.random() * a.length)];
const hash = s => { let h = 7; for(const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const SIDE = 26.65, HASH = 3.08;
const DIRS = [1, -1];
const FN = ['Jaylen','Marcus','Derek','Tyrell','Cody','Xavier','Deshawn','Trent','Brock','Malik','Cooper','Jaxon','Cameron','Aaron','Isaiah','Diego','Mason','Tavon','Reggie','Caleb','Darius','Owen','Andre','Lamar','Elijah','Rashad','Quinn','Nico','Bryce','Dante'];
const LN = ['Carter','Brooks','Sanders','Hayes','Woods','Ellis','Grant','Foster','Reed','Cross','Malone','Vance','Boone','Rivers','Steele','Cruz','Ramsey','Okafor','Bishop','Whitfield','Price','Holloway','Mercer','Dupree','Lockett','Stroud','Banks','Ferrell','Tate','Wilder'];

/* ---------------- formations + plays ---------------- */
const OFF = { QB:[-4.5, 0], RB:[-5, -2.2], WR1:[-1, -20], WR2:[-1, 20], WR3:[-1.5, -11], TE:[-1, 6.4], LT:[-.9, -4.4], LG:[-.9, -2.2], C:[-.9, 0], RG:[-.9, 2.2], RT:[-.9, 4.4] };
const DEF = { LE:[1.2, -5.6], DT1:[1.2, -1.6], DT2:[1.2, 1.6], RE:[1.2, 5.6], OLB1:[5, -7], MLB:[5, 0], OLB2:[5, 7], CB1:[6, -20], CB2:[6, 20], FS:[13, -5], SS:[10, 7] };
const RAT = { QB:'pass', RB:'run', WR1:'catch', WR2:'catch', WR3:'catch', TE:'catch' };
const SPEED = { QB:7.4, RB:8.9, WR1:9.3, WR2:9.2, WR3:9.1, TE:8.2, LT:6.3, LG:6.3, C:6.3, RG:6.3, RT:6.3, LE:7.2, DT1:6.6, DT2:6.6, RE:7.2, OLB1:8.3, MLB:8.1, OLB2:8.3, CB1:9.3, CB2:9.2, FS:8.9, SS:8.8 };
const OL = ['LT', 'LG', 'C', 'RG', 'RT'], DL = ['LE', 'DT1', 'DT2', 'RE'], ELIG = ['WR1', 'WR2', 'WR3', 'TE', 'RB'];
// routes: [forward, inward] waypoints relative to the receiver's start (inward = toward the middle of the field)
const ROUTES = { slant:[[3, 0], [14, 9]], go:[[45, 0]], seam:[[45, 0]], curl:[[12, 0], [10, 1.5]], out:[[7, 0], [7, -13]], drag:[[3, 0], [6, 26]], post:[[11, 0], [36, 12]],
  corner:[[11, 0], [30, -13]], flat:[[2, -11]], check:[[2, 0], [6, 5]], screen:[[-2, -6], [-1.5, -9]], wheel:[[1, -8], [25, -10]] };
const PLAYS = [
  { k:'inside', n:'Inside Zone', d:'Steady run between the tackles', run:0 },
  { k:'stretch', n:'Outside Stretch', d:'Race to the edge, boom or bust', run:1 },
  { k:'slants', n:'Slants', d:'Quick throws over the middle', r:{ WR1:'slant', WR2:'slant', WR3:'drag', TE:'flat', RB:'block' } },
  { k:'curl', n:'Curl Flat', d:'Reliable mid-range sit-downs', r:{ WR1:'curl', WR2:'curl', WR3:'out', TE:'seam', RB:'flat' } },
  { k:'verts', n:'Four Verticals', d:'Everyone deep. Big-play shot', r:{ WR1:'go', WR2:'go', WR3:'seam', TE:'seam', RB:'check' } },
  { k:'post', n:'Post Corner', d:'Attack the deep middle and sideline', r:{ WR1:'post', WR2:'corner', WR3:'curl', TE:'out', RB:'flat' } },
  { k:'screen', n:'RB Screen', d:'Let them rush, dump it to the back', r:{ WR1:'go', WR2:'go', WR3:'curl', TE:'block', RB:'screen' } },
  { k:'pa', n:'Play Action', d:'Fake the run, take a deep shot', pa:true, r:{ WR1:'post', WR2:'go', WR3:'drag', TE:'block', RB:'block' } }
];
const DEFS = [
  { k:'man', n:'Cover 1 Man', d:'Tight coverage, one deep safety' },
  { k:'zone', n:'Cover 3 Zone', d:'Keep everything in front' },
  { k:'blitz', n:'Blitz', d:'Send pressure. High risk, high reward' },
  { k:'run', n:'Run Stop', d:'Load the box, stuff the run' }
];

/* ---------------- state ---------------- */
let R, scene, cam, W3, ball, S = null, clock = new THREE.Clock(), keys = {}, camMode = 'broadcast', camPos = new THREE.Vector3(0, 30, -60), camLook = new THREE.Vector3();
const ring = new THREE.Mesh(new THREE.RingGeometry(.7, .95, 32), new THREE.MeshBasicMaterial({ color:'#facc15', transparent:true, opacity:.9, depthWrite:false }));
ring.rotation.x = -Math.PI / 2;
const iconTex = {};
function icon(n){ if(iconTex[n]) return iconTex[n]; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7'][n - 1]; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '900 38px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 32, 34);
  return iconTex[n] = new THREE.CanvasTexture(c); }

function roster(team){
  let h = hash(team.abbr); const r = () => (h = (h * 1103515245 + 12345) >>> 0) / 4294967296;
  const used = new Set(), num = (lo, hi) => { let n; do n = lo + Math.floor(r() * (hi - lo + 1)); while(used.has(n)); used.add(n); return n; };
  const nr = { QB:[1, 19], RB:[20, 39], WR1:[10, 19], WR2:[80, 89], WR3:[10, 19], TE:[80, 89], LT:[60, 79], LG:[60, 79], C:[50, 79], RG:[60, 79], RT:[60, 79],
    LE:[90, 99], DT1:[90, 99], DT2:[90, 99], RE:[90, 99], OLB1:[40, 59], MLB:[40, 59], OLB2:[40, 59], CB1:[20, 39], CB2:[20, 39], FS:[20, 49], SS:[20, 49] };
  const out = {}; for(const k of [...Object.keys(OFF), ...Object.keys(DEF)]) out[k] = { name:FN[Math.floor(r() * FN.length)] + ' ' + LN[Math.floor(r() * LN.length)], num:num(...nr[k]), rat:clamp(Math.round(team.rating + (r() - .5) * 14), 58, 99) };
  return out;
}

/* ---------------- setup ---------------- */
export function boot(){
  R = makeRenderer($('game')); scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, .1, 1200);
  addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); R.setSize(innerWidth, innerHeight); });
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault(); if(keys[k]) return; keys[k] = true; onKey(k); });
  addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
  menu();
}
function jerseySVG(t, home, label){ return `<figure class="uni">${kitPreview(t, home, 10 + hash(t.abbr) % 80, 'Player ' + (home ? 'Home' : 'Away'))}<figcaption>${esc(t.city)} ${esc(t.name)} · ${label}</figcaption></figure>`; }
function menu(){
  const T = TEAMS.map((t, i) => ({ ...t, i, rating:72 + hash(t.abbr) % 18 }));
  const sel = { me:+(localStorage.y27_me || 0), opp:+(localStorage.y27_opp || 1), q:+(localStorage.y27_q || 5), diff:localStorage.y27_diff || 'pro', home:localStorage.y27_home !== 'away' };
  const draw = () => {
    const grid = k => `<div class="grid">${T.map(t => `<button class="tm ${sel[k] === t.i ? 'on' : ''}" style="--c:${t.color}" data-k="${k}" data-i="${t.i}"><img class="lg" src="${LOGO(t)}" alt=""><b>${t.abbr}</b><small>${esc(t.city)}</small><i>${t.rating}</i></button>`).join('')}</div>`;
    const pills = (k, o) => `<div class="pills">${o.map(([v, n]) => `<button class="${sel[k] === v ? 'on' : ''}" data-p="${k}" data-v='${JSON.stringify(v)}'>${n}</button>`).join('')}</div>`;
    $('menu').innerHTML = `<div class="mbox"><a class="back" href="../index.html">← GXY Arcade</a><h1><img src="${LEAGUE}" alt="" class="lgL">YOUFL <span>'27</span></h1><p class="tag">3D football on GSN · Test Build</p>
      <h3>Your team</h3>${grid('me')}<h3>Opponent</h3>${grid('opp')}
      <div class="row"><div><h3>You are</h3>${pills('home', [[true, 'Home'], [false, 'Away']])}</div><div><h3>Quarter length</h3>${pills('q', [[3, '3 min'], [5, '5 min'], [8, '8 min'], [15, '15 min']])}</div>
      <div><h3>Difficulty</h3>${pills('diff', [['rookie', 'Rookie'], ['pro', 'Pro'], ['allpro', 'All-Pro']])}</div></div>
      <h3>Uniforms</h3><div class="unis">${(() => { const me = T[sel.me], op = T[sel.opp], h = sel.home ? me : op, a = sel.home ? op : me; return jerseySVG(h, true, 'home') + jerseySVG(a, false, 'away'); })()}</div>
      <button class="go" id="kick">🏈 Kick off</button>
      <div class="keys"><b>Controls</b> WASD / arrows: move · Shift: sprint · Space: snap / juke / dive tackle · 1–5: throw to receiver · Q: switch defender · C: camera · Enter: skip replay · P: pause</div></div>`;
    $('menu').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { sel[b.dataset.k] = +b.dataset.i; draw(); });
    $('menu').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { sel[b.dataset.p] = JSON.parse(b.dataset.v); draw(); });
    $('kick').onclick = () => { if(sel.me === sel.opp) return alert('Pick two different teams.');
      Object.assign(localStorage, { y27_me:sel.me, y27_opp:sel.opp, y27_q:sel.q, y27_diff:sel.diff, y27_home:sel.home ? 'home' : 'away' });
      const me = T[sel.me], op = T[sel.opp]; start(sel.home ? me : op, sel.home ? op : me, sel.home ? 0 : 1, sel.q, sel.diff); };
  };
  $('menu').style.display = 'flex'; draw();
}

function start(home, away, us, qmin, diff){
  $('menu').style.display = 'none'; $('hud').style.display = 'block';
  while(scene.children.length) scene.remove(scene.children[0]);
  W3 = buildWorld(scene, R, home, away); ball = makeBall(); scene.add(ball); scene.add(ring);
  const teams = [home, away], ros = teams.map(roster), pl = [];
  teams.forEach((t, ti) => { for(const role of [...Object.keys(OFF), ...Object.keys(DEF)]){
    const r = ros[ti][role], mesh = makePlayer(t, r.num, ti === 0, r.name); mesh.visible = false; scene.add(mesh);
    const ic = new THREE.Sprite(new THREE.SpriteMaterial({ map:icon(1), depthTest:false })); ic.scale.set(1.3, 1.3, 1); ic.visible = false; ic.renderOrder = 5; scene.add(ic);
    pl.push({ team:ti, role, side:role in OFF ? 'O' : 'D', ...r, mesh, ic, x:0, z:0, vx:0, vz:0, face:0, st:{ pass:0, comp:0, att:0, rush:0, rec:0, td:0, tkl:0, sack:0, int:0, catches:0 } });
  } });
  S = { teams, us, pl, diff:{ rookie:.86, pro:1, allpro:1.12 }[diff], qlen:qmin * 60, q:1, clock:qmin * 60, score:[0, 0], poss:0, yard:25, down:1, togo:10, ballZ:0,
    phase:'intro', t:0, frames:[], tick:[], firstPoss:0, ot:false, timeouts:[3, 3], stats:{ yds:[0, 0], fd:[0, 0], to:[0, 0] }, drive:{ plays:0, yds:0 } };
  S.firstPoss = Math.random() < .5 ? 0 : 1; S.poss = S.firstPoss;
  intro();
  clock.getDelta(); R.setAnimationLoop(frame);
}

/* ---------------- broadcast UI ---------------- */
const team = i => S.teams[i];
const offDir = () => DIRS[S.poss];
const yardToX = (y, t = S.poss) => DIRS[t] * (y - 50);
const xToYard = (x, t = S.poss) => DIRS[t] * x + 50;
function bug(){
  const [h, a] = S.teams, ql = S.ot ? 'OT' : ['1st', '2nd', '3rd', '4th'][S.q - 1], m = Math.floor(S.clock / 60), s = Math.floor(S.clock % 60);
  const dd = S.ret ? (S.ret === 'kickoff' ? 'Kick return' : 'Punt return') : S.phase === 'pat' ? 'PAT' : `${['1st', '2nd', '3rd', '4th'][S.down - 1]} & ${S.yard + S.togo >= 100 ? 'Goal' : S.togo}`;
  const spot = S.yard === 50 ? 'Midfield' : S.yard < 50 ? `${team(S.poss).abbr} ${Math.round(S.yard)}` : `${team(1 - S.poss).abbr} ${Math.round(100 - S.yard)}`;
  $('bug').innerHTML = `<div class="net">GSN</div><div class="t" style="--c:${a.color}">${S.poss === 1 ? '🏈 ' : ''}<img class="lg" src="${LOGO(a)}" alt="">${esc(a.abbr)}<b>${S.score[1]}</b></div><div class="t" style="--c:${h.color}">${S.poss === 0 ? '🏈 ' : ''}<img class="lg" src="${LOGO(h)}" alt="">${esc(h.abbr)}<b>${S.score[0]}</b></div>
    <div class="q">${ql} ${m}:${String(s).padStart(2, '0')}</div><div class="dd">${dd}<small>${spot}</small></div>`;
  const jl = [`${a.abbr} ${S.score[1]}  ${h.abbr} ${S.score[0]}`, `${ql}  ${m}:${String(s).padStart(2, '0')}`], jk = jl.join('|');
  if(jk !== S.jk){ S.jk = jk; drawJumbo(W3.jumbo, jl, [LOGO(a), LOGO(h)]); }
}
function say(t){ S.tick.unshift(t); S.tick.length = Math.min(S.tick.length, 2); $('tick').innerHTML = '🎙️ ' + S.tick.join(' &nbsp;·&nbsp; '); }
let l3T = 0;
function lower(tag, title, sub, color){ $('l3').innerHTML = `<div class="l3" style="--c:${color || '#facc15'}"><span>${tag}</span><b>${esc(title)}</b><small>${esc(sub || '')}</small></div>`; clearTimeout(l3T); l3T = setTimeout(() => $('l3').innerHTML = '', 2600); }
function banner(text, color){ $('banner').innerHTML = `<div class="ban" style="--c:${color}">${text}</div>`; setTimeout(() => $('banner').innerHTML = '', 2200); }
function panel(html){ $('panel').innerHTML = html; $('panel').style.display = html ? 'block' : 'none'; }

function intro(){
  S.phase = 'intro'; S.t = 0; const [h, a] = S.teams;
  panel(`<div class="intro"><img src="${LEAGUE}" alt="" style="height:54px"><div class="gsn">GSN · YOUFL '27 · LIVE</div><div class="vs"><div style="--c:${a.color}"><img class="lg" src="${LOGO(a)}" alt=""><b>${esc(a.abbr)}</b><small>${esc(a.city)} ${esc(a.name)}</small></div><span>@</span><div style="--c:${h.color}"><img class="lg" src="${LOGO(h)}" alt=""><b>${esc(h.abbr)}</b><small>${esc(h.city)} ${esc(h.name)}</small></div></div>
    <p>${esc(h.city)} Stadium · ${S.qlen / 60}-minute quarters</p><button class="go" onclick="Y27.kickoff()">Start the game (Space)</button></div>`);
  say(`Welcome to GSN's YOUFL coverage: the ${a.name} visit the ${h.name}.`); bug();
}

/* ---------------- kickoffs + possession ---------------- */
function kickoff(recv){
  if(S.over) return;
  panel(''); S.drive = { plays:0, yds:0 };
  const land = rnd(-7, 11), z = rnd(-12, 12);                 // landing spot, yards from the receiving team's goal line
  setupReturn(recv, Math.max(land, -6), z, 30);
  lower('KICKOFF', `${team(1 - recv).city} kick off`, `${team(recv).city} receive`, team(1 - recv).color);
  flyBall(yardToX(65, recv), 0, yardToX(Math.max(land, -6), recv), z, 9, 3.4, () => {
    if(land < -3 && (recv !== S.us ? Math.random() < .7 : false) || land < -6.5){ S.poss = recv; S.yard = 25; S.down = 1; S.togo = 10; S.ballZ = 0;
      say(`Deep into the end zone. Touchback, ${team(recv).name} start at the 25.`); lower('TOUCHBACK', `${team(recv).city} ball`, 'On the 25', team(recv).color); return toCall(); }
    startReturn('kickoff');
  });
}
/* kick returns: the receiving team's offense becomes the return unit, the kicking team's defense covers */
function setupReturn(recv, y, z, cover){
  S.poss = recv; S.yard = clamp(y, 1, 99); S.ballZ = 0; S.play = { n:'Return', k:'ret', run:null, r:null }; S.down = 1; S.togo = 10;
  setupFormation(); W3.fdl.visible = false;
  const d = DIRS[recv], x0 = yardToX(y, recv), off = S.pl.filter(p => p.on && p.team === recv), cov = S.pl.filter(p => p.on && p.team !== recv);
  const ret = P(recv, 'RB');
  off.forEach((p, i) => { if(p === ret){ p.x = x0; p.z = z; } else { p.x = x0 + d * rnd(7, 16); p.z = clamp(z + (i - 5) * 3.2, -SIDE + 2, SIDE - 2); } p.face = d > 0 ? 0 : Math.PI; p.route = null; p.blocker = true; });
  cov.forEach((p, i) => { p.x = x0 + d * (cover + rnd(-4, 6)); p.z = clamp((i - 5) * 4.4, -SIDE + 2, SIDE - 2); p.face = d > 0 ? Math.PI : 0; p.asg = { t:'rush' }; });
  S.pl.forEach(p => { if(p.on){ p.mesh.position.set(p.x, 0, p.z); p.mesh.rotation.set(0, p.face, 0); } });
  W3.los.position.x = x0;
}
function startReturn(kind){
  const O = S.poss, ret = P(O, 'RB');
  S.phase = 'live'; S.t = 0; S.ret = kind; S.playStartYard = S.yard; S.carrier = ret; S.ballState = { s:'held' }; S.thrown = false; S.handT = null; S.result = null; S.frames = []; S.turnover = false;
  S.user = O === S.us ? ret : S.pl.filter(p => p.on && p.team === S.us).sort((a, b) => d2(a, ret) - d2(b, ret))[1];
  $('help').textContent = O === S.us ? 'Steer the returner · Shift sprint · Space juke' : 'Make the tackle · Space dive · Q switch player';
  say(`${ret.name} fields it at the ${Math.round(S.yard)}…`);
}
function toCall(){
  if(S.over) return;
  S.phase = 'call'; S.t = 0; bug(); setupFormation(); ring.visible = false;
  const offense = S.poss === S.us;
  if(offense) showOffCall(); else showDefCall();
}
function showOffCall(){
  const fgDist = 100 - S.yard + 17, can4 = S.down === 4;
  const btn = (k, n, d) => `<button class="call" data-c="${k}"><b>${n}</b><small>${d}</small></button>`;
  panel(`<h2>📢 Call your play <small>${['1st', '2nd', '3rd', '4th'][S.down - 1]} & ${S.yard + S.togo >= 100 ? 'Goal' : S.togo}</small></h2><div class="calls">${PLAYS.map(p => btn(p.k, p.n, p.d)).join('')}
    ${fgDist <= 62 ? btn('fg', '🦵 Field Goal', fgDist + '-yard attempt') : ''}${can4 || S.down === 3 ? btn('punt', '🦶 Punt', 'Flip the field') : ''}</div>`);
  $('panel').querySelectorAll('[data-c]').forEach(b => b.onclick = () => chooseOff(b.dataset.c));
}
function showDefCall(){
  const ai = aiOffCall(); if(ai === 'fg' || ai === 'punt') return special(ai);
  S.aiPlay = ai;
  panel(`<h2>🛡️ Call your defense <small>${team(S.poss).abbr} ball · ${['1st', '2nd', '3rd', '4th'][S.down - 1]} & ${S.yard + S.togo >= 100 ? 'Goal' : S.togo}</small></h2><div class="calls">${DEFS.map(d => `<button class="call def" data-c="${d.k}"><b>${d.n}</b><small>${d.d}</small></button>`).join('')}</div>`);
  $('panel').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { S.defCall = b.dataset.c; S.play = PLAYS.find(p => p.k === S.aiPlay); presnap(); });
}
function chooseOff(k){
  if(k === 'fg' || k === 'punt') return special(k);
  S.play = PLAYS.find(p => p.k === k); S.defCall = aiDefCall(); presnap();
}
function aiOffCall(){
  const late = S.q >= 4 && S.clock < 180, behind = S.score[S.poss] < S.score[1 - S.poss];
  if(S.down === 4){ const fg = 100 - S.yard + 17;
    if(S.togo <= 1 && S.yard > 40) return pick(['inside', 'inside', 'slants']);
    if(late && behind && S.score[1 - S.poss] - S.score[S.poss] > 3) return pick(['verts', 'post', 'slants']);
    if(fg <= 52) return 'fg'; return 'punt'; }
  if(S.togo >= 8) return pick(['curl', 'post', 'verts', 'slants', 'pa', 'screen', 'stretch']);
  if(S.togo <= 3) return pick(['inside', 'inside', 'stretch', 'slants']);
  return pick(PLAYS).k;
}
function aiDefCall(){ return S.togo <= 3 ? pick(['run', 'man', 'blitz']) : S.togo >= 8 ? pick(['zone', 'zone', 'man', 'blitz']) : pick(['man', 'zone', 'run', 'blitz']); }

/* ---------------- formation ---------------- */
const active = () => S.pl.filter(p => (p.team === S.poss && p.side === 'O') || (p.team !== S.poss && p.side === 'D'));
const P = (team, role) => S.pl.find(p => p.team === team && p.role === role);
function setupFormation(){
  const d = offDir(), lx = yardToX(S.yard), bz = S.ballZ;
  S.pl.forEach(p => { p.mesh.visible = false; p.ic.visible = false; p.on = false; });
  for(const p of active()){
    const f = (p.side === 'O' ? OFF : DEF)[p.role];
    p.x = lx + d * f[0]; p.z = clamp(bz + f[1], -SIDE + 1, SIDE - 1); p.vx = p.vz = 0; p.face = p.side === 'O' ? (d > 0 ? 0 : Math.PI) : (d > 0 ? Math.PI : 0);
    p.on = true; p.mesh.visible = true; p.mesh.rotation.set(0, p.face, 0); p.stun = 0; p.eng = null; p.route = null; p.done = false; p.asg = null; p.juke = 0; p.dive = 0; p.down = false;
    p.mesh.position.set(p.x, 0, p.z);
  }
  // move defensive backs over the receivers they line up on
  ball.position.set(lx, .2, bz); ball.rotation.set(0, 0, Math.PI / 2);
  W3.los.position.x = lx; W3.fdl.position.x = yardToX(Math.min(100, S.yard + S.togo)); W3.fdl.visible = S.yard + S.togo < 100;
}

/* ---------------- presnap + snap ---------------- */
function presnap(){
  panel(''); S.phase = 'presnap'; S.t = 0; setupFormation();
  const O = S.poss, D = 1 - O, play = S.play, d = offDir(), lx = yardToX(S.yard);
  // routes
  for(const role of ELIG){ const p = P(O, role); const rt = play.r ? play.r[role] : null;
    if(rt && rt !== 'block'){ const inward = p.z === S.ballZ ? 1 : -Math.sign(p.z - S.ballZ);
      p.route = ROUTES[rt].map(([f, i]) => ({ x:p.x + d * f, z:clamp(p.z + inward * i, -SIDE + 1, SIDE - 1) })); p.ri = 0; p.rt = rt; }
    else p.route = null; p.blocker = !rt || rt === 'block' || play.run != null; }
  // defense assignments
  const call = S.defCall, man = { CB1:'WR1', CB2:'WR2', SS:'WR3', OLB1:'TE', OLB2:'RB' };
  for(const p of S.pl.filter(q => q.on && q.team === D)){
    if(DL.includes(p.role)) p.asg = { t:'rush' };
    else if(call === 'blitz' && ['OLB1', 'OLB2', 'MLB'].includes(p.role)) p.asg = { t:'rush' };
    else if(call === 'run' && p.role === 'SS'){ p.asg = { t:'box' }; p.x = lx + d * 4; }
    else if(call === 'zone'){
      const zs = { CB1:[22, -16], CB2:[22, 16], FS:[24, 0], SS:[9, 12], OLB1:[7, -13], MLB:[8, 0], OLB2:[7, 13] }[p.role];
      p.asg = { t:'zone', x:lx + d * zs[0], z:clamp(S.ballZ + zs[1], -SIDE + 2, SIDE - 2) };
    } else if(p.role === 'FS') p.asg = { t:'zone', x:lx + d * 22, z:0 };
    else if(p.role === 'MLB') p.asg = { t:call === 'run' ? 'box' : 'spy' };
    else p.asg = { t:'man', tgt:P(O, man[p.role]) };
  }
  S.ballState = { s:'snap' }; S.carrier = null; S.thrown = false; S.result = null; S.frames = []; S.handT = play.run != null ? .45 : play.pa ? .55 : null; S.aiRead = rnd(1.5, 2.6) / S.diff;
  // which player the user controls
  const mine = S.us === O;
  S.user = mine ? P(O, 'QB') : P(D, call === 'blitz' ? 'SS' : 'MLB');
  showIcons(mine && !play.run);
  $('help').textContent = mine ? (play.run != null ? 'Space: snap · then steer the runner (Shift sprint, Space juke)' : 'Space: snap · 1–5 throw to that receiver · WASD scramble') : 'Space: snap · WASD move · Shift sprint · Space dive tackle · Q switch player';
  say(mine ? `${team(O).abbr} line up: ${play.n}.` : `${team(O).abbr} come to the line. Your call: ${DEFS.find(x => x.k === call).n}.`);
  if(!mine) S.autoSnap = rnd(1.2, 2.2);
}
function showIcons(on){ ELIG.forEach((r, i) => { const p = P(S.poss, r); p.ic.visible = on && !!p.route; p.ic.material.map = icon(i + 1); p.ic.material.needsUpdate = true; }); }
function snap(){
  if(S.two == null && Math.random() < .045){ const off = Math.random() < .55, t = off ? S.poss : 1 - S.poss, who = pick(S.pl.filter(p => p.on && p.team === t && (off ? OL : DL).includes(p.role)));
    return enforce({ t, yds:5, name:off ? 'False start' : 'Offside', who, pre:true }); }
  S.phase = 'live'; S.t = 0; $('help').textContent = ''; S.playStartYard = S.yard; S.carrier = P(S.poss, 'QB'); S.ballState = { s:'held' }; }

/* ---------------- input ---------------- */
function onKey(k){
  if(!S) return;
  if(k === 'c'){ camMode = camMode === 'broadcast' ? 'behind' : 'broadcast'; lower('CAMERA', camMode === 'broadcast' ? 'Broadcast view' : 'Behind the play', '', '#94a3b8'); }
  if(k === 'p' && S.phase !== 'intro'){ S.paused = !S.paused; $('pause').style.display = S.paused ? 'flex' : 'none'; }
  if(S.paused) return;
  if(S.phase === 'intro' && (k === ' ' || k === 'enter')) return Y27.kickoff();
  if(S.phase === 'replay' && (k === ' ' || k === 'enter')) return endReplay();
  if(S.phase === 'kickmeter' && k === ' ') return kickMeterStop();
  if(S.phase === 'presnap' && k === ' ' && S.poss === S.us) return snap();
  if(S.phase === 'presnap' && k === ' ' && S.poss !== S.us) return snap();
  if(S.phase !== 'live') return;
  const me = S.user;
  if(S.poss === S.us && me && me.role === 'QB' && S.carrier === me && !S.thrown && k >= '1' && k <= '5'){ const tgt = P(S.poss, ELIG[+k - 1]); if(tgt.route || tgt.rt) throwTo(me, tgt); }
  if(k === ' ' && me){ if(S.carrier === me){ if(me.jcd <= 0 || me.jcd == null){ me.juke = .45; me.jcd = 1.3; } } else if(me.team !== S.carrier?.team){ if(!me.dive){ me.dive = .45; } } }
  if(k === 'q' && me && me.team !== S.poss){ const tgt = S.carrier || ball; const ds = S.pl.filter(p => p.on && p.team === me.team).sort((a, b) => d2(a, tgt) - d2(b, tgt)); S.user = ds[0]; }
}
const d2 = (a, b) => { const ax = a.x ?? a.position.x, az = a.z ?? a.position.z, bx = b.x ?? b.position.x, bz = b.z ?? b.position.z; return (ax - bx) ** 2 + (az - bz) ** 2; };
const dist = (a, b) => Math.sqrt(d2(a, b));
function inputVec(){
  let f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0), r = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  if(!f && !r) return null;
  const fw = new THREE.Vector3(); cam.getWorldDirection(fw); fw.y = 0; fw.normalize(); const rt = new THREE.Vector3(-fw.z, 0, fw.x);
  const v = fw.multiplyScalar(f).add(rt.multiplyScalar(r)).normalize(); return { x:v.x, z:v.z };
}

/* ---------------- movement ---------------- */
function move(p, tx, tz, spd, dt){
  const dx = tx - p.x, dz = tz - p.z, m = Math.hypot(dx, dz);
  const want = m < .3 ? 0 : Math.min(spd, m * 4), ax = m ? dx / m * want : 0, az = m ? dz / m * want : 0;
  const k = Math.min(1, dt * 6); p.vx += (ax - p.vx) * k; p.vz += (az - p.vz) * k;
}
const spdOf = p => SPEED[p.role] * (.9 + p.rat / 1000) * (p.team === S.us ? 1 : S.diff) * (p.stun > 0 ? .2 : 1);

/* ---------------- live play ---------------- */
function live(dt){
  S.t += dt; const O = S.poss, D = 1 - O, d = offDir(), lx = yardToX(S.playStartYard), play = S.play;
  const qb = P(O, 'QB'), rb = P(O, 'RB'), car = S.carrier, onField = S.pl.filter(p => p.on);
  // handoff
  if(S.handT != null && S.t >= S.handT && car === qb && !S.thrown){
    if(play.run != null){ S.carrier = rb; if(S.us === O) S.user = rb; say(`Handoff to ${rb.name.split(' ')[1]}.`); }
    else say('Play action fake…');
    S.handT = null;
  }
  const userCtl = S.user && S.user.on ? S.user : null, iv = userCtl ? inputVec() : null;
  for(const p of onField){
    if(p.down){ p.vx *= .8; p.vz *= .8; continue; }
    p.stun = Math.max(0, (p.stun || 0) - dt); p.juke = Math.max(0, (p.juke || 0) - dt); p.jcd = (p.jcd || 0) - dt;
    let spd = spdOf(p);
    if(p === userCtl && (iv || p.dive)){
      if(p.dive > 0){ p.dive -= dt; spd *= 1.35; const fx = Math.cos(-p.face), fz = Math.sin(-p.face); move(p, p.x + fx * 5, p.z + fz * 5, spd, dt); if(p.dive <= 0){ p.dive = 0; p.stun = .55; } }
      else if(iv){ move(p, p.x + iv.x * 5, p.z + iv.z * 5, spd * (keys.shift ? 1 : .86), dt); }
      else move(p, p.x, p.z, 0, dt);
    } else ai(p, dt, spd, d, lx);
    if(p.eng){ p.vx *= .15; p.vz *= .15; }
    p.x += p.vx * dt; p.z += p.vz * dt;
    if(p !== S.carrier) p.z = clamp(p.z, -SIDE - 3, SIDE + 3);
  }
  // collisions (soft) — linemen push
  for(let i = 0; i < onField.length; i++) for(let j = i + 1; j < onField.length; j++){ const a = onField[i], b = onField[j], dx = b.x - a.x, dz = b.z - a.z, m = Math.hypot(dx, dz);
    if(m < .8 && m > 0){ const o = (.8 - m) / 2; a.x -= dx / m * o; a.z -= dz / m * o; b.x += dx / m * o; b.z += dz / m * o; } }
  blocking(dt);
  // ball
  const bs = S.ballState;
  if(bs.s === 'held' && S.carrier){ const c = S.carrier; ball.position.set(c.x + Math.cos(-c.face) * .35, 1.25, c.z + Math.sin(-c.face) * .35); }
  if(bs.s === 'air'){ bs.t += dt; const k = Math.min(1, bs.t / bs.T);
    ball.position.set(bs.fx + (bs.tx - bs.fx) * k, 1.9 + (bs.ty - 1.9) * k + bs.h * 4 * k * (1 - k), bs.fz + (bs.tz - bs.fz) * k); ball.rotation.y = Math.atan2(-(bs.tz - bs.fz), bs.tx - bs.fx); ball.rotation.z += dt * 18;
    if(k >= 1) arrive(); }
  // AI QB decisions
  if(S.carrier === qb && !S.thrown && S.handT == null && play.run == null && !(S.us === O)) aiQB(qb);
  if(S.carrier === qb && !S.thrown && S.us === O && S.t > 6) { /* holding forever: pressure will come */ }
  // tackles
  if(S.carrier && bs.s === 'held'){ const c = S.carrier;
    for(const p of onField){ if(p.team === c.team || p.down || p.stun > 0 || p.eng) continue;
      const r = p.dive > 0 ? 1.9 : 1.15, m = dist(p, c);
      if(m < r){ const chance = (p.dive > 0 ? 9 : 3.6) * (p.rat / c.rat) * (c.juke > 0 ? .3 : 1) * (p.team === S.us ? 1 : S.diff);
        if(Math.random() < chance * dt){ return tackle(p, c); }
        if(c.juke > 0 && m < .9){ p.stun = .7; } } }
    // out of bounds / end zones
    if(Math.abs(c.z) > SIDE){ return dead('out', c); }
    const cy = xToYard(c.x, c.team);
    if(cy >= 100) return touchdown(c);
  }
  if(S.t > 14) dead('whistle', S.carrier);
  record();
}
function blocking(dt){
  const O = S.poss, D = 1 - O;
  const blockers = S.pl.filter(p => p.on && p.team === O && S.carrier !== p && (S.ret || OL.includes(p.role) || (p.blocker && ['TE', 'RB'].includes(p.role))));
  const rushers = S.pl.filter(p => p.on && p.team === D && p.asg && (p.asg.t === 'rush' || (S.carrier && S.carrier.role !== 'QB')));
  for(const r of rushers){ if(r.eng && (Math.random() < dt * .45 * (r.rat / r.eng.rat) || dist(r, r.eng) > 1.8)) { r.eng.engT = 0; r.eng = null; } }
  for(const b of blockers){
    let best = null, bd = 7; for(const r of rushers){ const m = dist(b, r); if(m < bd && (!r.eng || r.eng === b)){ bd = m; best = r; } }
    if(best && bd < 1.2 && !best.eng && S.t > .1){ best.eng = b; }
  }
}
function ai(p, dt, spd, d, lx){
  const O = S.poss, c = S.carrier, bs = S.ballState, qb = P(O, 'QB');
  if(p.team === O){
    if(p === c){                                                   // ball carrier: run to daylight
      if(p.role === 'QB' && S.handT != null){ move(p, p.x - d * .6, p.z, 2, dt); return; }
      if(p.role === 'QB' && !S.thrown && S.play.run == null && xToYard(p.x) < S.playStartYard){ const drop = lx - d * (S.play.pa ? 7.5 : 6); move(p, drop, S.ballZ, spd * .8, dt); return; }
      const ahead = S.pl.filter(q => q.on && q.team !== O && !q.down && (q.x - p.x) * d > -1 && dist(q, p) < 7);
      let tz = p.z; if(S.play.run === 1 && S.t < 1.6) tz = S.ballZ + (S.stretchSide || (S.stretchSide = Math.random() < .5 ? -1 : 1)) * 14;
      for(const q of ahead){ tz += (p.z - q.z >= 0 ? 1 : -1) * (7 - dist(q, p)) * 1.4; }
      move(p, p.x + d * 8, clamp(tz, -SIDE + 2, SIDE - 2), spd * (ahead.length ? 1 : .97), dt); return;
    }
    if(p.role === 'RB' && S.play.run != null && S.handT != null){ move(p, lx - d * 2.2, S.ballZ, spd * .7, dt); return; }
    if(p.role === 'RB' && S.play.pa && S.t < .9){ move(p, lx + d * 1, S.ballZ - 1, spd * .7, dt); return; }
    if(p.blocker || OL.includes(p.role)){                           // pass/run block
      if(p.eng0){}
      const tgt = S.pl.find(r => r.eng === p);
      if(tgt){ move(p, tgt.x - d * .6, tgt.z, spd * .5, dt); return; }
      if(c && c !== qb){ const near = S.pl.filter(q => q.on && q.team !== O && !q.eng).sort((a, b) => d2(a, c) - d2(b, c))[0]; if(near) move(p, near.x, near.z, spd * .85, dt); return; }
      const near = S.pl.filter(q => q.on && q.team !== O && q.asg && q.asg.t === 'rush' && !q.eng).sort((a, b) => d2(a, p) - d2(b, p))[0];
      if(near && dist(near, p) < 6) move(p, (near.x + qb.x) / 2, (near.z + qb.z) / 2, spd * .7, dt); else move(p, lx - d * 2, p.z, spd * .4, dt);
      return;
    }
    if(p.route){                                                   // run the route
      if(bs.s === 'air' && bs.tgt === p){ move(p, bs.tx, bs.tz, spd, dt); return; }
      if(c && c !== qb && c !== p){ const near = S.pl.filter(q => q.on && q.team !== O && !q.down).sort((a, b) => d2(a, c) - d2(b, c))[0]; if(near) move(p, near.x, near.z, spd * .8, dt); return; }
      const w = p.route[p.ri];
      if(w){ move(p, w.x, w.z, spd, dt); if(dist(p, w) < 1.1) p.ri++; }
      else if(['go', 'seam', 'post', 'corner', 'wheel'].includes(p.rt)) move(p, p.x + d * 8, p.z, spd, dt);
      else { const open = S.pl.filter(q => q.on && q.team !== O).sort((a, b) => d2(a, p) - d2(b, p))[0]; move(p, p.x, p.z + (open && dist(open, p) < 3 ? (p.z > open.z ? 2 : -2) : 0), spd * .5, dt); }
      return;
    }
    move(p, p.x, p.z, 0, dt); return;
  }
  // ----- defense -----
  if(c && (c.role !== 'QB' || (xToYard(c.x) > S.playStartYard + 1)) && !(bs.s === 'air')){
    const t = Math.min(dist(p, c) / spd, .7); move(p, c.x + c.vx * t, c.z + c.vz * t, spd, dt); return; }
  if(bs.s === 'air'){ const m = Math.hypot(bs.tx - p.x, bs.tz - p.z); if(m < 14 && p.asg.t !== 'rush'){ move(p, bs.tx, bs.tz, spd, dt); return; } }
  const a = p.asg || { t:'zone', x:p.x, z:p.z };
  if(a.t === 'rush' || a.t === 'box' && S.t > .6 && S.play.run == null){ if(c) move(p, c.x, c.z, spd * (a.t === 'rush' ? 1 : .8), dt); return; }
  if(a.t === 'box'){ move(p, lx + d * 2.5, S.ballZ + (p.z - S.ballZ) * .5, spd * .6, dt); return; }
  if(a.t === 'spy'){ move(p, (qb.x + lx) / 2 + d * 5, qb.z, spd * .75, dt); return; }
  if(a.t === 'man' && a.tgt){ const r = a.tgt, lag = .28 * (r.rat / p.rat) / S.diff * (p.team === S.us ? 1 : 1);
    move(p, r.x + r.vx * lag + d * 1.2, r.z + r.vz * lag, spd, dt); return; }
  if(a.t === 'zone'){ const rs = S.pl.filter(q => q.on && q.team === S.poss && q.route && Math.hypot(q.x - a.x, q.z - a.z) < 9).sort((u, v) => Math.hypot(u.x - a.x, u.z - a.z) - Math.hypot(v.x - a.x, v.z - a.z));
    if(rs[0]) move(p, rs[0].x + d * 1.5, rs[0].z, spd * .92, dt); else move(p, a.x, a.z, spd * .8, dt); }
}
function aiQB(qb){
  const pressure = S.pl.some(p => p.on && p.team !== S.poss && !p.eng && dist(p, qb) < 2.5);
  if(S.t < S.aiRead && !(pressure && S.t > 1)) return;
  const rec = S.pl.filter(p => p.on && p.team === S.poss && p.route && ELIG.includes(p.role));
  let best = null, bs = -1e9;
  for(const r of rec){ const cov = Math.min(...S.pl.filter(q => q.on && q.team !== S.poss).map(q => dist(q, r))), depth = (r.x - qb.x) * offDir();
    const sc = cov * 2.2 + Math.min(depth, 25) * .18 - (depth < 2 ? 3 : 0); if(sc > bs){ bs = sc; best = r; } }
  if(best && (bs > 5.5 || S.t > 3.4 || pressure)) throwTo(qb, best);
}
function throwTo(qb, r){
  const m0 = Math.hypot(r.x - qb.x, r.z - qb.z), T = m0 / 24 + .2;
  const pressure = S.pl.some(p => p.on && p.team !== S.poss && !p.eng && dist(p, qb) < 2.5);
  const err = (1.15 - qb.rat / 100) * 2.2 * (pressure ? 1.8 : 1) + m0 / 60;
  const tx = r.x + r.vx * T + rnd(-err, err), tz = r.z + r.vz * T + rnd(-err, err);
  S.ballState = { s:'air', t:0, T, fx:qb.x, fz:qb.z, tx, tz, ty:1.3, h:Math.min(9, 1 + m0 * .09), tgt:r, from:qb };
  S.thrown = true; S.carrier = null; qb.st.att++; showIcons(false);
  if(S.us === S.poss) S.user = r;
  say(`${qb.name.split(' ')[1]} throws for ${r.name.split(' ')[1]}…`);
}
function arrive(){
  const b = S.ballState, r = b.tgt, spot = { x:b.tx, z:b.tz };
  const dr = dist(r, spot), defs = S.pl.filter(p => p.on && p.team !== S.poss && !p.down).sort((a, c) => d2(a, spot) - d2(c, spot)), dd = defs[0] ? dist(defs[0], spot) : 99;
  if(Math.abs(spot.z) > SIDE || xToYard(spot.x) > 110){ return incomplete('Overthrown, out of play.'); }
  if(dr > 2.3){ if(dd < 1.3 && Math.random() < .35) return intercept(defs[0]); return incomplete(`Incomplete, ${r.name.split(' ')[1]} couldn't get there.`); }
  if(dd < 1.6){ const roll = Math.random(); if(roll < .16 * (defs[0].rat / r.rat) * (defs[0].team === S.us ? 1 : S.diff)) return intercept(defs[0]);
    if(roll < .5){ if(Math.random() < .22 && xToYard(spot.x) - S.playStartYard > 6) S.pi = { t:1 - S.poss, spot:clamp(Math.round(xToYard(spot.x)), 1, 99), name:'Pass interference', auto:true, who:defs[0] };
      return incomplete(`Broken up by ${defs[0].name.split(' ')[1]}!`); } }
  else if(Math.random() > .93 + (r.rat - 80) / 400) return incomplete(`Dropped by ${r.name.split(' ')[1]}!`);
  S.carrier = r; S.ballState = { s:'held' }; r.st.catches++; b.from.st.comp++;
  if(S.us === S.poss) S.user = r;
  say(`Caught by ${r.name}!`);
}
function incomplete(msg){ say(msg); S.ballState = { s:'dead' }; ball.position.y = .15; dead('inc'); }
function intercept(p){
  S.carrier = p; S.ballState = { s:'held' }; p.st.int++; S.turnover = true; S.stats.to[S.poss]++;
  if(p.team === S.us) S.user = p;
  banner('INTERCEPTED!', team(p.team).color); say(`<b>PICKED OFF</b> by ${p.name}!`); S.big = true;
}
function tackle(by, c){
  by.st.tkl++; c.down = true; by.down = true;
  if(c.role === 'QB' && !S.thrown && c.team === S.poss && xToYard(c.x) < S.playStartYard){ by.st.sack++; S.sack = true; banner('SACK!', team(by.team).color); say(`<b>SACK!</b> ${by.name} brings him down.`); S.big = true; }
  else say(`${c.name.split(' ')[1]} brought down by ${by.name.split(' ')[1]}.`);
  dead('tackle', c);
}
function touchdown(c){
  c.st.td++; S.score[c.team] += 6; S.big = true; S.td = c.team;
  banner('TOUCHDOWN!', team(c.team).color); say(`<b>TOUCHDOWN ${team(c.team).name.toUpperCase()}!</b> ${c.name} scores!`); dead('td', c);
}

/* ---------------- end of play ---------------- */
function dead(kind, c){
  if(S.phase !== 'live') return;
  if(!S.ret && S.two == null && kind !== 'td' && !S.turnover && !S.sack){
    const O = S.poss, gain = c ? xToYard(c.x, O) - S.playStartYard : 0, rr = Math.random();
    if(kind === 'inc' && S.pi) S.pen = S.pi;
    else if(gain > 4 && rr < .05) S.pen = { t:O, yds:10, name:'Holding', who:pick(S.pl.filter(p => p.on && p.team === O && OL.includes(p.role))) };
    else if(S.thrown && rr > .975) S.pen = { t:1 - O, yds:5, name:'Defensive holding', auto:true, who:pick(S.pl.filter(p => p.on && p.team !== O && ['CB1', 'CB2', 'SS', 'FS'].includes(p.role))) };
    if(S.pen) flag(c ? c.x : yardToX(S.playStartYard), c ? c.z : 0);
  }
  S.pi = null;
  S.phase = 'dead'; S.t = 0; S.result = { kind, x:c ? c.x : null, team:c ? c.team : S.poss, carrier:c };
  if(c && kind !== 'td'){ c.mesh.rotation.z = (DIRS[c.team]) * -1.2; }
}
function resolve(){
  const r = S.result, O = S.poss, start = S.playStartYard;
  if(S.two != null){ const t = S.two; S.two = null; S.turnover = false;
    if(r.kind === 'td'){ S.score[r.team] -= 4; lower('2-POINT', r.team === t ? 'Conversion GOOD!' : 'Defensive two points!', '', team(r.team).color); }
    else lower('2-POINT', 'Conversion fails', '', '#64748b');
    bug(); return kickoff(1 - t); }
  if(S.ret && r.kind !== 'td'){ const k = S.ret; S.ret = null; const ny = r.x == null ? 25 : xToYard(r.x, O);
    const y = ny < 1 ? 20 : clamp(ny, 1, 99), gain = Math.round(y - start); if(r.carrier) r.carrier.st.ret = (r.carrier.st.ret || 0) + gain;
    S.yard = y; S.down = 1; S.togo = Math.min(10, 100 - y); S.ballZ = clamp(r.carrier ? r.carrier.z : 0, -HASH, HASH); tickClock(k === 'kickoff' ? 6 : 4);
    lower(k === 'kickoff' ? 'KICK RETURN' : 'PUNT RETURN', `${gain} yards`, `${team(O).city} ball on the ${y > 50 ? team(1 - O).abbr + ' ' + Math.round(100 - y) : Math.round(y)}`, team(O).color);
    if(gain >= 30) S.big = true; return endPlay(); }
  if(S.ret) S.ret = null;
  if(S.pen){ const pn = S.pen; S.pen = null; return enforce(pn); }
  if(r.kind !== 'td' && r.kind !== 'inc' && !S.turnover && r.x != null && xToYard(r.x, O) <= 0){ S.score[1 - O] += 2; banner('SAFETY!', team(1 - O).color); say('<b>SAFETY!</b> Two points.'); tickClock(6); if(S.ot) return endGame(); return kickoff(O); }
  let used = r.kind === 'inc' || r.kind === 'out' ? 7 : rnd(24, 36);
  S.drive.plays++;
  if(r.kind === 'td'){ S.turnover = false; tickClock(6); S.phase = 'pat-wait'; return afterTD(r.team); }
  if(S.turnover){ S.turnover = false; const ny = clamp(xToYard(r.x, r.team), 1, 99); const y = ny < 1 ? 20 : ny;
    tickClock(used); S.poss = r.team; S.yard = xToYard(r.x, r.team) <= 0 ? 20 : y; S.down = 1; S.togo = 10; S.ballZ = clamp(ball.position.z, -HASH, HASH);
    lower('TURNOVER', `${team(S.poss).city} ball`, 'Interception', team(S.poss).color); return endPlay(); }
  if(r.x == null) r.kind = 'inc';
  let ny = r.kind === 'inc' ? start : clamp(xToYard(r.x, O), 1, 99);
  const gain = Math.round(ny - start);
  if(r.carrier && r.kind !== 'inc'){ const c = r.carrier; if(S.thrown){ c.st.rec += gain; const q = P(O, 'QB'); q.st.pass += gain; } else c.st.rush += gain; }
  S.stats.yds[O] += r.kind === 'inc' ? 0 : gain; S.drive.yds += gain;
  if(r.kind !== 'inc' && r.carrier) S.ballZ = clamp(r.carrier.z, -HASH, HASH);
  S.yard = ny; S.togo -= r.kind === 'inc' ? 0 : gain;
  if(gain >= 20) { lower('BIG PLAY', `${gain}-yard gain`, r.carrier ? r.carrier.name : '', team(O).color); S.big = true; }
  if(S.togo <= 0){ S.down = 1; S.togo = Math.min(10, 100 - S.yard); S.stats.fd[O]++; if(gain < 20) lower('FIRST DOWN', team(O).city, `${gain} yards on the play`, team(O).color); }
  else { S.down++; if(S.down > 4){ say('⛔ Turnover on downs!'); lower('TURNOVER ON DOWNS', `${team(1 - O).city} take over`, '', team(1 - O).color); S.poss = 1 - O; S.yard = 100 - S.yard; S.down = 1; S.togo = 10; } }
  tickClock(used); endPlay();
}
/* yellow flag on the field + penalty graphics; enforce from the previous spot */
let flagMesh = null;
function flag(x, z){
  if(!flagMesh){ flagMesh = new THREE.Mesh(new THREE.BoxGeometry(.35, .06, .35), new THREE.MeshStandardMaterial({ color:'#facc15', emissive:'#a16207' })); scene.add(flagMesh); }
  flagMesh.position.set(x + rnd(-2, 2), .05, clamp(z + rnd(-2, 2), -SIDE, SIDE)); flagMesh.visible = true; banner('🚩 FLAG', '#ca8a04');
}
function enforce(pn){
  const O = S.poss, start = S.yard, offFoul = pn.t === O, num = pn.who ? '#' + pn.who.num + ' ' : '';
  if(pn.pre) flag(yardToX(start), S.ballZ);
  let y;
  if(offFoul) y = start - pn.yds < 1 ? Math.max(1, Math.round(start / 2)) : start - pn.yds;
  else if(pn.spot) y = pn.spot;
  else y = start + pn.yds > 99 ? Math.round(start + (100 - start) / 2) : start + pn.yds;
  const moved = Math.round(Math.abs(y - start));
  S.yard = y; S.togo += offFoul ? moved : -moved;
  if(!offFoul && (pn.auto || S.togo <= 0)){ S.down = 1; S.togo = Math.min(10, 100 - y); }
  if(S.togo > 99 - y) S.togo = Math.min(S.togo, 100 - y);
  const call = `${pn.name}, ${team(pn.t).abbr} ${num}`.trim();
  lower('PENALTY', call, `${moved} yards${pn.pre ? '' : ', from the previous spot'}${!offFoul && (pn.auto || S.down === 1) ? ' · automatic first down' : ', replay the down'}`, '#facc15');
  say(`🚩 <b>Flag on the play.</b> ${call}. ${moved} yards.`); if(pn.who) pn.who.st.pen = (pn.who.st.pen || 0) + 1;
  S.stats.pen = S.stats.pen || [[0, 0], [0, 0]]; S.stats.pen[pn.t][0]++; S.stats.pen[pn.t][1] += moved;
  tickClock(pn.pre ? 0 : 6); endPlay();
}
function endPlay(){ if(flagMesh) setTimeout(() => { if(flagMesh && S && S.phase !== 'live') flagMesh.visible = false; }, 2500); S.sack = false; if(!S.over) toCall(); }
function afterTD(t){
  if(S.over) return;
  if(S.ot){ return endGame(); }
  if(t === S.us){ S.phase = 'pat'; bug();
    panel(`<h2>🏈 Extra point</h2><div class="calls"><button class="call" data-c="xp"><b>🦵 Kick the PAT</b><small>+1 · almost automatic</small></button><button class="call" data-c="two"><b>💪 Go for 2</b><small>+2 · run a play from the 2</small></button></div>`);
    $('panel').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { panel(''); if(b.dataset.c === 'xp') pat(t); else twoPt(t); });
  } else { const behind = S.score[t] < S.score[1 - t] && S.q >= 4; if(behind && S.score[1 - t] - S.score[t] === 2) twoPt(t); else pat(t); }
}
function pat(t){ if(Math.random() < .95){ S.score[t]++; lower('PAT', 'Extra point is good', '', team(t).color); } else lower('PAT', 'NO GOOD!', 'The kick sails wide', '#64748b'); bug(); kickoff(1 - t); }
function twoPt(t){ S.two = t; S.poss = t; S.yard = 98; S.down = 1; S.togo = 2; S.ballZ = 0;
  if(t === S.us){ S.phase = 'call'; setupFormation(); showOffCall(); } else { S.aiPlay = pick(['inside', 'slants', 'curl']); S.phase = 'call'; setupFormation(); showDefCall(); } }
function tickClock(sec){
  S.clock -= sec;
  if(S.clock <= 0){
    if(S.ot){ return endGame(); }
    if(S.q === 2){ S.q = 3; S.clock = S.qlen; S.halfFlip = true; lower('HALFTIME', `${team(1).abbr} ${S.score[1]} · ${team(0).abbr} ${S.score[0]}`, 'Second half kickoff', '#facc15'); }
    else if(S.q === 4){ if(S.score[0] === S.score[1]){ S.ot = true; S.clock = Math.min(600, S.qlen); lower('OVERTIME', 'Sudden death', 'Next score wins', '#ef4444'); S.otFlip = true; } else return endGame(); }
    else { lower(`END OF ${['1ST', '2ND', '3RD'][S.q - 1]}`, `${team(1).abbr} ${S.score[1]} · ${team(0).abbr} ${S.score[0]}`, '', '#facc15'); S.q++; S.clock = S.qlen; }
  }
}

/* ---------------- special teams ---------------- */
function special(k){
  panel(''); setupFormation();
  if(k === 'punt'){ const land = clamp(S.yard + rnd(36, 48), 0, 120), ny = land >= 100 ? 20 : 100 - land, kicker = S.poss, fz = rnd(-10, 10), from = yardToX(S.yard - 12);
    tickClock(8);
    if(land < 100){ setupReturn(1 - kicker, ny, fz, 9); }
    flyBall(from, S.ballZ, yardToX(Math.min(land, 105), kicker), fz, 18, 4.2, () => {
      if(land >= 100){ say('Punt into the end zone. Touchback.'); lower('PUNT', 'Touchback', `${team(1 - kicker).city} ball on the 20`, team(kicker).color); S.poss = 1 - kicker; S.yard = 20; S.down = 1; S.togo = 10; S.ballZ = 0; return toCall(); }
      if(S.poss !== S.us && Math.random() < .35){ say(`${P(S.poss, 'RB').name.split(' ')[1]} signals for the fair catch.`); lower('PUNT', 'Fair catch', `${team(S.poss).city} ball on the ${Math.round(S.yard)}`, team(kicker).color); S.down = 1; S.togo = 10; S.ballZ = 0; return toCall(); }
      startReturn('punt'); }); return; }
  if(k === 'fg'){ const dist = Math.round(100 - S.yard + 17);
    if(S.poss === S.us){ S.phase = 'kickmeter'; S.km = { t:0, dist }; $('meter').style.display = 'block'; $('help').textContent = 'Press Space when the needle is in the green'; return; }
    return kickFG(dist, rnd(.55, 1)); }
}
function kickMeterStop(){ const v = Math.abs(Math.sin(S.km.t * 2.6)); $('meter').style.display = 'none'; $('help').textContent = ''; kickFG(S.km.dist, 1 - v); }
function kickFG(dist, acc){
  const prob = clamp(1.25 - dist / 58, .15, .99) * (.45 + .55 * acc), good = Math.random() < prob, d = offDir();
  const side = good ? rnd(-2, 2) : (Math.random() < .5 ? -1 : 1) * rnd(3.5, 7);
  flyBall(yardToX(S.yard - 7), S.ballZ, d * 61, side, good ? 6 : 4, 2.2, () => {
    if(good){ S.score[S.poss] += 3; banner(`IT'S GOOD! ${dist} YARDS`, team(S.poss).color); say(`The ${dist}-yard field goal is good!`); bug(); if(S.ot) return endGame(); tickClock(6); kickoff(1 - S.poss); }
    else { banner('NO GOOD!', '#64748b'); say(`The ${dist}-yard try is no good.`); tickClock(6); const ny = Math.max(20, 100 - (S.yard - 7)); S.poss = 1 - S.poss; S.yard = ny; S.down = 1; S.togo = 10; S.ballZ = 0; toCall(); } bug(); });
}
function flyBall(fx, fz, tx, tz, h, T, done){ S.phase = 'kick'; S.fly = { fx, fz, tx, tz, h, T, t:0, done }; }

/* ---------------- replays ---------------- */
function record(){ if((S.fr = (S.fr || 0) + 1) % 2) return; S.frames.push({ p:S.pl.filter(p => p.on).map(p => [p, p.x, p.z, p.face, p.down]), b:ball.position.clone() }); }
function startReplay(){
  if(S.frames.length < 20){ return resolve(); }
  S.phase = 'replay'; S.rep = { i:0 }; $('rep').style.display = 'block'; panel('');
}
function endReplay(){ $('rep').style.display = 'none'; S.big = false; resolve(); }

/* ---------------- end of game ---------------- */
function endGame(){
  S.over = true; S.phase = 'final'; const [h, a] = S.teams, w = S.score[0] > S.score[1] ? 0 : S.score[1] > S.score[0] ? 1 : -1;
  const pog = S.pl.map(p => ({ p, v:p.st.pass * .04 + p.st.rush * .1 + p.st.rec * .1 + p.st.td * 6 + p.st.tkl * .8 + p.st.sack * 3 + p.st.int * 5 })).sort((x, y) => y.v - x.v)[0].p;
  const line = p => p.role === 'QB' ? `${p.st.comp}/${p.st.att}, ${p.st.pass} yds, ${p.st.td} TD` : p.side === 'D' ? `${p.st.tkl} tackles, ${p.st.sack} sacks, ${p.st.int} INT` : `${p.st.rush + p.st.rec} yds, ${p.st.td} TD`;
  panel(`<div class="intro"><div class="gsn">GSN · FINAL${S.ot ? ' / OT' : ''}</div><h2>${w < 0 ? 'Tie game' : esc(team(w).city) + ' win!'}</h2>
    <div class="vs"><div style="--c:${a.color}"><img class="lg" src="${LOGO(a)}" alt=""><b>${esc(a.abbr)}</b><small>${S.score[1]}</small></div><span>–</span><div style="--c:${h.color}"><img class="lg" src="${LOGO(h)}" alt=""><b>${esc(h.abbr)}</b><small>${S.score[0]}</small></div></div>
    <table><tr><th></th><th>${esc(a.abbr)}</th><th>${esc(h.abbr)}</th></tr><tr><td>Total yards</td><td>${S.stats.yds[1]}</td><td>${S.stats.yds[0]}</td></tr><tr><td>First downs</td><td>${S.stats.fd[1]}</td><td>${S.stats.fd[0]}</td></tr><tr><td>Penalties</td><td>${(S.stats.pen || [[0,0],[0,0]])[1].join('-')}</td><td>${(S.stats.pen || [[0,0],[0,0]])[0].join('-')}</td></tr><tr><td>Turnovers</td><td>${S.stats.to[1]}</td><td>${S.stats.to[0]}</td></tr></table>
    <div class="gsn" style="margin-top:10px">⭐ PLAYER OF THE GAME</div><p><b>${esc(pog.name)}</b> (${esc(team(pog.team).abbr)} ${pog.role.replace(/\d/, '')}) · ${line(pog)}</p>
    <button class="go" onclick="location.reload()">Play again</button> <a class="go ghost" href="../index.html">Back to the arcade</a></div>`);
  if(window.GXY) try{ GXY.event('youfl27', 'games'); if(w === S.us) GXY.event('youfl27', 'wins'); }catch(e){}
  bug();
}

/* ---------------- camera ---------------- */
function updateCam(dt){
  let fx = yardToX(S.yard), fz = S.ballZ;
  if(S.phase === 'live' || S.phase === 'dead'){ fx = ball.position.x; fz = ball.position.z; }
  if(S.phase === 'kick' && S.fly){ fx = ball.position.x; fz = ball.position.z * .5; }
  let want, look;
  if(S.phase === 'intro' || S.phase === 'final'){ const a = performance.now() / 9000; want = new THREE.Vector3(Math.cos(a) * 95, 38, Math.sin(a) * 62); look = new THREE.Vector3(0, 0, 0); }
  else if(S.phase === 'replay'){ const f = S.frames[Math.min(S.rep.i | 0, S.frames.length - 1)]; want = new THREE.Vector3(f.b.x - 6, 3.2, f.b.z + 16); look = f.b.clone(); }
  else if(camMode === 'broadcast'){ want = new THREE.Vector3(fx, 15, 31 + fz * .25); look = new THREE.Vector3(fx, 0, fz * .5 - 2); }
  else { const d = offDir(); want = new THREE.Vector3(fx - d * 16, 9.5, fz * .8); look = new THREE.Vector3(fx + d * 12, 0, fz * .8); }
  const k = S.phase === 'replay' ? 1 : Math.min(1, dt * 3);
  camPos.lerp(want, k); camLook.lerp(look, k); cam.position.copy(camPos); cam.lookAt(camLook);
}

/* ---------------- main loop ---------------- */
function frame(){ step(Math.min(.05, clock.getDelta()), true); }
function step(dt, draw){
  if(!S){ if(draw) R.render(scene, cam); return; }
  if(!S.paused){
    if(S.phase === 'presnap' && S.poss !== S.us){ S.autoSnap -= dt; if(S.autoSnap <= 0) snap(); }
    if(S.phase === 'live') live(dt);
    else if(S.phase === 'dead'){ S.t += dt; for(const p of S.pl) if(p.on){ p.vx *= .9; p.vz *= .9; p.x += p.vx * dt; p.z += p.vz * dt; }
      if(S.t > 1.4){ if(S.big) startReplay(); else resolve(); } }
    else if(S.phase === 'replay'){ S.rep.i += dt * 30 * .55; const f = S.frames[Math.floor(S.rep.i)];
      if(!f){ endReplay(); } else { for(const [p, x, z, face, dn] of f.p){ p.mesh.position.set(x, 0, z); p.mesh.rotation.set(0, face, dn ? DIRS[p.team] * -1.2 : 0); } ball.position.copy(f.b); } }
    else if(S.phase === 'kick'){ const F = S.fly; F.t += dt; const k = Math.min(1, F.t / F.T); ball.position.set(F.fx + (F.tx - F.fx) * k, .5 + F.h * 4 * k * (1 - k) + k * 3, F.fz + (F.tz - F.fz) * k); ball.rotation.x += dt * 12;
      if(k >= 1){ S.fly = null; F.done(); } }
    else if(S.phase === 'kickmeter'){ S.km.t += dt; const v = Math.sin(S.km.t * 2.6); $('needle').style.left = (50 + v * 48) + '%'; }
    if(S.halfFlip && S.phase === 'call'){ S.halfFlip = false; kickoff(1 - S.firstPoss); }
    if(S.otFlip && S.phase === 'call'){ S.otFlip = false; kickoff(Math.random() < .5 ? 0 : 1); }
    // meshes
    if(S.phase !== 'replay') for(const p of S.pl){ if(!p.on) continue; const sp = Math.hypot(p.vx, p.vz);
      if(sp > .4) p.face = Math.atan2(-p.vz, p.vx);
      p.mesh.position.set(p.x, 0, p.z); if(!p.down) p.mesh.rotation.set(0, p.face, 0); else p.mesh.rotation.y = p.face;
      animatePlayer(p.mesh, p.down ? 0 : sp, dt, S.phase === 'presnap' && (OL.includes(p.role) || DL.includes(p.role)));
      if(p.ic.visible) p.ic.position.set(p.x, 3, p.z); }
    const u = S.user; ring.visible = !!u && u.on && ['presnap', 'live'].includes(S.phase); if(ring.visible) ring.position.set(u.x, .05, u.z);
  }
  if(S.phase === 'live' || S.phase === 'presnap') bug();
  updateCam(dt); if(draw) R.render(scene, cam);
}

window.Y27 = { kickoff:() => { if(S.phase === 'intro'){ panel(''); kickoff(S.firstPoss); } }, _S:() => S, _run(sec, fn){ for(let t = 0; t < sec; t += 1 / 30){ step(1 / 30, false); if(fn) fn(); } } };
