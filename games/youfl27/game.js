/* YOUFL '27 — 3D football. Play-calling + live control (pass, run, tackle), full rules, YOUFL Network broadcast layer.
   Home (team 0) always attacks +X, away (team 1) attacks -X. Yard lines are measured from the offense's own goal (0..100). */
import * as THREE from 'three';
import { TEAMS } from './teams.js';
import { recordGame, statsHub, challengeHub, cardHub, onlineHub } from './extra.js';
import { GFX, FIELD, makeRenderer, buildWorld, makePlayer, animatePlayer, makeBall, drawJumbo, LOGO, LEAGUE, kitPreview, KITS } from './world.js';
import { FORMS, ROUTES, PLAYS, DEFS, ZONES, MAN, ROUTE_CYCLE, styleOf, playArt, aiOffCall as pbOff, aiDefCall as pbDef } from './playbook.js';
import { stadiumOf, conditions, wxText } from './stadium.js';
import { audioInit, crowd, roar, groan, whistle, music, setMute, isMuted } from './audio.js';
import { franchiseHub } from './franchise.js';
import { XF, assignXF, xf, xfList, xfEvent, planDay, quarterWeather, snowTick, wxSpeed } from './gameday.js';
import { proHub } from './pro.js';
import { initNet, bug as netBug, say, lower, banner, analyst, crawlInit, crawlTick, pregame, halftime, postgame } from './net.js';

const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.floor(Math.random() * a.length)];
const hash = s => { let h = 7; for(const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const SIDE = 26.65, HASH = 3.08;
const DIRS = [1, -1], ORD = ['1st', '2nd', '3rd', '4th'], last = n => (n || '').split(' ').pop();
const FN = ['Jaylen','Marcus','Derek','Tyrell','Cody','Xavier','Deshawn','Trent','Brock','Malik','Cooper','Jaxon','Cameron','Aaron','Isaiah','Diego','Mason','Tavon','Reggie','Caleb','Darius','Owen','Andre','Lamar','Elijah','Rashad','Quinn','Nico','Bryce','Dante'];
const LN = ['Carter','Brooks','Sanders','Hayes','Woods','Ellis','Grant','Foster','Reed','Cross','Malone','Vance','Boone','Rivers','Steele','Cruz','Ramsey','Okafor','Bishop','Whitfield','Price','Holloway','Mercer','Dupree','Lockett','Stroud','Banks','Ferrell','Tate','Wilder'];

/* ---------------- formations + plays ---------------- */
const OFF = { QB:[-4.5, 0], RB:[-5, -2.2], WR1:[-1, -20], WR2:[-1, 20], WR3:[-1.5, -11], TE:[-1, 6.4], LT:[-.9, -4.4], LG:[-.9, -2.2], C:[-.9, 0], RG:[-.9, 2.2], RT:[-.9, 4.4] };
const DEF = { LE:[1.2, -5.6], DT1:[1.2, -1.6], DT2:[1.2, 1.6], RE:[1.2, 5.6], OLB1:[5, -7], MLB:[5, 0], OLB2:[5, 7], CB1:[6, -20], CB2:[6, 20], FS:[13, -5], SS:[10, 7] };
const RAT = { QB:'pass', RB:'run', WR1:'catch', WR2:'catch', WR3:'catch', TE:'catch' };
const SPEED = { QB:7.4, RB:8.9, WR1:9.3, WR2:9.2, WR3:9.1, TE:8.2, LT:6.3, LG:6.3, C:6.3, RG:6.3, RT:6.3, LE:7.2, DT1:6.6, DT2:6.6, RE:7.2, OLB1:8.3, MLB:8.1, OLB2:8.3, CB1:9.3, CB2:9.2, FS:8.9, SS:8.8 };
const OL = ['LT', 'LG', 'C', 'RG', 'RT'], DL = ['LE', 'DT1', 'DT2', 'RE'], ELIG = ['WR1', 'WR2', 'WR3', 'TE', 'RB'];

/* ---------------- state ---------------- */
let xfRings = [];
let R, scene, cam, W3, ball, S = null, clock = new THREE.Clock(), keys = {}, camMode = localStorage.y27_cam || 'broadcast', camPos = new THREE.Vector3(0, 30, -60), camLook = new THREE.Vector3();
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
  const wake = () => { audioInit(); if(!S || ['intro', 'final', 'half', 'tut'].includes(S.phase)) music(true); }; addEventListener('pointerdown', wake, { once:true }); addEventListener('keydown', wake, { once:true });
  applyA11y(); padLoop(); touchInit();
  menu(location.hash === '#tut' ? (history.replaceState(null, '', location.pathname), 'tut') : 'home');
}
import { riftOpen } from './extra.js';
function jerseySVG(t, home, label){ return `<figure class="uni">${kitPreview(t, home, 10 + hash(t.abbr) % 80, 'Player ' + (home ? 'Home' : 'Away'))}<figcaption>${esc(t.city)} ${esc(t.name)} · ${label}</figcaption></figure>`; }
const CONTROLS = [
  ['Before the snap', [['Space', 'Snap the ball'], ['R', 'Audible to a new play'], ['H then 1–5', 'Hot route: change a receiver’s route'], ['T', 'Call a timeout']]],
  ['With the ball', [['W A S D / arrows', 'Run'], ['Shift', 'Sprint'], ['Space', 'Juke'], ['E', 'Spin move']]],
  ['Easy controls (default)', [['Space', 'Snap, then Space again throws to the most open receiver'], ['Space on the play screen', 'Run the Coach’s pick'], ['No keys', 'Your runner keeps running on his own']]],
  ['Passing', [['1–5', 'Throw a bullet to that receiver'], ['Shift + 1–5', 'Throw a lob over the top'], ['Hold a direction', 'Lead the receiver that way']]],
  ['Defense', [['Q', 'Switch to the defender nearest the ball (also automatic)'], ['Space', 'Dive tackle (aims at the ball carrier)'], ['W A S D / arrows', 'Move'], ['R', 'Change the defense before the snap']]],
  ['Controller', [['Left stick / D-pad', 'Move (and move around menus)'], ['A', 'Same as Space'], ['A B X Y RB', 'Throw to receivers 1–5 (Full controls)'], ['B', 'Spin move'], ['X', 'Switch player'], ['Y', 'Hot route'], ['LB (hold)', 'Sprint'], ['RT', 'Timeout'], ['Start / Back', 'Pause / camera']]],
  ['Anytime', [['C', 'Change camera'], ['P / Esc', 'Pause menu'], ['M', 'Sound on/off'], ['Enter', 'Skip a replay']]]];
const ctlHTML = () => `<div class="ctl">${CONTROLS.map(([h, rows]) => `<div><h4>${h}</h4>${rows.map(([k, d]) => `<p><kbd>${k}</kbd><span>${d}</span></p>`).join('')}</div>`).join('')}</div>`;
const TT = () => TEAMS.map((t, i) => ({ ...t, i, rating:72 + hash(t.abbr) % 18 }));
function menu(screen = 'home'){
  const T = TT(), el = $('menu'); el.style.display = 'flex'; music(true); document.body.classList.remove('tut');
  const head = (sub, back) => `<div class="mh">${back ? `<button class="mback" data-go="home">‹ Back</button>` : `<a class="mback" href="../index.html">‹ GXY Arcade</a>`}<img src="${LEAGUE}" alt="" class="lgL"><div><h1>YOUFL <span>'27</span></h1><p class="tag">${sub}</p></div><img class="mnet" src="../assets/logos/youfl-net-mark.png" alt="YOUFL Network"></div>`;
  const wire = () => el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => menu(b.dataset.go));
  if(screen === 'home'){
    const tut = localStorage.y27_tut === 'done';
    el.innerHTML = `<div class="mbox">${head('Presented by the YOUFL Network · Test Build')}
      <div class="hub"><button class="tile big" data-go="play" style="--c:#1f5eff"><span>🏈</span><b>Play Now</b><small>Pick two teams and kick off</small></button>
      <button class="tile" data-go="quick" style="--c:#f97316"><span>⚡</span><b>Quick Game</b><small>One click: 3-minute quarters, Easy controls, Rookie</small></button>
      <button class="tile" data-go="tut" style="--c:#22c55e"><span>🎓</span><b>Learn to Play</b><small>${tut ? 'Done ✓ · run it again anytime' : 'A guided practice game. Start here!'}</small></button>
      <button class="tile" data-go="book" style="--c:#f59e0b"><span>📋</span><b>Playbook</b><small>${PLAYS.length} plays, ${DEFS.length} defenses, 6 team styles</small></button>
      <button class="tile" data-go="fr" style="--c:#ef4444"><span>🏆</span><b>Franchise</b><small>Run a team for 10+ seasons: trades, cap, free agency, draft</small></button>
      <button class="tile" data-go="pro" style="--c:#06b6d4"><span>⭐</span><b>Be a Pro</b><small>Create a player and build a Hall of Fame career</small></button>
      <button class="tile" data-go="cards" style="--c:#eab308"><span>🃏</span><b>Card Mode</b><small>Open packs, build a lineup, play it</small></button>
      <button class="tile" data-go="chal" style="--c:#ec4899"><span>🎯</span><b>Weekly Challenges</b><small>New goals every week · Nexus Season 3</small></button>
      <button class="tile" data-go="stats" style="--c:#10b981"><span>📊</span><b>Stats Hub</b><small>Career totals, records, history</small></button>
      <button class="tile" data-go="online" style="--c:#3b82f6"><span>🌐</span><b>Online Ladder</b><small>Worldwide rankings</small></button>
      <button class="tile" data-go="camp" style="--c:#16a34a"><span>🏋️</span><b>Mini-camp</b><small>Drills with bronze, silver and gold medals</small></button>
      <button class="tile" data-go="theater" style="--c:#0ea5e9"><span>🎬</span><b>Replay Theater</b><small>Rewatch your last games' big plays</small></button>
      <button class="tile" data-go="ctl" style="--c:#a855f7"><span>🎮</span><b>Controls</b><small>Every button, one screen</small></button>
      <button class="tile" data-go="set" style="--c:#64748b"><span>⚙️</span><b>Settings</b><small>Graphics, controls, sound, difficulty</small></button></div></div>`;
    return wire();
  }
  if(screen === 'tut'){ const me = T[+(localStorage.y27_me || 0)], op = T[(+(localStorage.y27_me || 0) + 7) % 32]; el.style.display = 'none'; return start(me, op, 0, 5, 'rookie', true); }
  const ctx = { el, start, back:() => menu('home'), theater:() => menu('theater'), LOGO, esc, TEAMS, head, playArt, roster };
  if(screen === 'stats') return statsHub(ctx);
  if(screen === 'chal') return challengeHub(ctx);
  if(screen === 'cards') return cardHub(ctx);
  if(screen === 'online') return onlineHub(ctx);
  if(screen === 'fr') return franchiseHub(ctx);
  if(screen === 'pro') return proHub(ctx);
  if(screen === 'set'){
    const opt = (key, label, list, def, note) => `<div class="card"><h3>${label}</h3><div class="pills">${list.map(([v, n]) => `<button class="${(localStorage[key] || def) === v ? 'on' : ''}" data-set="${key}" data-v="${v}">${n}</button>`).join('')}</div>${note ? `<p class="hint" style="text-align:left">${note}</p>` : ''}</div>`;
    el.innerHTML = `<div class="mbox fr">${head('Settings', 1)}
      ${opt('y27_gfx', 'Graphics', [['auto', 'Auto'], ['low', 'Fast (Chromebook)'], ['high', 'High']], 'auto', `Auto picks Fast on Chromebooks and slower computers. Right now: <b>${GFX.low ? 'Fast' : 'High'}</b>. The game also lowers resolution by itself if it starts to lag.`)}
      ${opt('y27_side', 'You play (Play Now and Franchise)', [['both', 'Both sides'], ['off', 'Offense only'], ['def', 'Defense only'], ['coach', 'Coach mode']], 'both', 'Offense or defense only: the other side is simmed on the stadium screen. Coach mode: you call every play and watch your team run it.')}
      ${opt('y27_couch', 'Couch 2-player', [['0', 'Off'], ['1', 'On']], '0', 'Player 2 plays the other team with a controller (the AI coach calls their plays). With two controllers, each player uses one. Play Now and Franchise.')}
      ${opt('y27_text', 'Text size', [['1', 'Normal'], ['1.2', 'Large'], ['1.4', 'Extra large']], '1')}
      ${opt('y27_speed', 'Game speed during plays', [['1', 'Normal'], ['.8', 'Slower'], ['.65', 'Slowest']], '1', 'Slows the action so it is easier to react.')}
      ${opt('y27_hc', 'High-contrast markers', [['0', 'Off'], ['1', 'On']], '0', 'Bigger player rings in colorblind-safe cyan and orange.')}
      ${opt('y27_easy', 'Controls', [['1', 'Easy'], ['0', 'Full']], '1', 'Easy: Coach’s pick on Space, Space throws to the open receiver, softer kick meter. Full: pick every play and receiver yourself.')}
      ${opt('y27_mute', 'Sound', [['0', 'On'], ['1', 'Off']], '0', 'You can also press M during a game.')}
      ${opt('y27_diff', 'Difficulty (Play Now)', [['rookie', 'Rookie'], ['pro', 'Pro'], ['allpro', 'All-Pro']], 'pro')}
      ${opt('y27_q', 'Quarter length (Play Now)', [['3', '3 min'], ['5', '5 min'], ['8', '8 min'], ['15', '15 min']], '5')}
      ${opt('y27_cam', 'Starting camera', [['broadcast', 'Broadcast'], ['behind', 'Behind the play']], 'broadcast', 'Press C in a game to switch.')}</div>`;
    el.querySelectorAll('[data-set]').forEach(b => b.onclick = () => { const k = b.dataset.set, v = b.dataset.v; localStorage[k] = v;
      if(k === 'y27_mute') setMute(v === '1'); if(k === 'y27_gfx') return location.reload(); applyA11y(); menu('set'); });
    return wire();
  }
  if(screen === 'quick'){ const me = +(localStorage.y27_me || 0); let op = Math.floor(Math.random() * (T.length - 1)); if(op >= me) op++;
    localStorage.y27_easy = '1'; el.style.display = 'none'; return start(T[me], T[op], 0, 3, 'rookie'); }
  if(screen === 'camp'){ const best = campBest();
    el.innerHTML = `<div class="mbox">${head('Mini-camp', 1)}<div class="hub">${Object.entries(DRILLS).map(([k, d]) => `<button class="tile" data-camp="${k}" style="--c:#16a34a"><span>${d.e}</span><b>${d.n} ${['', '🥉', '🥈', '🥇'][best[k] || 0]}</b><small>${d.d} Best: ${best[k + 's'] ?? 'none yet'}</small></button>`).join('')}</div></div>`;
    el.querySelectorAll('[data-camp]').forEach(b => b.onclick = () => campGo(b.dataset.camp)); return wire(); }
  if(screen === 'theater'){ const L = theaterList();
    el.innerHTML = `<div class="mbox">${head('Replay Theater', 1)}${L.length ? L.map((g, i) => `<div class="card"><h3>${esc(g.title)}</h3><p class="hint" style="text-align:left">${new Date(g.date).toLocaleDateString()} · ${g.hl.length} highlight${g.hl.length > 1 ? 's' : ''}</p><button class="go" data-th="${i}">▶ Watch</button></div>`).join('') : '<p class="hint">No highlights yet. The big plays from your last 2 games are saved here automatically.</p>'}</div>`;
    el.querySelectorAll('[data-th]').forEach(b => b.onclick = () => { const g = L[+b.dataset.th], h = T.find(t => t.abbr === g.h), a = T.find(t => t.abbr === g.a); if(!h || !a) return; el.style.display = 'none'; start(h, a, -1, 1, 'pro', false, { theater:g, kits:g.kits }); }); return wire(); }
  if(screen === 'ctl'){ el.innerHTML = `<div class="mbox">${head('Controls', 1)}${ctlHTML()}<button class="go" data-go="tut">🎓 Practice them in Learn to Play</button></div>`; return wire(); }
  if(screen === 'book'){
    let sty = 0;
    const draw = () => {
      el.innerHTML = `<div class="mbox">${head('Playbook', 1)}<p class="tag" style="text-transform:none;letter-spacing:0">Every team runs one of six playbook styles. ★ marks a style's signature plays, which its AI calls more often.</p>
        <div class="tabs">${['Run', 'Short', 'Medium', 'Deep', 'Play Action', 'Defense'].map((c, i) => `<button class="${i === sty ? 'on' : ''}" data-s="${i}">${c}</button>`).join('')}</div>
        <div class="calls" style="max-height:none;margin-top:10px">${sty === 5 ? DEFS.map(d => `<div class="call def"><i>${d.cat}</i><b>${d.n}</b><small>${d.d}</small></div>`).join('')
          : PLAYS.filter(p => p.cat === ['Run', 'Short', 'Medium', 'Deep', 'Play Action'][sty]).map(p => `<div class="call">${playArt(p)}<i>${p.f}</i><b>${p.n}</b><small>${p.d}</small></div>`).join('')}</div></div>`;
      el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { sty = +b.dataset.s; draw(); }); wire(); };
    return draw();
  }
  // play now
  const sel = { me:+(localStorage.y27_me || 0), opp:+(localStorage.y27_opp || 1), q:+(localStorage.y27_q || 5), diff:localStorage.y27_diff || 'pro', home:localStorage.y27_home !== 'away', pick:'me', time:localStorage.y27_time || 'auto', wx:localStorage.y27_wx || 'auto', kh:'home', ka:'away' };
  const draw = () => {
    const card = (k, lbl) => { const t = T[sel[k]], st = styleOf(TEAMS, t); return `<button class="sel ${sel.pick === k ? 'on' : ''}" data-pk="${k}" style="--c:${t.color}"><small>${lbl}</small><img src="${LOGO(t)}" alt=""><b>${esc(t.city)}</b><span>${esc(t.name)}</span><em>OVR ${t.rating} · ${st.n}</em></button>`; };
    const pills = (k, o) => `<div class="pills">${o.map(([v, n]) => `<button class="${sel[k] === v ? 'on' : ''}" data-p="${k}" data-v='${JSON.stringify(v)}'>${n}</button>`).join('')}</div>`;
    el.innerHTML = `<div class="mbox">${head('Play Now', 1)}
      <div class="matchup">${card('me', 'YOUR TEAM')}<div class="mvs">VS</div>${card('opp', 'OPPONENT')}</div>
      <p class="hint">Picking for: <b>${sel.pick === 'me' ? 'your team' : 'the opponent'}</b> · click a card above to switch</p>
      <div class="grid">${T.map(t => `<button class="tm ${sel[sel.pick] === t.i ? 'on' : ''}" style="--c:${t.color}" data-i="${t.i}"><img class="lg" src="${LOGO(t)}" alt=""><b>${t.abbr}</b><small>${esc(t.city)}</small><i>${t.rating}</i></button>`).join('')}</div>
      <div class="row"><div><h3>You are</h3>${pills('home', [[true, 'Home'], [false, 'Away']])}</div><div><h3>Quarter length</h3>${pills('q', [[3, '3 min'], [5, '5 min'], [8, '8 min'], [15, '15 min']])}</div>
      <div><h3>Difficulty</h3>${pills('diff', [['rookie', 'Rookie'], ['pro', 'Pro'], ['allpro', 'All-Pro']])}</div></div>
      <div class="row"><div><h3>Kickoff time</h3>${pills('time', [['auto', 'Random'], ['day', '1 PM'], ['dusk', '4 PM'], ['night', '8 PM']])}</div><div><h3>Graphics</h3><div class="pills">${[['auto', 'Auto'], ['low', 'Fast (Chromebook)'], ['high', 'High']].map(([v, n]) => `<button class="${GFX.pick === v ? 'on' : ''}" data-gfx="${v}">${n}</button>`).join('')}</div></div><div><h3>Controls</h3><div class="pills"><button class="${localStorage.y27_easy !== '0' ? 'on' : ''}" data-ez="1">Easy</button><button class="${localStorage.y27_easy === '0' ? 'on' : ''}" data-ez="0">Full</button></div></div><div><h3>Weather</h3>${pills('wx', [['auto', 'Forecast'], ['clear', 'Clear'], ['rain', 'Rain'], ['snow', 'Snow'], ['wind', 'Wind'], ['fog', 'Fog']])}</div></div>
      <p class="hint">Venue: <b>${esc(stadiumOf(TEAMS, sel.home ? T[sel.me] : T[sel.opp]).name)}</b> · ${{ dome:'Dome, always 72° inside', retract:'Retractable roof, closes for bad weather', open:'Open air' }[stadiumOf(TEAMS, sel.home ? T[sel.me] : T[sel.opp]).roof]}</p>
      <h3>Uniform locker</h3>${(() => { const me = T[sel.me], op = T[sel.opp], h = sel.home ? me : op, a = sel.home ? op : me;
        const row = (k, t) => `<div class="pills" style="margin:4px 0"><b style="min-width:54px">${t.abbr}</b>${KITS.map(([v, n]) => v === 'rift' && !riftOpen() ? `<button disabled title="Unlocks with Nexus Season 3 on Jan 1, 2027">🔒 ${n}</button>` : `<button class="${sel[k] === v ? 'on' : ''}" data-kit="${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
        return row('kh', h) + row('ka', a) + `<div class="unis">${jerseySVG(h, sel.kh, KITS.find(x => x[0] === sel.kh)[1])}${jerseySVG(a, sel.ka, KITS.find(x => x[0] === sel.ka)[1])}</div>`; })()}
      <button class="go" id="kick">🏈 Kick off</button></div>`;
    el.querySelectorAll('[data-kit]').forEach(b => b.onclick = () => { sel[b.dataset.kit] = b.dataset.v; draw(); });
    el.querySelectorAll('[data-gfx]').forEach(b => b.onclick = () => { localStorage.y27_gfx = b.dataset.gfx; location.reload(); });
    el.querySelectorAll('[data-ez]').forEach(b => b.onclick = () => { localStorage.y27_easy = b.dataset.ez; draw(); });
    el.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { sel.pick = b.dataset.pk; draw(); });
    el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { sel[sel.pick] = +b.dataset.i; if(sel.pick === 'me') sel.pick = 'opp'; draw(); });
    el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { sel[b.dataset.p] = JSON.parse(b.dataset.v); draw(); });
    $('kick').onclick = () => { if(sel.me === sel.opp) return alert('Pick two different teams.');
      Object.assign(localStorage, { y27_me:sel.me, y27_opp:sel.opp, y27_q:sel.q, y27_diff:sel.diff, y27_home:sel.home ? 'home' : 'away', y27_time:sel.time, y27_wx:sel.wx });
      const me = T[sel.me], op = T[sel.opp]; start(sel.home ? me : op, sel.home ? op : me, sel.home ? 0 : 1, sel.q, sel.diff, false, { time:sel.time, wx:sel.wx, kits:[sel.kh, sel.ka], rival:(sel.me ^ 1) === sel.opp ? '🔥 ARCH RIVAL' : Math.floor(sel.me / 4) === Math.floor(sel.opp / 4) ? '⚔️ DIVISION RIVAL' : '' }); };
    wire();
  };
  draw();
}
function exitGame(){ theaterBar(false); panel(''); $('hud').style.display = 'none'; $('tut').innerHTML = ''; $('pause').style.display = 'none'; S = null; while(scene.children.length) scene.remove(scene.children[0]); }
function pauseMenu(on){
  S.paused = on; const el = $('pause'); el.style.display = on ? 'flex' : 'none'; if(!on) return;
  el.innerHTML = `<div class="pm"><img src="../assets/logos/youfl-net-mark.png" alt=""><h2>Paused</h2><button class="go" data-pm="res">Resume</button><button class="go ghost" data-pm="ctl">Controls</button><button class="go ghost" data-pm="ez">Controls: ${S.easy ? 'Easy' : 'Full'}</button><button class="go ghost" data-pm="snd">Sound: ${isMuted() ? 'off' : 'on'} (M)</button>${S.tut ? '' : '<button class="go ghost" data-pm="tut">Learn to Play</button>'}<button class="go ghost" data-pm="quit">Quit to menu</button><div class="pmc"></div></div>`;
  el.querySelectorAll('[data-pm]').forEach(b => b.onclick = () => { const k = b.dataset.pm;
    if(k === 'res') pauseMenu(false); else if(k === 'ctl') el.querySelector('.pmc').innerHTML = ctlHTML(); else if(k === 'ez'){ S.easy = !S.easy; localStorage.y27_easy = S.easy ? '1' : '0'; helpText(); pauseMenu(true); } else if(k === 'snd'){ setMute(!isMuted()); pauseMenu(true); } else if(k === 'tut'){ S.paused = false; location.hash = 'tut'; location.reload(); } else if(S.opts.onQuit){ const q = S.opts.onQuit; exitGame(); q(); } else location.reload(); });
}

function start(home, away, us, qmin, diff, tut, opts = {}){
  $('menu').style.display = 'none'; $('hud').style.display = 'block'; $('tut').innerHTML = ''; panel('');
  const st = stadiumOf(TEAMS, home), cond = conditions(st, opts.time, opts.wx);
  while(scene.children.length) scene.remove(scene.children[0]);
  W3 = buildWorld(scene, R, home, away, { st, cond }); ball = makeBall(); scene.add(ball); scene.add(ring); scene.add(ring2); applyA11y();
  const teams = [home, away], ros = teams.map((t, ti) => (opts.ros && opts.ros[ti]) || roster(t)), pl = [];
  teams.forEach((t, ti) => { for(const role of [...Object.keys(OFF), ...Object.keys(DEF)]){
    const r = ros[ti][role], mesh = makePlayer(t, r.num, (opts.kits && opts.kits[ti]) || ti === 0, r.name); mesh.visible = false; scene.add(mesh);
    const ic = new THREE.Sprite(new THREE.SpriteMaterial({ map:icon(1), depthTest:false })); ic.scale.set(1.3, 1.3, 1); ic.visible = false; ic.renderOrder = 5; scene.add(ic);
    pl.push({ team:ti, role, side:role in OFF ? 'O' : 'D', ...r, mesh, ic, x:0, z:0, vx:0, vz:0, face:0, st:{ pass:0, comp:0, att:0, rush:0, rec:0, td:0, tkl:0, sack:0, int:0, catches:0 } });
  } });
  S = { teams, us, pl, diff:{ rookie:.86, pro:1, allpro:1.12 }[diff], qlen:qmin * 60, q:1, clock:qmin * 60, score:[0, 0], poss:0, yard:25, down:1, togo:10, ballZ:0,
    phase:'intro', t:0, frames:[], tick:[], firstPoss:0, ot:false, timeouts:[3, 3], stats:{ yds:[0, 0], fd:[0, 0], to:[0, 0] }, drive:{ plays:0, yds:0 },
    runoff:0, dd:[.95, 1.05, 1.1, 1.2, 1.35][Math.floor(Math.random() * 5)], challenges:[2, 2], hl:[], styles:teams.map(t => styleOf(TEAMS, t)), st, cond, opts, pro:opts.pro || null, wxSpd:{ snow:.93, rain:.97 }[cond.weather] || 1, easy:localStorage.y27_easy !== '0', auto:us !== 0 && us !== 1, tut:tut ? { i:0, ok:false, f:{} } : null };
  S.firstPoss = Math.random() < .5 ? 0 : 1; S.poss = S.firstPoss;
  assignXF(pl); planDay(cond); S.wxSpd = wxSpeed(cond); S.chalWon = 0;
  xfRings = [0, 1, 2, 3, 4, 5].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.95, 1.2, 32), new THREE.MeshBasicMaterial({ color:'#f97316', transparent:true, opacity:.85, depthWrite:false })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return m; });
  initNet({ S:() => S, team, LOGO, TEAMS, panel });
  intro();
  setTimeout(() => { if(S && !S.tut) say('X Factors: ' + [0, 1].map(t => `${team(t).abbr} ${xfList(S.pl, t).map(p => XF[p.xf].ic + ' ' + last(p.name)).join(', ')}`).join(' · ')); }, 4000);
  clock.getDelta(); R.setAnimationLoop(frame);
}

/* ---------------- broadcast UI ---------------- */
const team = i => S.teams[i];
const offDir = () => DIRS[S.poss];
const yardToX = (y, t = S.poss) => DIRS[t] * (y - 50);
const xToYard = (x, t = S.poss) => DIRS[t] * x + 50;
function bug(){
  netBug(); const [h, a] = S.teams, ql = S.ot ? 'OT' : ORD[S.q - 1], m = Math.floor(Math.max(0, S.clock) / 60), s = Math.floor(Math.max(0, S.clock) % 60);
  const jl = [`${a.abbr} ${S.score[1]}  ${h.abbr} ${S.score[0]}`, `${ql}  ${m}:${String(s).padStart(2, '0')}`], jk = jl.join('|');
  if(jk !== S.jk){ S.jk = jk; drawJumbo(W3.jumbo, jl, [LOGO(a), LOGO(h)]); }
}
function panel(html){ $('panel').innerHTML = html; $('panel').style.display = html ? 'block' : 'none'; }

function intro(){
  S.phase = 'intro'; S.t = 0; const [h, a] = S.teams;
  const rt = ti => { const ps = S.pl.filter(p => p.team === ti), avg = f => { const q = ps.filter(f); return Math.round(q.reduce((v, p) => v + p.rat, 0) / q.length); };
    return { ovr:avg(() => 1), off:avg(p => p.side === 'O'), def:avg(p => p.side === 'D'), qb:P(ti, 'QB').rat }; };
  crawlInit(); bug();
  { const sd = localStorage.y27_side || 'both', ok = !S.tut && !S.pro && S.us >= 0 && !S.opts.drill && !S.opts.theater; S.side = ok && (sd === 'off' || sd === 'def') ? sd : null; S.cm = ok && sd === 'coach'; S.real = S.us; S.p2 = ok && !S.cm && localStorage.y27_couch === '1'; }
  if(S.opts.theater) return theaterPlay();
  if(S.opts.rival){ setTimeout(() => { if(S && S.phase === 'intro'){ banner(S.opts.rival.replace(/^\S+ /, '') + ' GAME', '#ea580c'); say(`${S.opts.rival.split(' ')[0]} It is a rivalry game. ${h.city} and ${a.city} do not like each other, and this crowd knows it.`); } }, 1500); }
  if(S.opts.drill) return drillStart();
  if(S.opts.playoff){ roar(.7); lower('PLAYOFFS', S.opts.playoff, `${h.city} vs ${a.city} · win or go home`, '#eab308'); }
  if(S.tut){ S.diff = .62; return tutSetup(); }
  if(S.auto) return;
  pregame({ ratings:[rt(0), rt(1)], styles:S.styles.map(x => x.n), venue:`${S.opts.playoff ? '🏆 ' + S.opts.playoff + ' · ' : ''}${S.st.name} · ${h.city}`, weather:wxText(S.cond),
    keys:[`${a.city}: lean on the ${S.styles[1].n} playbook and steal momentum early.`, `${h.city}: protect home field and win the turnover battle.`, `Quarterbacks: ${P(1, 'QB').name} against ${P(0, 'QB').name}. Whoever protects the ball wins.`] }, () => Y27.kickoff());
}

/* ---------------- kickoffs + possession ---------------- */
function kickoff(recv, onside){
  if(S.over) return; sideSwap(true); if(S.tut){ S.score = [0, 0]; return tutAfter(); }
  const kick = 1 - recv, trail = S.score[recv] - S.score[kick], late = (S.q >= 4 || S.ot) && trail > 0;
  if(onside == null && kick === S.us && !S.pro && late && S.clock < 300){ S.phase = 'choose';
    panel(`<div class="pc"><div class="pc-top"><h2>Kickoff</h2><small>Down ${trail}, ${Math.floor(S.clock / 60)}:${String(Math.floor(S.clock % 60)).padStart(2, '0')} left</small></div><div class="calls"><button class="call st" data-c="deep"><b>Deep kick</b><small>Pin them back</small></button><button class="call st" data-c="onside"><b>Onside kick</b><small>About 1 in 5 recovered. You need the ball</small></button></div></div>`);
    $('panel').querySelectorAll('[data-c]').forEach(b => b.onclick = () => kickoff(recv, b.dataset.c === 'onside')); return; }
  if(onside == null) onside = kick !== S.us && late && trail <= 16 && S.clock < 180;
  panel(''); S.drive = { plays:0, yds:0 }; S.runoff = 0;
  if(onside){ const y = rnd(53, 56), z = rnd(-8, 8); setupReturn(recv, y, z, 2);
    lower('ONSIDE KICK', `${team(kick).city} try the onside`, 'Everybody up front', team(kick).color);
    flyBall(yardToX(65, recv), 0, yardToX(y, recv), z, 1, 1.4, () => {
      if(Math.random() < .22){ banner('ONSIDE RECOVERED!', team(kick).color); say(`<b>${team(kick).name} recover!</b> What a gamble.`); S.poss = kick; S.yard = 100 - y; }
      else { say(`${team(recv).name} fall on the onside kick.`); S.poss = recv; S.yard = y; }
      S.down = 1; S.togo = 10; S.ballZ = 0; toCall(); }); return; }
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
  cov.forEach((p, i) => { p.x = x0 + d * (cover - 6 + rnd(-3, 4)); p.z = clamp((i - 5) * 4.4, -SIDE + 2, SIDE - 2); p.face = d > 0 ? Math.PI : 0; p.asg = { t:'rush' }; });
  S.pl.forEach(p => { if(p.on){ p.mesh.position.set(p.x, 0, p.z); p.mesh.rotation.set(0, p.face, 0); } });
  W3.los.position.x = x0;
}
function startReturn(kind){
  const O = S.poss, ret = P(O, 'RB');
  S.phase = 'live'; S.t = 0; S.ret = kind; S.playStartYard = S.yard; S.carrier = ret; S.ballState = { s:'held' }; S.thrown = false; S.handT = null; S.result = null; S.frames = []; S.turnover = false;
  S.user = S.cm ? null : O === S.us ? ret : S.pl.filter(p => p.on && p.team === S.us).sort((a, b) => d2(a, ret) - d2(b, ret))[1];
  if(S.pro){ S.user = O === S.us && S.pro.role === 'RB' ? ret : null; S.fast = !S.user; }
  $('help').textContent = O === S.us ? 'Steer the returner · Shift sprint · Space juke' : 'Make the tackle · Space dive · Q switch player';
  say(`${ret.name} fields it at the ${Math.round(S.yard)}…`);
}
function sideSwap(kick){
  if(!S.side) return;
  const mine = S.poss === S.real, sim = kick || (S.side === 'off' ? !mine : mine);
  S.us = sim ? -1 : S.real; S.auto = sim; S.fast = sim; if(sim) S.user = null;
  const el = $('simScr'); if(sim && el.style.display !== 'flex'){ el.style.display = 'flex'; S.simLog = []; S.simLast = ''; }
  if(!sim && el.style.display === 'flex'){ S.simHold = 1.6; }
}
function simTick(dt){
  const el = $('simScr'); if(!S.side || el.style.display !== 'flex') return;
  if(S.simHold != null){ S.simHold -= dt; if(S.simHold <= 0){ S.simHold = null; el.style.display = 'none'; } }
  const t = S.tick && S.tick[0]; if(t && t !== S.simLast){ S.simLast = t; S.simLog.unshift(t); S.simLog.length = Math.min(S.simLog.length, 6); }
  const [h, a] = S.teams; el.innerHTML = `<div class="sj"><h4>📺 YOUFL NETWORK · ${S.side === 'off' ? 'DEFENSE' : 'OFFENSE'} SIMMING</h4><div class="sjs">${h.abbr} <b>${S.score[0]}</b> · <b>${S.score[1]}</b> ${a.abbr} <small>Q${Math.min(S.q, 4)} ${Math.floor(S.clock / 60)}:${String(Math.floor(S.clock % 60)).padStart(2, '0')}</small></div>${S.simLog.map((x, i) => `<p style="opacity:${1 - i * .14}">${x}</p>`).join('')}${S.simHold != null ? '<p class="sjb">▶ Back to the field: your turn!</p>' : ''}</div>`;
}
function toCall(){
  sideSwap(); S.pc = S.runoff > 0 ? 40 : 25;
  if(S.over) return;
  S.phase = 'call'; S.t = 0; S.form = null; S.hot = false; S.coach = null; bug(); setupFormation(); ring.visible = false;
  // AI timeouts to save the clock late in a half
  if((S.q === 2 || S.q >= 4) && S.clock < 130 && S.runoff > 0) for(const t of [0, 1]){
    if(t === S.us || S.timeouts[t] <= 0) continue;
    const need = S.q === 2 ? t === S.poss && S.yard > 40 : S.score[t] < S.score[1 - t] || (S.score[t] === S.score[1 - t] && t === S.poss);
    if(need){ callTimeout(t); break; } }
  if(S.pro && !(S.poss === S.us && S.pro.role === 'QB')){ const a = S.auto; S.auto = true; if(S.poss === S.us) showOffCall(); else showDefCall(); S.auto = a; return; }
  if(S.poss === S.us) showOffCall(); else showDefCall();
}
function callTimeout(t){
  if(S.timeouts[t] <= 0 || S.over) return false;
  S.timeouts[t]--; S.runoff = 0; if(t === S.us) tutEvent('timeout'); lower('TIMEOUT', `${team(t).city} ${team(t).name}`, `${S.timeouts[t]} left this half`, team(t).color); say(`Timeout, ${team(t).name}.`); bug(); return true;
}
let tab = 'All';
const ddText = () => `${ORD[S.down - 1]} & ${S.yard + S.togo >= 100 ? 'Goal' : S.togo}`;
function specials(){
  const fgDist = Math.round(100 - S.yard + 17), out = [];
  if(S.two != null) return out;
  if(fgDist <= 62) out.push(['fg', 'Field Goal', fgDist + '-yard attempt']);
  if(S.down >= 3) out.push(['punt', 'Punt', 'Flip the field']);
  if(S.down === 4){ out.push(['fakepunt', 'Fake Punt', 'Line up to punt, then run it']); if(fgDist <= 50) out.push(['fakefg', 'Fake Field Goal', 'The holder rolls out and throws']); }
  out.push(['spike', 'Spike', 'Stop the clock, costs a down']); out.push(['kneel', 'Kneel', 'Take a knee and let the clock run']);
  return out;
}
function extras(){
  return `${S.timeouts[S.us] > 0 ? `<button class="go ghost" data-x="to">⏱ Timeout (${S.timeouts[S.us]})</button>` : ''}${S.chal && !S.chal.auto && S.challenges[S.us] > 0 && S.timeouts[S.us] > 0 ? `<button class="go ghost" data-x="chal">🚩 ${{ catch:'Challenge the catch', spot:'Challenge the spot', fumble:'Challenge: he was down' }[S.chal.kind || 'catch']} (${S.challenges[S.us]})</button>` : ''}`;
}
function wireExtras(again){
  $('panel').querySelectorAll('[data-x]').forEach(b => b.onclick = () => { if(b.dataset.x === 'to'){ callTimeout(S.us); again(); } else challenge(); });
}
function showOffCall(){
  if(S.auto){ const c = aiCall(); return typeof c === 'string' ? chooseOff(c) : chooseOff(c.k); }
  const st = S.styles[S.poss], cats = ['All', 'Run', 'Short', 'Medium', 'Deep', 'Play Action', 'Special'];
  const art = p => `<button class="call${st.sig.includes(p.k) ? ' sig' : ''}" data-c="${p.k}">${playArt(p)}<i>${p.f}${st.sig.includes(p.k) ? ' · ★ signature' : ''}</i><b>${p.n}</b><small>${p.d}</small></button>`;
  const sp = specials().map(([k, n, d]) => `<button class="call st" data-c="${k}"><i>Special teams</i><b>${n}</b><small>${d}</small></button>`).join('');
  const list = tab === 'Special' ? sp : PLAYS.filter(p => tab === 'All' || p.cat === tab).map(art).join('') + (tab === 'All' ? sp : '');
  if(!S.coach){ const c = aiCall(); S.coach = typeof c === 'string' ? c : c.k; }
  const cp = PLAYS.find(p => p.k === S.coach) || specials().find(x => x[0] === S.coach), cpn = cp ? (cp.n || cp[1]) : '';
  panel(`<div class="pc"><button class="coach" data-c="${S.coach}">⭐ Coach's pick: <b>${cpn}</b> <small>click or press Space</small></button><div class="pc-top"><h2>📢 ${S.two != null ? 'Two-point try' : 'Call your play'}</h2><small>${ddText()} · ${esc(st.n)} playbook</small><div class="tabs">${cats.map(c => `<button class="${c === tab ? 'on' : ''}" data-t="${c}">${c}</button>`).join('')}</div>${extras()}</div><div class="calls">${list}</div></div>`);
  $('panel').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; showOffCall(); });
  $('panel').querySelectorAll('[data-c]').forEach(b => b.onclick = () => chooseOff(b.dataset.c)); wireExtras(showOffCall);
}
function showDefCall(){
  if(S.aiPlay == null){ const ai = aiCall(); if(typeof ai === 'string') return chooseOff(ai); S.aiPlay = ai; }
  if(S.auto){ S.defCall = pbDef(S, S.styles[1 - S.poss]); S.play = S.aiPlay; S.aiPlay = null; return presnap(); }
  S.coach = S.coach || pbDef(S, S.styles[1 - S.poss]); const cd = DEFS.find(x => x.k === S.coach);
  panel(`<div class="pc"><button class="coach" data-c="${S.coach}">⭐ Coach's pick: <b>${cd.n}</b> <small>click or press Space</small></button><div class="pc-top"><h2>🛡️ Call your defense</h2><small>${team(S.poss).abbr} ball · ${ddText()} · they run ${esc(S.styles[S.poss].n)}</small>${extras()}</div>
    <div class="calls">${DEFS.map(d => `<button class="call def" data-c="${d.k}"><i>${d.cat}</i><b>${d.n}</b><small>${d.d}</small></button>`).join('')}</div></div>`);
  $('panel').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { S.defCall = b.dataset.c; S.play = S.aiPlay; S.aiPlay = null; presnap(); }); wireExtras(showDefCall);
}
function chooseOff(k){
  S.aiPlay = null; tutEvent('call', k);
  if(k === 'fg' || k === 'punt') return special(k);
  if(k === 'spike' || k === 'kneel') return quick(k);
  if(k === 'fakepunt' || k === 'fakefg'){ S.play = { ...PLAYS.find(p => p.k === (k === 'fakepunt' ? 'power' : 'boot')), n:k === 'fakepunt' ? 'Fake Punt' : 'Fake Field Goal' };
    S.defCall = Math.random() < .45 ? 'runstop' : 'prevent'; S.fake = k; banner('IT\'S A FAKE!', team(S.poss).color); return presnap(); }
  S.play = PLAYS.find(p => p.k === k); S.defCall = pbDef(S, S.styles[1 - S.poss]); presnap();
}
/* AI play-caller: clock, 4th down and two-point logic on top of the team playbook */
function aiCall(){
  const late = (S.q >= 4 || S.ot) && S.clock < 150, lead = S.score[S.poss] - S.score[1 - S.poss];
  if(S.two != null) return pick(PLAYS.filter(p => ['slants', 'dive', 'pafade', 'stick', 'power'].includes(p.k)));
  if((S.q >= 4 || S.ot) && lead > 0 && S.clock < 40 * (5 - S.down) && S.yard < 95) return 'kneel';
  if(S.down === 4){ const fg = 100 - S.yard + 17, desperate = late && lead < 0 && -lead > 3;
    if(desperate || (S.togo <= 1 && S.yard > 45 && S.yard < 80) || (S.togo <= 2 && S.yard >= 97)) return pbOff(S, S.styles[S.poss]);
    if(fg <= 53) return 'fg';
    if(S.yard > 30 && S.yard < 50 && Math.random() < .04) return 'fakepunt';
    return 'punt'; }
  return pbOff(S, S.styles[S.poss]);
}
function quick(k){
  panel(''); S.drive.plays++;
  if(k === 'spike'){ tickClock(Math.min(S.runoff, 3) + 1); S.runoff = 0; say('Spiked to stop the clock.'); lower('SPIKE', 'Clock stopped', '', team(S.poss).color); }
  else { tickClock(S.runoff + 2); S.runoff = 38; S.yard = Math.max(1, S.yard - 1); S.togo++; say('Taking a knee.'); lower('KNEEL DOWN', `${team(S.poss).city} run the clock`, '', team(S.poss).color); }
  if(S.over) return; nextDown(); endPlay();
}
function nextDown(){
  S.down++; if(S.down > 4){ const O = S.poss; say('⛔ Turnover on downs!'); lower('TURNOVER ON DOWNS', `${team(1 - O).city} take over`, '', team(1 - O).color); S.poss = 1 - O; S.yard = 100 - S.yard; S.down = 1; S.togo = 10; S.runoff = 0; }
}

/* ---------------- formation ---------------- */
const active = () => S.pl.filter(p => (p.team === S.poss && p.side === 'O') || (p.team !== S.poss && p.side === 'D'));
const P = (team, role) => S.pl.find(p => p.team === team && p.role === role);
function setupFormation(){
  const d = offDir(), lx = yardToX(S.yard), bz = S.ballZ;
  S.pl.forEach(p => { p.mesh.visible = false; p.ic.visible = false; p.on = false; });
  for(const p of active()){
    const F = FORMS[S.form || 'Shotgun'], f = p.side === 'O' ? (F[p.role] || OFF[p.role]) : DEF[p.role];
    p.x = lx + d * f[0]; p.z = clamp(bz + f[1], -SIDE + 1, SIDE - 1); p.vx = p.vz = 0; p.face = p.side === 'O' ? (d > 0 ? 0 : Math.PI) : (d > 0 ? Math.PI : 0);
    p.on = true; p.mesh.visible = true; p.mesh.rotation.set(0, p.face, 0); p.stun = 0; p.eng = null; p.route = null; p.done = false; p.asg = null; p.juke = 0; p.dive = 0; p.down = false;
    p.mesh.position.set(p.x, 0, p.z);
  }
  // move defensive backs over the receivers they line up on
  ball.position.set(lx, .2, bz); ball.rotation.set(0, 0, Math.PI / 2);
  W3.los.position.x = lx; W3.fdl.position.x = yardToX(Math.min(100, S.yard + S.togo)); W3.fdl.visible = S.yard + S.togo < 100;
}

/* ---------------- presnap + snap ---------------- */
function assignRoute(p, rt){
  const d = offDir();
  if(rt && rt !== 'block' && ROUTES[rt]){ const inward = Math.abs(p.z - S.ballZ) < .5 ? 1 : -Math.sign(p.z - S.ballZ);
    p.route = ROUTES[rt].map(([f, i]) => ({ x:p.x + d * f, z:clamp(p.z + inward * i, -SIDE + 1, SIDE - 1) })); p.ri = 0; }
  else p.route = null;
  p.rt = rt; p.blocker = !p.route || S.play.run != null;
}
function presnap(){
  panel(''); S.phase = 'presnap'; S.t = 0; S.form = S.play.f; S.chal = null; setupFormation();
  const O = S.poss, D = 1 - O, play = S.play, d = offDir(), lx = yardToX(S.yard);
  for(const role of ELIG) assignRoute(P(O, role), play.r ? play.r[role] : null);
  // defense assignments from the call
  const call = S.defCall, Z = ZONES[call] || {};
  for(const p of S.pl.filter(q => q.on && q.team === D)){
    const r = p.role;
    if(Z[r]) p.asg = { t:'zone', x:lx + d * Z[r][0], z:clamp(S.ballZ + Z[r][1], -SIDE + 2, SIDE - 2) };
    else if(DL.includes(r)) p.asg = { t:'rush' };
    else if(call === 'cover0' && (r === 'MLB' || r === 'OLB2')) p.asg = { t:'rush' };
    else if(call === 'cover0' && r === 'FS') p.asg = { t:'man', tgt:P(O, 'RB') };
    else if(call === 'zblitz' && (r === 'OLB1' || r === 'MLB')) p.asg = { t:'rush' };
    else if((call === 'runstop' || call === 'goalline') && (r === 'SS' || r === 'MLB')){ p.asg = { t:'box' }; p.x = lx + d * (r === 'SS' ? 4 : 3.5); }
    else if(r === 'FS') p.asg = { t:'zone', x:lx + d * 22, z:0 };
    else if(r === 'MLB') p.asg = { t:'spy' };
    else p.asg = { t:'man', tgt:P(O, MAN[r]) };
    if(p.asg.t === 'man' && p.asg.tgt && ['CB1', 'CB2', 'SS'].includes(r)){ p.z = p.asg.tgt.z; p.x = p.asg.tgt.x + d * (call === 'cover0' || call === 'goalline' ? 2 : rnd(4.5, 7)); p.mesh.position.set(p.x, 0, p.z); }
  }
  const qbKeeps = play.run === 'sneak';
  S.ballState = { s:'snap' }; S.carrier = null; S.thrown = false; S.result = null; S.frames = []; S.sack = false; S.close = false;
  S.handT = qbKeeps ? null : play.run === 'draw' ? .95 : play.fast ? .3 : play.run ? .45 : play.pa ? .55 : null; S.aiRead = rnd(1.5, 2.6) / S.diff; S.stretchSide = 0;
  S.snapState = { down:S.down, togo:S.togo, yard:S.yard, ballZ:S.ballZ };
  const mine = S.us === O;
  S.user = mine ? P(O, 'QB') : P(D, call === 'cover0' ? 'SS' : 'MLB');
  if(S.cm) S.user = null;
  if(S.p2) S.user2 = O === 1 - S.us ? P(O, 'QB') : P(D, 'MLB');
  if(S.pro){ const me = P(S.us, S.pro.role), on = me.on; S.user = on ? me : null; S.fast = !on; if(S.pro.role !== 'QB') showIcons(false); else showIcons(mine && !play.run); }
  else showIcons(mine && !play.run);
  helpText(); if(S.pro && S.user && S.pro.role !== 'QB') $('help').innerHTML = mine ? '<b>Be a Pro</b> · the QB snaps it · run your route, <b>Space</b> to call for the ball' : '<b>Be a Pro</b> · read the play · <b>Space</b> dive tackle';
  say(mine ? `${team(O).abbr} line up in ${play.f}: ${play.n}.` : `${team(O).abbr} come to the line in ${play.f}. Your call: ${DEFS.find(x => x.k === call).n}.`);
  if(!mine || S.cm || (S.pro && S.pro.role !== 'QB')) S.autoSnap = rnd(1.4, 2.4) + (S.tut ? 4 : 0);
  crowd((S.down === 3 || S.down === 4) && D === 0 ? .32 : S.cond.indoor ? .16 : .12);
}
function helpText(){
  const mine = S.us === S.poss, run = S.play && S.play.run;
  $('help').innerHTML = S.phase !== 'presnap' ? '' : mine ? (S.hot ? '<b>HOT ROUTE</b> · press 1–5 to change that receiver’s route · H to finish'
    : S.easy ? `<b>Space</b> snap${run ? ' · then steer with <b>WASD</b> (or let him run)' : ' · then <b>Space</b> again to throw to the open man'}` : `<b>Space</b> snap · <b>R</b> audible · <b>H</b> hot route · <b>T</b> timeout${run ? ' · then steer the runner' : ' · then <b>1–5</b> to throw'}`)
    : S.easy ? 'Defense: <b>WASD</b> to chase · <b>Space</b> to dive · we switch you to the closest player' : '<b>R</b> change the defense · <b>Q</b> switch player · <b>T</b> timeout · wait for the snap';
}
function showIcons(on){ ELIG.forEach((r, i) => { const p = P(S.poss, r); p.ic.visible = on && (S.hot || !!p.route); p.ic.material.map = icon(i + 1); p.ic.material.needsUpdate = true; }); }
function audible(){
  const mine = S.us === S.poss, st = S.styles[S.us];
  const opts = mine ? [...new Set([...st.sig, 'inside', 'slants', 'verts', 'screen', 'curl'])].slice(0, 6).map(k => PLAYS.find(p => p.k === k)) : DEFS;
  S.aud = true;
  panel(`<div class="pc"><div class="pc-top"><h2>${mine ? 'Audible' : 'Defensive audible'}</h2><small>Pick a new call · Esc to cancel</small></div><div class="calls">${opts.map(o => `<button class="call${mine ? '' : ' def'}" data-a="${o.k}">${mine ? playArt(o) : ''}<b>${o.n}</b><small>${o.d}</small></button>`).join('')}</div></div>`);
  $('panel').querySelectorAll('[data-a]').forEach(b => b.onclick = () => { S.aud = false; if(mine) S.play = PLAYS.find(p => p.k === b.dataset.a); else S.defCall = b.dataset.a;
    lower('AUDIBLE', mine ? S.play.n : DEFS.find(x => x.k === b.dataset.a).n, mine ? 'Check, check!' : 'Defense shifts', team(S.us).color); presnap(); tutEvent('audible'); });
}
function snap(){
  if(S.aud) return; tutEvent('snap');
  if(S.runoff > 0 && S.poss !== S.us) tickClock(S.runoff); S.runoff = 0; S.pc = null; if(S.clock <= 0) tickClock(0); if(S.over) return; if(S.halfFlip || S.otFlip) return toCall();
  if(S.two == null && !S.tut && Math.random() < .045){ const off = Math.random() < .55, t = off ? S.poss : 1 - S.poss, who = pick(S.pl.filter(p => p.on && p.team === t && (off ? OL : DL).includes(p.role)));
    return enforce({ t, yds:5, name:off ? 'False start' : 'Offside', who, pre:true }); }
  S.phase = 'live'; S.t = 0; S.hot = false; showIcons(S.us === S.poss && !S.play.run); $('help').textContent = ''; S.playStartYard = S.yard; S.carrier = P(S.poss, 'QB'); S.ballState = { s:'held' }; }

/* ---------------- input ---------------- */
function onKey(k){
  if(!S) return;
  if(k === 'm'){ setMute(!isMuted()); lower('SOUND', isMuted() ? 'Muted' : 'On', 'M to toggle', '#94a3b8'); return; }
  if(k === 'c'){ camMode = camMode === 'broadcast' ? 'behind' : 'broadcast'; lower('CAMERA', camMode === 'broadcast' ? 'Broadcast view' : 'Behind the play', '', '#94a3b8'); }
  if((k === 'p' || (k === 'escape' && !S.aud)) && S.phase !== 'intro'){ pauseMenu(!S.paused); return; }
  if(S.paused) return;
  if(S.phase === 'intro' && (k === ' ' || k === 'enter')) return Y27.kickoff();
  if(S.phase === 'call' && (k === ' ' || k === 'enter')){ const b = document.querySelector('#panel .coach'); if(b){ b.click(); return; } }
  if(S.phase === 'replay' && (k === ' ' || k === 'enter')) return endReplay();
  if(S.phase === 'kickmeter' && k === ' ') return kickMeterStop();
  if(k === 'escape' && S.aud){ S.aud = false; panel(''); return; }
  if(k === 't' && ['call', 'presnap'].includes(S.phase) && S.two == null){ callTimeout(S.us); return; }
  if(S.phase === 'presnap'){
    if(k === 'r' && !S.aud) return audible();
    if(k === 'h' && S.poss === S.us && !S.play.run){ S.hot = !S.hot; showIcons(true); helpText(); return; }
    if(S.hot && k >= '1' && k <= '5'){ const p = P(S.poss, ELIG[+k - 1]), nx = ROUTE_CYCLE[(ROUTE_CYCLE.indexOf(p.rt) + 1) % ROUTE_CYCLE.length];
      assignRoute(p, nx); showIcons(true); tutEvent('hot'); lower('HOT ROUTE', `${last(p.name)}: ${nx === 'block' ? 'stay in and block' : nx}`, `#${p.num} ${p.role.replace(/\d/, '')}`, team(S.us).color); return; }
    if(k === ' ' && S.poss === S.us && !(S.pro && S.pro.role !== 'QB')) return snap();
    if(k === 'q' && S.poss !== S.us && !S.pro){ const ds = S.pl.filter(p => p.on && p.team === S.us), i = ds.indexOf(S.user); S.user = ds[(i + 1) % ds.length]; return; }
  }
  if(S.phase !== 'live') return;
  const me = S.user;
  if(S.poss === S.us && me && me.role === 'QB' && S.carrier === me && !S.thrown && k >= '1' && k <= '5'){ const tgt = P(S.poss, ELIG[+k - 1]); if(tgt.route || tgt.rt){ throwTo(me, tgt, keys.shift, inputVec()); tutEvent('throw'); } }
  if(k === 'e' && me && S.carrier === me && !(me.jcd > 0)){ me.juke = .6; me.jcd = 1.6; const iv = inputVec(); if(iv){ me.vx += iv.x * 4; me.vz += iv.z * 4; } say(`Spin move by ${last(me.name)}!`); }
  if(k === ' ' && me && S.easy && S.poss === S.us && me.role === 'QB' && S.carrier === me && !S.thrown && !S.play.run && S.handT == null && xToYard(me.x) <= S.playStartYard + 1){ const t = openest(me); if(t){ throwTo(me, t, false, inputVec()); tutEvent('throw'); } return; }
  if(k === ' ' && me){ if(S.carrier === me){ if(me.jcd <= 0 || me.jcd == null){ me.juke = .45; me.jcd = 1.3; } } else if(me.team !== S.carrier?.team){ if(!me.dive){ me.dive = .45; const c = S.carrier; if(c && dist(me, c) < 8) me.face = Math.atan2(-(c.z - me.z), c.x - me.x); } } }
  if(k === ' ' && S.pro && me && S.carrier && S.carrier.role === 'QB' && S.carrier.team === me.team && me !== S.carrier){ S.callBall = S.t; say(`${last(me.name)} is calling for it!`); }
  if(k === 'q' && me && me.team !== S.poss && !S.pro){ const tgt = S.carrier || ball; const ds = S.pl.filter(p => p.on && p.team === me.team).sort((a, b) => d2(a, tgt) - d2(b, tgt)); S.user = ds[0]; }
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
const spdOf = p => SPEED[p.role] * (.9 + p.rat / 1000) * S.wxSpd * (p.team === S.us ? (S.easy && p === S.carrier && !S.ret ? 1.06 : 1) : S.diff) * (S.ret && p.team !== S.poss ? 1.1 : 1) * (xf(p, 'deep') || xf(p, 'edge') ? 1.07 : 1) * (p.stun > 0 ? .2 : 1);

/* ---------------- live play ---------------- */
function live(dt){
  S.t += dt; const O = S.poss, D = 1 - O, d = offDir(), lx = yardToX(S.playStartYard), play = S.play;
  const qb = P(O, 'QB'), rb = P(O, 'RB'), car = S.carrier, onField = S.pl.filter(p => p.on);
  // handoff
  if(S.handT != null && S.t >= S.handT && car === qb && !S.thrown){
    if(play.run){ let give = !(S.pro && S.pro.role === 'QB' && play.run === 'option' && keys.shift);
      if(play.run === 'option'){ const end = S.pl.filter(p => p.on && p.team !== O && DL.includes(p.role)).sort((a, b) => d2(a, rb) - d2(b, rb))[0]; give = !end || dist(end, rb) > 3.2; say(give ? 'Read option: he gives it.' : 'Read option: the QB keeps it!'); }
      if(give){ S.carrier = rb; if(S.us === O && !S.pro && !S.cm) S.user = rb; if(play.run !== 'option') say(`Handoff to ${last(rb.name)}.`); } }
    else say('Play action fake…');
    S.handT = null;
  }
  if(S.carrier !== S.lastCar){ S.lastCar = S.carrier; const c = S.carrier;
    if(c && !S.pro && S.us === 1 - c.team && S.user){ const n = S.pl.filter(q => q.on && q.team === S.us && !q.down).sort((a, b) => d2(a, c) - d2(b, c))[0]; if(n && dist(S.user, c) > dist(n, c) + 3) S.user = n; }
    if(S.p2 && c){ if(c.team === 1 - S.us) S.user2 = c; else { const n = S.pl.filter(q => q.on && q.team === 1 - S.us && !q.down).sort((a, b) => d2(a, c) - d2(b, c))[0]; if(n && (!S.user2 || dist(S.user2, c) > dist(n, c) + 3)) S.user2 = n; } } }
  const userCtl = S.user && S.user.on ? S.user : null; let iv = userCtl ? inputVec() : null;
  const u2 = S.p2 && S.user2 && S.user2.on ? S.user2 : null, iv2 = u2 ? padVec2() : null;
  if(iv && userCtl && S.carrier && userCtl.team !== S.carrier.team){ const c = S.carrier, dx = c.x - userCtl.x, dz = c.z - userCtl.z, m = Math.hypot(dx, dz);
    if(m < 12 && (iv.x * dx + iv.z * dz) / m > .35){ const k = .45; iv = { x:iv.x * (1 - k) + dx / m * k, z:iv.z * (1 - k) + dz / m * k }; const n = Math.hypot(iv.x, iv.z); iv.x /= n; iv.z /= n; } }
  for(const p of onField){
    if(p.down){ p.vx *= .8; p.vz *= .8; p.x += p.vx * dt; p.z += p.vz * dt; if(p.getUp > 0 && (p.getUp -= dt) <= 0){ p.down = false; p.stun = .3; } continue; }
    p.stun = Math.max(0, (p.stun || 0) - dt); p.juke = Math.max(0, (p.juke || 0) - dt); p.jcd = (p.jcd || 0) - dt;
    let spd = spdOf(p);
    const cv = p === userCtl ? iv : p === u2 ? iv2 : undefined;
    if(cv !== undefined && (cv || p.dive)){
      if(p.dive > 0){ p.dive -= dt; spd *= 1.35; const fx = Math.cos(-p.face), fz = Math.sin(-p.face); move(p, p.x + fx * 5, p.z + fz * 5, spd, dt); if(p.dive <= 0){ p.dive = 0; p.stun = .3; } }
      else if(cv){ move(p, p.x + cv.x * 5, p.z + cv.z * 5, spd * ((p === u2 ? S.p2run : keys.shift) ? 1 : .86), dt); }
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
  if(S.carrier === qb && !S.thrown && S.handT == null && !play.run && (S.us !== O || S.cm || (S.pro && S.pro.role !== 'QB'))) aiQB(qb);
  if(S.easy && S.us === O && !S.cm && !S.pro && S.carrier === qb && S.user === qb && !S.thrown && S.handT == null && !play.run && S.t > 2.6 && !inputVec()){ const t = openest(qb); if(t) throwTo(qb, t, false, null); }
  if(bs.s === 'air' && bs.tgt && bs.T - bs.t < .4){ bs.tgt.pose = 'catch'; bs.tgt.poseT = .5; }
  if(S.carrier === qb && !S.thrown && S.us === O && S.t > 6) { /* holding forever: pressure will come */ }
  // tackles
  if(S.carrier && bs.s === 'held'){ const c = S.carrier;
    for(const p of onField){ if(p.team === c.team || p.down || p.stun > 0 || p.eng) continue;
      const assist = p === S.user || p === S.user2, r = p.dive > 0 ? (assist ? 2.3 : 1.9) : (assist ? 1.55 : 1.3), m = dist(p, c);
      if(m < r){ const chance = (p.dive > 0 ? 9 : 4.6 * S.dd) * (assist ? 1.7 : 1) * (p.rat / c.rat) * (c.juke > 0 ? .3 : 1) * (p.team === S.us ? 1 : S.diff) * (xf(p, 'enforcer') ? 1.6 : 1) * (xf(c, 'ankle') ? .5 : 1);
        if(Math.random() < chance * dt){
          const csp = Math.hypot(c.vx, c.vz), brk = p.dive > 0 ? .05 : clamp(.12 / S.dd * (c.rat / p.rat) * (csp / 8) * (OL.includes(c.role) || DL.includes(c.role) ? .4 : 1) * (c.team === S.us ? (S.easy && !S.ret ? 1.5 : 1) / S.diff : S.diff) / ((c.broke || 0) + 1) * (xf(c, 'bulldozer') ? 2.5 : 1), 0, xf(c, 'bulldozer') ? .5 : .3);
          if(Math.random() < brk){ c.broke = (c.broke || 0) + 1; p.down = true; p.fall = 1.3; p.getUp = 1.1; c.vx *= .55; c.vz *= .55; say(pick([`${last(c.name)} breaks the tackle!`, `${last(c.name)} shrugs off ${last(p.name)}!`, `Stiff arm! ${last(c.name)} stays up!`])); continue; }
          return tackle(p, c, Math.hypot(p.vx - c.vx, p.vz - c.vz)); }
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
  for(const r of rushers){ if(r.eng && (Math.random() < dt * .45 * (S.ret ? 2.6 : 1) * (r.rat / r.eng.rat) * (xf(r, 'edge') ? 3 : 1) || dist(r, r.eng) > 1.8)) { r.eng.engT = 0; r.eng = null; } }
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
      if(p.role === 'QB' && !S.thrown && !S.play.run && xToYard(p.x) < S.playStartYard){ const drop = lx - d * (S.play.pa ? 7.5 : 6); move(p, drop, S.ballZ, spd * .8, dt); return; }
      const ahead = S.pl.filter(q => q.on && q.team !== O && !q.down && (q.x - p.x) * d > -1 && dist(q, p) < 7);
      let tz = p.z; const side = S.stretchSide || (S.stretchSide = Math.random() < .5 ? -1 : 1), rk = S.play.run;
      if(rk === 'outside' && S.t < 1.7) tz = S.ballZ + side * 14;
      if(rk === 'counter'){ if(S.t < .9) tz = S.ballZ + side * 5; else if(S.t < 1.6) tz = S.ballZ - side * 6; }
      if((rk === 'power' || rk === 'inside') && S.t < 1.2) tz = S.ballZ + side * 1.5;
      for(const q of ahead){ tz += (p.z - q.z >= 0 ? 1 : -1) * (7 - dist(q, p)) * 1.4; }
      move(p, p.x + d * 8, clamp(tz, -SIDE + 2, SIDE - 2), spd * (ahead.length ? 1 : .97), dt); return;
    }
    if(p.role === 'RB' && S.play.run && S.handT != null){ move(p, lx - d * 2.2, S.ballZ, spd * .7, dt); return; }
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
  if(a.t === 'rush' || a.t === 'box' && S.t > .6 && S.play.run == null){ if(c) move(p, c.x, c.z, spd * (a.t === 'rush' ? .97 + .08 * S.dd : .8), dt); return; }
  if(a.t === 'box'){ move(p, lx + d * 2.5, S.ballZ + (p.z - S.ballZ) * .5, spd * .6, dt); return; }
  if(a.t === 'spy'){ move(p, (qb.x + lx) / 2 + d * 5, qb.z, spd * .75, dt); return; }
  if(a.t === 'man' && a.tgt){ const r = a.tgt, lag = .17 * (r.rat / p.rat) / S.diff / S.dd * (xf(p, 'lockdown') ? .4 : 1);
    move(p, r.x + r.vx * lag + d * .6, r.z + r.vz * lag, spd, dt); return; }
  if(a.t === 'zone'){ const rs = S.pl.filter(q => q.on && q.team === S.poss && q.route && Math.hypot(q.x - a.x, q.z - a.z) < 9).sort((u, v) => Math.hypot(u.x - a.x, u.z - a.z) - Math.hypot(v.x - a.x, v.z - a.z));
    if(rs[0]) move(p, rs[0].x + d * 1.5, rs[0].z, spd * .92, dt); else move(p, a.x, a.z, spd * .8, dt); }
}
function openest(qb){
  let best = null, bs = -1e9;
  for(const r of S.pl.filter(p => p.on && p.team === S.poss && p.route && ELIG.includes(p.role))){ const cov = Math.min(...S.pl.filter(q => q.on && q.team !== S.poss).map(q => dist(q, r))), depth = (r.x - qb.x) * offDir();
    const sc = cov * 2.2 + Math.min(depth, 25) * .18 - (depth < 2 ? 3 : 0); if(sc > bs){ bs = sc; best = r; } }
  return best;
}
function aiQB(qb){
  const pressure = S.pl.some(p => p.on && p.team !== S.poss && !p.eng && dist(p, qb) < 2.5);
  if(S.t < S.aiRead && !(pressure && S.t > 1)) return;
  const rec = S.pl.filter(p => p.on && p.team === S.poss && p.route && ELIG.includes(p.role));
  let best = null, bs = -1e9;
  for(const r of rec){ const cov = Math.min(...S.pl.filter(q => q.on && q.team !== S.poss).map(q => dist(q, r))), depth = (r.x - qb.x) * offDir();
    const sc = cov * 2.2 + Math.min(depth, 25) * .18 - (depth < 2 ? 3 : 0) + (S.pro && r === S.user ? (S.callBall != null && S.t - S.callBall < 1.2 ? 4 : 1.2) : 0); if(sc > bs){ bs = sc; best = r; } }
  if(pressure && bs < 2.2 && S.t > 2 && Math.abs(qb.z) > 4 && Math.random() < .5){ qb.st.att++; S.thrown = true; qb.pose = 'throw'; qb.poseT = .5; return incomplete(`${last(qb.name)} throws it away.`); }
  if(best && (bs > 5.5 || S.t > 3.4 || pressure)) throwTo(qb, best);
}
function throwTo(qb, r, lob, lead){
  const m0 = Math.hypot(r.x - qb.x, r.z - qb.z), T = (m0 / 24 + .2) * (lob ? 1.3 : .9) * (xf(qb, 'gunslinger') ? .8 : 1);
  const pressure = S.pl.some(p => p.on && p.team !== S.poss && !p.eng && dist(p, qb) < 2.5);
  const err = ((1.15 - qb.rat / 100) * 2.2 * (pressure ? 1.8 : 1) + m0 / 60) * (qb.team === S.us ? 1 : 1 / S.diff) + (S.cond.wind >= 10 ? m0 * S.cond.wind / 900 : 0); const xe = xf(qb, 'dime') ? .3 : xf(qb, 'gunslinger') ? .7 : 1;
  const lx = lead ? lead.x * 3 : 0, lz = lead ? lead.z * 3 : 0, e2 = err * xe * (lob ? 1.15 : 1), tx = r.x + r.vx * T + lx + rnd(-e2, e2), tz = r.z + r.vz * T + lz + rnd(-e2, e2);
  S.ballState = { s:'air', t:0, T, fx:qb.x, fz:qb.z, tx, tz, ty:1.3, h:Math.min(lob ? 12 : 7, (lob ? 2.5 : .6) + m0 * (lob ? .14 : .07)), tgt:r, from:qb };
  S.thrown = true; S.carrier = null; qb.st.att++; showIcons(false); qb.pose = 'throw'; qb.poseT = .5;
  if(S.pro || S.cm){} else if(S.us === S.poss) S.user = r; else if(S.us === 1 - S.poss){ const ds = S.pl.filter(p => p.on && p.team === S.us && !p.down).sort((a, b) => (a.x - tx) ** 2 + (a.z - tz) ** 2 - (b.x - tx) ** 2 - (b.z - tz) ** 2); if(ds[0]) S.user = ds[0]; }
  say(`${qb.name.split(' ')[1]} ${lob ? 'lofts one' : 'fires'} for ${r.name.split(' ')[1]}…`);
}
function arrive(){
  const b = S.ballState, r = b.tgt, spot = { x:b.tx, z:b.tz };
  const dr = dist(r, spot), defs = S.pl.filter(p => p.on && p.team !== S.poss && !p.down).sort((a, c) => d2(a, spot) - d2(c, spot)), dd = defs[0] ? dist(defs[0], spot) : 99;
  if(Math.abs(spot.z) > SIDE || xToYard(spot.x) > 110){ return incomplete('Overthrown, out of play.'); }
  if(dr > 2.3){ if(dd < 1.3 && Math.random() < .35) return intercept(defs[0]); return incomplete(`Incomplete, ${r.name.split(' ')[1]} couldn't get there.`); }
  if(dd < 1.6){ const roll = Math.random(); if(roll < .16 * (defs[0].rat / r.rat) * (defs[0].team === S.us ? 1 : S.diff) * (xf(defs[0], 'hawk') ? 2 : 1) * (xf(r, 'velcro') ? .5 : 1)) return intercept(defs[0]);
    if(roll < .5){ if(Math.random() < .22 && xToYard(spot.x) - S.playStartYard > 6) S.pi = { t:1 - S.poss, spot:clamp(Math.round(xToYard(spot.x)), 1, 99), name:'Pass interference', auto:true, who:defs[0] };
      return incomplete(`Broken up by ${defs[0].name.split(' ')[1]}!`); } }
  else if(!xf(r, 'velcro') && Math.random() > .93 + (r.rat - 80) / 400 - ({ rain:.05, snow:.035 }[S.cond.weather] || 0)){ S.dropBy = r; return incomplete(`Dropped by ${r.name.split(' ')[1]}!`); }
  S.close = dr > 1.5 || dd < 2 || Math.abs(r.z) > SIDE - 2.5; S.closeV = clamp(Math.max((dr - 1.5) / .8, (2 - dd) / 2, (Math.abs(r.z) - SIDE + 2.5) / 2.5), 0, 1);
  S.carrier = r; S.ballState = { s:'held' }; r.st.catches++; b.from.st.comp++;
  if(S.us === S.poss && !S.pro) S.user = r;
  say(`Caught by ${r.name}!`);
}
function incomplete(msg){ say(msg); if(S.poss !== 0) roar(.35); else groan(); S.ballState = { s:'dead' }; ball.position.y = .15; dead('inc'); }
function intercept(p){
  S.carrier = p; S.ballState = { s:'held' }; p.st.int++; S.turnover = true; S.stats.to[S.poss]++;
  if(p.team === S.us && !S.pro) S.user = p;
  if(S.ballState.from) S.ballState.from.st.ints = (S.ballState.from.st.ints || 0) + 1;
  S.toKind = 'Interception'; banner('INTERCEPTED!', team(p.team).color); say(`<b>PICKED OFF</b> by ${p.name}!`); S.big = true;
}
function tackle(by, c, rel = 6){
  if(by.team === S.us) tutEvent('tackle');
  S.tackler = by; by.st.tkl++; c.down = true; by.down = true; c.fall = 1.35; by.fall = 1.2;
  for(const q of S.pl) if(q.on && q !== c && q !== by && !q.down && dist(q, c) < 2.2 && Math.random() < .4){ q.down = true; q.fall = rnd(.9, 1.4); }
  if(rel > 13){ lower('BIG HIT', by.name, `${Math.round(rel * 2)} mph collision`, team(by.team).color); }
  if(!S.tut && !S.dr && !S.ret && Math.random() < (rel > 13 ? .07 : .006)){ const h = Math.random() < .7 ? c : by;
    if(!h.hurt && !(S.pro && P(S.us, S.pro.role) === h)){ h.hurt = true; h.rat = Math.max(45, h.rat - 12); S.inj = S.inj || []; if(h.id) S.inj.push(h.id);
      setTimeout(() => { if(S && !S.over){ lower('INJURY', `${h.name} is shaken up`, `${team(h.team).abbr} ${h.role} · questionable to return`, '#ef4444'); say(`🚑 ${h.name} is slow to get up. Trainers are on the field.`); } }, 1600); } }
  const sack = c.role === 'QB' && !S.thrown && c.team === S.poss && xToYard(c.x) < S.playStartYard;
  if(sack){ by.st.sack++; S.sack = true; banner('SACK!', team(by.team).color); say(`<b>SACK!</b> ${by.name} brings him down.`); }
  else say(`${last(c.name)} brought down by ${last(by.name)}.`);
  const fum = S.two == null && !S.ret && Math.random() < (.012 + (rel > 13 ? .05 : 0) + (sack ? .05 : 0)) * (90 / c.rat) * ({ rain:1.6, snow:1.4 }[S.cond.weather] || 1) * (xf(by, 'enforcer') ? 2 : 1);
  let rec = c;
  if(fum){ const near = S.pl.filter(q => q.on && q !== c).sort((a, b) => d2(a, c) - d2(b, c)).slice(0, 4); rec = near.find(() => Math.random() < .5) || near[0];
    banner('FUMBLE!', team(rec.team).color); S.big = true;
    if(rec.team !== c.team){ S.turnover = !S.turnover; S.toKind = 'Fumble recovered'; S.stats.to[c.team]++; say(`<b>FUMBLE!</b> ${rec.name} recovers for ${team(rec.team).name}!`); }
    else say(`<b>FUMBLE!</b> ${team(c.team).name} fall on it. Phew.`); }
  dead('tackle', c); if(S.result) S.result.team = rec.team;
}
function touchdown(c){
  if(window.GXY && c && c.team === S.us && !S.tut && !S.dr) try{ GXY.event('youfl27', 'tds'); }catch(e){}
  c.st.td++; S.score[c.team] += 6; S.big = true; S.td = c.team;
  banner('TOUCHDOWN!', team(c.team).color); say(`<b>TOUCHDOWN ${team(c.team).name.toUpperCase()}!</b> ${c.name} scores!${S.opts.rival ? ' ' + pick([`He points right at the ${team(1 - c.team).name} sideline!`, 'This rivalry just got hotter.', `Bragging rights on the line, and ${team(c.team).city} is taking them.`]) : ''}`); if(S.opts.rival) roar(1); dead('td', c);
}

/* ---------------- end of play ---------------- */
function dead(kind, c){
  if(S.phase !== 'live') return;
  if(!S.ret && !S.tut && S.two == null && kind !== 'td' && !S.turnover && !S.sack){
    const O = S.poss, gain = c ? xToYard(c.x, O) - S.playStartYard : 0, rr = Math.random();
    if(kind === 'inc' && S.pi) S.pen = S.pi;
    else if(gain > 4 && rr < .05) S.pen = { t:O, yds:10, name:'Holding', who:pick(S.pl.filter(p => p.on && p.team === O && OL.includes(p.role))) };
    else if(S.thrown && rr > .975) S.pen = { t:1 - O, yds:5, name:'Defensive holding', auto:true, who:pick(S.pl.filter(p => p.on && p.team !== O && ['CB1', 'CB2', 'SS', 'FS'].includes(p.role))) };
    if(S.pen) flag(c ? c.x : yardToX(S.playStartYard), c ? c.z : 0);
  }
  S.pi = null;
  whistle(); S.playT = S.t; S.phase = 'dead'; S.t = 0; S.result = { kind, x:c ? c.x : null, team:c ? c.team : S.poss, carrier:c };
  if(!S.tut && !S.dr && !S.ret && S.two == null) xfPlay(kind, c); S.tackler = null; S.dropBy = null;
}
function resolve(){
  const r = S.result, O = S.poss, start = S.playStartYard;
  if(S.dr) return drillAfter({ r });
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
  if(S.pen){ const pn = S.pen; S.pen = null;
    const victim = 1 - pn.t, gain = r.kind === 'inc' || r.x == null ? 0 : Math.round(xToYard(r.x, O) - start);
    const better = victim === O ? gain >= pn.yds && !pn.spot && !S.turnover : r.kind === 'inc' || gain <= 0 || S.turnover;
    if(victim === S.us && !S.pro){ S.phase = 'decide';
      panel(`<div class="pc"><div class="pc-top"><h2>🚩 ${pn.name}</h2><small>on ${team(pn.t).abbr}${pn.who ? ' #' + pn.who.num : ''} · your choice</small></div><div class="calls">
        <button class="call" data-c="acc"><i>Accept</i><b>${pn.spot ? 'Ball at the spot of the foul' : pn.yds + ' yards'}</b><small>${pn.auto ? 'Plus an automatic first down' : 'Replay the down'}</small></button>
        <button class="call" data-c="dec"><i>Decline</i><b>Keep the play</b><small>${r.kind === 'inc' ? 'Incomplete pass' : (gain >= 0 ? '+' : '') + gain + ' yards'}${S.turnover ? ', turnover' : ''}</small></button></div></div>`);
      $('panel').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { panel(''); if(b.dataset.c === 'acc') enforce(pn); else { declined(pn); resolve(); } }); return; }
    if(!better) return enforce(pn);
    declined(pn); }
  if(r.kind !== 'td' && r.kind !== 'inc' && !S.turnover && r.x != null && xToYard(r.x, O) <= 0){ S.score[1 - O] += 2; banner('SAFETY!', team(1 - O).color); say('<b>SAFETY!</b> Two points.'); tickClock(6); if(S.ot) return endGame(); return kickoff(O); }
  const used = Math.max(3, (S.playT || 5) * 1.3); S.runoff = r.kind === 'inc' || r.kind === 'out' || S.turnover || r.kind === 'td' ? 0 : rnd(18, 28);
  S.drive.plays++;
  if(r.kind === 'td' && r.team === O && !S.turnover){ const g = Math.round(100 - start); S.stats.yds[O] += g; S.drive.yds += g; if(r.carrier){ if(S.thrown){ r.carrier.st.rec += g; P(O, 'QB').st.pass += g; } else r.carrier.st.rush += g; } }
  if(r.kind === 'td'){ S.turnover = false; tickClock(6); S.phase = 'pat-wait'; return afterTD(r.team); }
  if(S.turnover && S.toKind === 'Fumble recovered' && !S.auto && !S.tut && r.carrier && r.carrier.team === O) S.chal = { ...S.snapState, poss:O, kind:'fumble', odds:.4, spot:clamp(xToYard(r.carrier.x, O), 1, 99) };
  if(S.turnover){ S.turnover = false; const ny = clamp(xToYard(r.x, r.team), 1, 99); const y = ny < 1 ? 20 : ny;
    S.poss = r.team; S.yard = xToYard(r.x, r.team) <= 0 ? 20 : y; S.down = 1; S.togo = 10; S.ballZ = clamp(ball.position.z, -HASH, HASH);
    lower('TURNOVER', `${team(S.poss).city} ball`, S.toKind || 'Turnover', team(S.poss).color); S.toKind = null; if(S.chal) return review(); return endPlay(); }
  if(r.x == null) r.kind = 'inc';
  let ny = r.kind === 'inc' ? start : clamp(xToYard(r.x, O), 1, 99);
  const gain = Math.round(ny - start);
  if(r.carrier && r.kind !== 'inc'){ const c = r.carrier; if(S.thrown){ c.st.rec += gain; const q = P(O, 'QB'); q.st.pass += gain; } else c.st.rush += gain; }
  S.stats.yds[O] += r.kind === 'inc' ? 0 : gain; S.drive.yds += gain;
  tutEvent('gain', { gain, kind:r.kind, thrown:S.thrown, O });
  if(r.kind !== 'inc' && r.carrier) S.ballZ = clamp(r.carrier.z, -HASH, HASH);
  S.yard = ny; S.togo -= r.kind === 'inc' ? 0 : gain;
  if(gain >= 25) { lower('BIG PLAY', `${gain}-yard gain`, r.carrier ? r.carrier.name : '', team(O).color); S.big = true; }
  if(S.togo <= 0){ S.down = 1; S.togo = Math.min(10, 100 - S.yard); S.stats.fd[O]++; if(gain < 20) lower('FIRST DOWN', team(O).city, `${gain} yards on the play`, team(O).color); }
  else nextDown();
  if(!S.auto && !S.tut && r.carrier && r.kind !== 'inc'){
    if(S.thrown && S.close) S.chal = { ...S.snapState, poss:O, kind:'catch', odds:.2 + .5 * (S.closeV || 0) };
    else if(S.down === 1 && gain >= S.snapState.togo && gain < 20 && (r.carrier.x - yardToX(S.snapState.yard + S.snapState.togo)) * offDir() < .8) S.chal = { ...S.snapState, poss:O, kind:'spot', odds:.5 };
    if(S.chal) return review();
  }
  endPlay();
}
/* yellow flag on the field + penalty graphics; enforce from the previous spot */
let flagMesh = null;
function flag(x, z){
  if(!flagMesh){ flagMesh = new THREE.Mesh(new THREE.BoxGeometry(.35, .06, .35), new THREE.MeshStandardMaterial({ color:'#facc15', emissive:'#a16207' })); scene.add(flagMesh); }
  flagMesh.position.set(x + rnd(-2, 2), .05, clamp(z + rnd(-2, 2), -SIDE, SIDE)); flagMesh.visible = true; S.flagUp = true; banner('🚩 FLAG', '#ca8a04');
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
  S.runoff = 0; tickClock(pn.pre ? 0 : 6); endPlay();
}
function declined(pn){ lower('PENALTY DECLINED', `${pn.name}, ${team(pn.t).abbr}`, 'The play stands', '#facc15'); say(`${pn.name} on ${team(pn.t).abbr}, declined.`); }
function endPlay(){ if(S.tut) return tutAfter(); S.flagUp = false; crawlTick(); if(flagMesh) setTimeout(() => { if(flagMesh && S && S.phase !== 'live') flagMesh.visible = false; }, 2500); S.sack = false; if(!S.over) toCall(); }
function afterTD(t){
  if(S.over) return; if(S.tut){ S.score = [0, 0]; tutEvent('gain', { gain:99, kind:'td', thrown:S.thrown, O:t }); return tutAfter(); }
  if(S.ot){ return endGame(); }
  if(t === S.us && !S.pro){ S.phase = 'pat'; bug();
    panel(`<h2>🏈 Extra point</h2><div class="calls"><button class="call" data-c="xp"><b>🦵 Kick the PAT</b><small>+1 · almost automatic</small></button><button class="call" data-c="two"><b>💪 Go for 2</b><small>+2 · run a play from the 2</small></button></div>`);
    $('panel').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { panel(''); if(b.dataset.c === 'xp') pat(t); else twoPt(t); });
  } else { const behind = S.score[t] < S.score[1 - t] && S.q >= 4; if(behind && S.score[1 - t] - S.score[t] === 2) twoPt(t); else pat(t); }
}
function pat(t){ if(Math.random() < .95){ S.score[t]++; lower('PAT', 'Extra point is good', '', team(t).color); } else lower('PAT', 'NO GOOD!', 'The kick sails wide', '#64748b'); bug(); kickoff(1 - t); }
function twoPt(t){ S.two = t; S.poss = t; S.yard = 98; S.down = 1; S.togo = 2; S.ballZ = 0;
  S.aiPlay = null; toCall(); }
function tickClock(sec){
  if(S.over || S.tut) return;
  S.tmw = S.tmw || {};
  if((S.q === 2 || S.q === 4) && !S.ot && !S.tmw[S.q] && S.clock > 120 && S.clock - sec <= 120){ S.clock = 120; S.tmw[S.q] = 1; S.runoff = 0;
    lower('TWO-MINUTE WARNING', `${ORD[S.q - 1]} quarter`, `${team(1).abbr} ${S.score[1]} · ${team(0).abbr} ${S.score[0]}`, '#1f5eff'); say('That brings us to the two-minute warning.'); bug(); return; }
  S.clock -= sec;
  if(S.clock <= 0){ S.runoff = 0;
    if(S.ot) return endGame();
    if(S.q === 2){ S.q = 3; S.clock = S.qlen; S.halfFlip = true; S.timeouts = [3, 3]; }
    else if(S.q === 4){ if(S.score[0] === S.score[1]){ S.ot = true; S.clock = Math.min(600, S.qlen); S.timeouts = [2, 2]; lower('OVERTIME', 'Sudden death', 'Next score wins', '#ef4444'); S.otFlip = true; } else return endGame(); }
    else { lower(`END OF THE ${ORD[S.q - 1].toUpperCase()}`, `${team(1).abbr} ${S.score[1]} · ${team(0).abbr} ${S.score[0]}`, '', '#1f5eff'); S.q++; S.clock = S.qlen; }
    if(!S.ot && S.q > 1){ const w = quarterWeather(S, W3); if(w) setTimeout(() => { if(S && !S.over){ lower(w[0], w[1], wxTextNow(), '#0ea5e9'); say(`🌦️ ${w[1]}.`); } }, 3200); }
  }
}
/* ---------------- Coach's challenges + replay review ----------------
   S.chal = { kind:'catch'|'spot'|'fumble', poss, down, togo, yard, ballZ, odds }
   The team that the call went against may throw the red flag (you, or the AI coach). Inside two minutes of a half, the booth reviews instead. */
const boothTime = () => S.ot || ((S.q === 2 || S.q === 4) && S.clock <= 120);
function review(){
  const c = S.chal, against = c.kind === 'fumble' ? c.poss : 1 - c.poss;
  if(boothTime()){ c.auto = 'booth'; return challenge(); }
  if(against !== S.us){ if(S.challenges[against] > 0 && S.timeouts[against] > 0 && c.odds > .38 && Math.random() < .6){ c.auto = 'coach'; c.by = against; return challenge(); } S.chal = null; }
  endPlay();
}
function challenge(){
  const c = S.chal; if(!c) return; S.chal = null; panel('');
  const by = c.auto === 'booth' ? null : c.by != null ? c.by : S.us;
  if(by != null) S.challenges[by]--;
  const what = { catch:'the catch', spot:'the spot of the ball', fumble:'whether the runner was down' }[c.kind || 'catch'];
  banner(c.auto === 'booth' ? 'BOOTH REVIEW' : '🚩 REPLAY REVIEW', '#1f5eff');
  say(c.auto === 'booth' ? `Inside two minutes, so the replay booth is taking a look at ${what}.` : `${by === S.us ? 'You throw' : team(by).city + ' throw'} the red flag. Under review: ${what}.`);
  const over = Math.random() < (c.odds ?? .45);
  const fin = () => { S.aiPlay = null; S.revCam = null;
    const ref = over ? 'After review, the ruling on the field is reversed.' : 'After review, the ruling on the field stands.';
    say(`🦓 ${ref}`);
    if(over){
      if(c.kind === 'spot'){ S.poss = c.poss; S.ballZ = c.ballZ;
        if(c.down === 4){ S.poss = 1 - c.poss; S.yard = clamp(100 - (c.yard + c.togo - 1), 1, 99); S.down = 1; S.togo = 10; lower('CALL REVERSED', 'Short of the line', 'Turnover on downs', '#22c55e'); }
        else { S.yard = c.yard + c.togo - 1; S.down = c.down + 1; S.togo = 1; lower('CALL REVERSED', 'Short of the line', `${ORD[S.down - 1]} and 1`, '#22c55e'); } }
      else if(c.kind === 'fumble'){ S.poss = c.poss; S.yard = c.spot; const gain = c.spot - c.yard; S.ballZ = c.ballZ;
        if(gain >= c.togo){ S.down = 1; S.togo = Math.min(10, 100 - S.yard); } else if(c.down === 4){ S.poss = 1 - c.poss; S.yard = 100 - c.spot; S.down = 1; S.togo = 10; } else { S.down = c.down + 1; S.togo = c.togo - gain; }
        S.stats.to[c.poss] = Math.max(0, S.stats.to[c.poss] - 1); lower('CALL REVERSED', 'Runner was down', 'No fumble · the offense keeps it', '#22c55e'); }
      else { S.poss = c.poss; S.yard = c.yard; S.down = c.down; S.togo = c.togo; S.ballZ = c.ballZ; lower('CALL REVERSED', 'Incomplete pass', 'He did not complete the catch', '#22c55e'); nextDown(); }
      if(by === S.us){ S.chalWon++; if(S.chalWon === 2 && !S.chal3){ S.chal3 = true; S.challenges[S.us]++; say('Two wins: a third challenge is earned.'); } }
    } else {
      if(by != null) S.timeouts[by] = Math.max(0, S.timeouts[by] - 1);
      lower('CALL STANDS', { catch:'The catch is good', spot:'The spot is good', fumble:'It is a fumble' }[c.kind || 'catch'], by != null ? `${team(by).abbr} lose a timeout` : 'Confirmed by the booth', '#ef4444');
    }
    bug(); endPlay(); };
  if(S.frames.length > 20){ S.phase = 'replay'; S.revCam = 0; S.rep = { i:0, fr:S.frames, after:() => { lower('REFEREE', 'Ruling coming…', what, '#facc15'); setTimeout(fin, 1600); } }; $('rep').style.display = 'flex'; } else fin();
}
/* ---------------- X Factor zone tracking ---------------- */
function xfShow(r){ if(!r) return; const x = XF[r.p.xf];
  if(r.on){ lower('X-FACTOR ACTIVATED', `${x.ic} ${x.n}`, `${r.p.name} is in the zone · ${x.d}`, '#f97316'); say(`🔥 ${r.p.name} is IN THE ZONE!`); }
  else say(`❄️ ${r.p.name} loses ${x.n}.`); }
function xfPlay(kind, c){
  const O = S.poss, D = 1 - O, qb = P(O, 'QB'), ev = (p, n) => xfShow(xfEvent(p, n)), tk = S.tackler;
  const gain = c && c.team === O ? xToYard(c.x, O) - S.playStartYard : 0;
  if(S.turnover){ if(S.toKind === 'Interception'){ ev(qb, -3); ev(c, 3); } else { ev(c, -3); ev(tk, 2); } return; }
  if(S.sack){ ev(qb, -3); ev(tk, 2); return; }
  if(kind === 'inc'){ if(S.dropBy) ev(S.dropBy, -3); return; }
  if(kind === 'td'){ ev(c, 3); if(S.thrown) ev(qb, 2); S.pl.filter(p => p.team === D && p.zone).forEach(p => ev(p, -3)); return; }
  if(!c) return;
  if(S.thrown){ const n = gain >= 15 ? 2 : gain >= 8 ? 1 : 0; if(n){ ev(c, n); ev(qb, n); } }
  else { if(gain >= 10) ev(c, 2); else if(gain >= 5) ev(c, 1); else if(gain <= 0) ev(c, -1); }
  if(tk && tk.team === D && gain <= 2) ev(tk, gain < 0 ? 2 : 1);
}
const wxTextNow = () => { const c = S.cond; return `${{ clear:'Clear', rain:'Rain', snow:'Snow', wind:'Windy', fog:'Fog' }[c.weather] || 'Clear'}, ${c.temp}°${c.wind >= 10 ? ` · wind ${c.wind} mph` : ''}`; };

/* ---------------- Learn to Play: a guided practice game ---------------- */
const LESSONS = [
  { n:'Call a play', t:'Every down starts in the play-call screen. Open the <b>Run</b> tab and pick <b>Inside Zone</b>. Then press <b>Space</b> to snap.', set:{ poss:0, yard:30 }, ok:(e, d) => e === 'call' && d === 'inside' },
  { n:'Run the ball', t:'Call any run. After the handoff, steer with <b>W A S D</b> or the arrows, hold <b>Shift</b> to sprint, and press <b>Space</b> to juke or <b>E</b> to spin. Gain 4 yards.', set:{ poss:0, yard:30 }, ok:(e, d) => e === 'gain' && !d.thrown && d.gain >= 4 && d.O === 0 },
  { n:'Throw a pass', t:'Call a pass play like <b>Slants</b>. After the snap, each receiver has a number. Press <b>1–5</b> to throw a bullet, or hold <b>Shift</b> for a lob. Complete one pass.', set:{ poss:0, yard:35 }, ok:(e, d) => e === 'gain' && d.thrown && d.kind !== 'inc' && d.O === 0 },
  { n:'Audibles and hot routes', t:'Call any pass. At the line, press <b>R</b> and pick a new play. Then press <b>H</b> and tap <b>2</b> to change a route. Snap it when you are done.', set:{ poss:0, yard:40 }, ok:(e, d, f) => e === 'snap' && f.audible && f.hot },
  { n:'Play defense', t:'Now you are on defense. Pick any call. The ring shows your player. Press <b>Q</b> to switch to the defender nearest the ball, then run at the carrier. Press <b>Space</b> to dive. Make a tackle.', set:{ poss:1, yard:40 }, ok:e => e === 'tackle' },
  { n:'Kick a field goal', t:'Fourth down in range. Open the <b>Special</b> tab and pick <b>Field Goal</b>. Press <b>Space</b> when the needle is in the green.', set:{ poss:0, yard:78, down:4, togo:6 }, ok:e => e === 'fg' },
  { n:'Manage the clock', t:'Late in a game, every second counts. Press <b>T</b> (or the Timeout button) to stop the clock.', set:{ poss:0, yard:50 }, ok:e => e === 'timeout' },
];
function tutBox(){
  const T = S.tut, L = LESSONS[T.i]; document.body.classList.add('tut');
  $('tut').innerHTML = `<div class="tb"><div class="tb-h"><img src="../assets/logos/youfl-net-mark.png" alt="">LEARN TO PLAY · LESSON ${T.i + 1} OF ${LESSONS.length}<span>${LESSONS.map((_, i) => `<u class="${i < T.i || (i === T.i && T.ok) ? 'ok' : i === T.i ? 'on' : ''}"></u>`).join('')}</span></div>
    <b>${T.ok ? '✅ ' : ''}${L.n}</b><p>${T.ok ? 'Nice! Finish the play and we will move on.' : L.t}</p></div>`;
}
function tutSetup(){
  const L = LESSONS[S.tut.i]; S.tut.ok = false; S.tut.f = {};
  Object.assign(S, { poss:L.set.poss, yard:L.set.yard, down:L.set.down || 1, togo:L.set.togo || 10, ballZ:0, runoff:0, timeouts:[3, 3], q:4, clock:150, ret:null, two:null, turnover:false, aiPlay:null });
  tutBox(); toCall();
}
function tutEvent(e, d){
  const T = S && S.tut; if(!T || T.ok) return;
  T.f[e] = true;
  if(LESSONS[T.i].ok(e, d, T.f)){ T.ok = true; tutBox(); lower('LESSON COMPLETE', LESSONS[T.i].n, '', '#22c55e');
    if(e === 'timeout') setTimeout(tutAfter, 900); }
}
function tutAfter(){
  const T = S.tut; if(flagMesh) flagMesh.visible = false; S.flagUp = false;
  if(T.ok && ++T.i >= LESSONS.length){ localStorage.y27_tut = 'done'; S.phase = 'tut'; $('tut').innerHTML = ''; document.body.classList.remove('tut');
    if(window.GXY) try{ GXY.event('youfl27', 'tutorial'); }catch(e){}
    return panel(`<div class="show"><div class="sh"><div class="sh-k">LEARN TO PLAY · COMPLETE</div><div class="sh-row big">You know the ropes. 🎓</div>
      <p>Run, pass, audibles, hot routes, defense, kicking and the clock. Time for a real game.</p>${ctlHTML()}</div>
      <div class="sh-nav"><button class="go" onclick="location.reload()">🏈 Play a real game</button></div></div>`); }
  tutSetup();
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
    if(S.poss === S.us && !S.pro && !S.cm){ S.phase = 'kickmeter'; S.km = { t:0, dist }; $('meter').style.display = 'block'; $('help').textContent = 'Press Space when the needle is in the green'; return; }
    return kickFG(dist, rnd(.55, 1)); }
}
function kickMeterStop(){ const v = Math.abs(Math.sin(S.km.t * 2.6)); $('meter').style.display = 'none'; $('help').textContent = ''; kickFG(S.km.dist, 1 - v * (S.easy ? .45 : 1)); }
function kickFG(dist, acc){
  tutEvent('fg');
  const wind = S.cond.wind >= 10 ? S.cond.wind : 0, prob = clamp(1.25 - dist / 58, .15, .99) * (.45 + .55 * acc) * (1 - wind * dist / 3200), good = Math.random() < prob, d = offDir();
  const side = (good ? rnd(-2, 2) : (Math.random() < .5 ? -1 : 1) * rnd(3.5, 7)) + (wind ? S.cond.windDir * wind * .06 : 0);
  flyBall(yardToX(S.yard - 7), S.ballZ, d * 61, side, good ? 6 : 4, 2.2, () => {
    if(S.tut){ banner(good ? "IT'S GOOD!" : 'NO GOOD!', good ? '#22c55e' : '#64748b'); return tutAfter(); }
    if(S.dr){ S.fly = null; banner(good ? `IT'S GOOD! ${dist} YARDS` : 'NO GOOD!', good ? '#22c55e' : '#64748b'); return drillAfter({ fg:good }); }
    if(good){ S.score[S.poss] += 3; banner(`IT'S GOOD! ${dist} YARDS`, team(S.poss).color); say(`The ${dist}-yard field goal is good!`); bug(); if(S.ot) return endGame(); tickClock(6); kickoff(1 - S.poss); }
    else { banner('NO GOOD!', '#64748b'); say(`The ${dist}-yard try is no good.`); tickClock(6); const ny = Math.max(20, 100 - (S.yard - 7)); S.poss = 1 - S.poss; S.yard = ny; S.down = 1; S.togo = 10; S.ballZ = 0; toCall(); } bug(); });
}
function flyBall(fx, fz, tx, tz, h, T, done){ S.phase = 'kick'; S.fly = { fx, fz, tx, tz, h, T, t:0, done }; }

/* ---------------- replays ---------------- */
function record(){ if((S.fr = (S.fr || 0) + 1) % 2) return; S.frames.push({ p:S.pl.filter(p => p.on).map(p => [p, p.x, p.z, p.face, p.down]), b:ball.position.clone() }); }
function startReplay(){
  if(S.frames.length < 20 || S.fast){ return resolve(); }
  S.hl.push({ fr:S.frames, label:(S.tick[0] || 'Big play').replace(/<[^>]+>/g, '') }); if(S.hl.length > 12) S.hl.shift();
  S.phase = 'replay'; S.rep = { i:0, fr:S.frames }; $('rep').style.display = 'flex'; panel('');
}
function endReplay(){ $('rep').style.display = 'none'; S.big = false; const a = S.rep && S.rep.after; S.rep = null; if(a) a(); else resolve(); }
function reel(done){
  const list = S.hl.slice(), ph = S.phase; let i = 0; panel('');
  const next = () => { if(i >= list.length){ S.phase = ph; return done(); }
    const h = list[i++]; S.pl.forEach(p => p.mesh.visible = false); h.fr[0].p.forEach(([p]) => p.mesh.visible = true);
    lower('HIGHLIGHT', h.label.slice(0, 60), `${i} of ${list.length}`, '#1f5eff'); S.phase = 'replay'; S.rep = { i:0, fr:h.fr, after:next }; $('rep').style.display = 'flex'; };
  next();
}

/* ---------------- end of game ---------------- */
function endGame(){
  if(S.side){ S.us = S.real; S.auto = false; S.fast = false; $('simScr').style.display = 'none'; }
  S.over = true; S.phase = 'final'; const [h, a] = S.teams, w = S.score[0] > S.score[1] ? 0 : S.score[1] > S.score[0] ? 1 : -1;
  const pog = S.pl.map(p => ({ p, v:p.st.pass * .04 + p.st.rush * .1 + p.st.rec * .1 + p.st.td * 6 + p.st.tkl * .8 + p.st.sack * 3 + p.st.int * 5 })).sort((x, y) => y.v - x.v)[0].p;
  const line = p => p.role === 'QB' ? `${p.st.comp}/${p.st.att}, ${p.st.pass} yds, ${p.st.td} TD` : p.side === 'D' ? `${p.st.tkl} tackles, ${p.st.sack} sacks, ${p.st.int} INT` : `${p.st.rush + p.st.rec} yds, ${p.st.td} TD`;
  music(true); roar(.8);
  const done = S.opts.onEnd ? () => { const res = { score:S.score.slice(), us:S.us, teams:S.teams, ot:S.ot, inj:S.inj || [], box:Object.fromEntries(S.pl.filter(p => p.id).map(p => [p.id, p.st])), pro:S.pro ? { ...P(S.us, S.pro.role).st } : null, pog:{ name:pog.name, team:pog.team } }, cb = S.opts.onEnd; exitGame(); cb(res); } : () => location.reload();
  saveTheater(); if(S.opts.playoff && w === S.us && S.us >= 0) celebrate(S.opts.final);
  postgame(pog, line, done, reel);
  if(window.GXY) try{ GXY.event('youfl27', 'games'); if(w === S.us) GXY.event('youfl27', 'wins'); }catch(e){}
  if(!S.tut && S.us >= 0) try{ const mine = S.pl.filter(p => p.team === S.us), st = {}; for(const p of mine) for(const k in p.st) st[k] = (st[k] || 0) + p.st[k];
    st.td = mine.filter(p => p.side !== 'D').reduce((s, p) => s + (p.st.td || 0), 0); st.int = mine.filter(p => p.side === 'D').reduce((s, p) => s + (p.st.int || 0), 0);
    const pf = S.score[S.us], pa = S.score[1 - S.us], kit = S.opts.kits ? S.opts.kits[S.us] : null;
    const r = recordGame({ win:pf > pa, loss:pf < pa, pf, pa, margin:pf - pa, st, team:S.teams[S.us].abbr, opp:S.teams[1 - S.us].abbr, mode:S.opts.mode || (S.pro ? 'Be a Pro' : S.opts.ros ? 'Franchise' : 'Play Now'), wx:S.cond && S.cond.weather, kit, diff:S.diff });
    say(`+${r.earned} coins${r.msgs.length ? ' · ' + r.msgs.join(' · ') : ''}`); }catch(e){ console.warn(e); }
  bug();
}

/* ---------------- camera ---------------- */
function updateCam(dt){
  let fx = yardToX(S.yard), fz = S.ballZ;
  if(S.phase === 'live' || S.phase === 'dead'){ fx = ball.position.x; fz = ball.position.z; }
  if(S.phase === 'kick' && S.fly){ fx = ball.position.x; fz = ball.position.z * .5; }
  let want, look;
  if(['intro', 'final', 'half', 'tut'].includes(S.phase)){ const a = performance.now() / 9000; want = new THREE.Vector3(Math.cos(a) * 95, 38, Math.sin(a) * 62); look = new THREE.Vector3(0, 0, 0); }
  else if(S.phase === 'replay' && S.rep){ const F = S.rep.fr, f = F[Math.min(S.rep.i | 0, F.length - 1)];
    if(S.revCam != null){ const a = Math.min(2, Math.floor(S.rep.i / F.length * 3)); want = [new THREE.Vector3(f.b.x - 6, 3.2, f.b.z + 16), new THREE.Vector3(f.b.x + 14 * Math.sign(f.b.x || 1), 4, f.b.z), new THREE.Vector3(f.b.x, 22, f.b.z + .1)][a]; if(a !== S.revCam){ S.revCam = a; lower('REPLAY REVIEW', ['Sideline angle', 'End zone angle', 'Overhead angle'][a], '', '#1f5eff'); } }
    else want = new THREE.Vector3(f.b.x - 6, 3.2, f.b.z + 16);
    look = f.b.clone(); }
  else if(camMode === 'broadcast'){ want = new THREE.Vector3(fx, 15, 31 + fz * .25); look = new THREE.Vector3(fx, 0, fz * .5 - 2); }
  else { const d = offDir(); want = new THREE.Vector3(fx - d * 16, 9.5, fz * .8); look = new THREE.Vector3(fx + d * 12, 0, fz * .8); }
  const k = S.phase === 'replay' ? 1 : Math.min(1, dt * 3);
  camPos.lerp(want, k); camLook.lerp(look, k); cam.position.copy(camPos); cam.lookAt(camLook);
}

/* ---------------- main loop ---------------- */
const perf = { t:0, n:0 };
function autoRes(raw){
  perf.t += raw; perf.n++; if(perf.t < 2) return;
  const fps = perf.n / perf.t; perf.t = 0; perf.n = 0;
  const cur = R.getPixelRatio();
  if(fps < 42 && cur > .5){ R.setPixelRatio(Math.max(.5, cur * .8)); R.setSize(innerWidth, innerHeight); }
  else if(fps > 57 && cur < GFX.ratio){ R.setPixelRatio(Math.min(GFX.ratio, cur * 1.1)); R.setSize(innerWidth, innerHeight); }
}
function frame(){ const raw = clock.getDelta(); if(S && !document.hidden && raw < .5) autoRes(raw); const dt = Math.min(.05, raw) * (S && S.phase === 'live' ? +(localStorage.y27_speed || 1) : 1); if(S) simTick(raw); const _n0 = 0, n = S && S.fast && ['live', 'dead', 'kick', 'presnap', 'call'].includes(S.phase) ? (GFX.low ? 3 : 6) : 1; for(let i = 0; i < n; i++) step(dt, i === n - 1); }
function step(dt, draw){
  if(!S){ if(draw) R.render(scene, cam); return; }
  if(!S.paused){
    if(S.phase === 'presnap' && (S.poss !== S.us || S.cm || (S.pro && S.pro.role !== 'QB')) && !S.aud){ S.autoSnap -= dt; if(S.autoSnap <= 0) snap(); }
    if((S.phase === 'call' || S.phase === 'presnap') && S.runoff > 0){ const k = Math.min(S.runoff, dt); S.runoff -= k; tickClock(k); }
    if((S.phase === 'call' || S.phase === 'presnap') && !S.tut && S.pc != null && !S.aud){ S.pc -= dt; if(S.pc <= 0){ S.pc = null; if(S.us === S.poss && !S.pro){ panel(''); say('Delay of game!'); return enforce({ t:S.poss, yds:5, name:'Delay of game', who:P(S.poss, 'QB'), pre:true }); } } }
    if(S.phase === 'live'){ live(dt); if(!S.tut && !S.over){ if(S.clock > dt) tickClock(dt); else S.clock = 0; } }
    if(S.clockShown !== Math.ceil(S.clock) + '|' + Math.ceil(S.pc || 0)){ S.clockShown = Math.ceil(S.clock) + '|' + Math.ceil(S.pc || 0); bug(); }
    else if(S.phase === 'dead'){ S.t += dt; for(const p of S.pl) if(p.on){ p.vx *= .9; p.vz *= .9; p.x += p.vx * dt; p.z += p.vz * dt; }
      if(S.t > 1){ if(S.big) startReplay(); else resolve(); } }
    else if(S.phase === 'replay' && S.rep){ S.rep.i += dt * 30 * (S.repSpd || .55); const f = S.rep.fr[Math.floor(S.rep.i)];
      if(!f){ endReplay(); } else { for(const [p, x, z, face, dn] of f.p){ p.mesh.position.set(x, 0, z); p.mesh.rotation.set(0, face, dn ? -1.25 : 0); } ball.position.copy(f.b); } }
    else if(S.phase === 'kick'){ const F = S.fly; F.t += dt; const k = Math.min(1, F.t / F.T); ball.position.set(F.fx + (F.tx - F.fx) * k, .5 + F.h * 4 * k * (1 - k) + k * 3, F.fz + (F.tz - F.fz) * k); ball.rotation.x += dt * 12;
      if(k >= 1){ S.fly = null; F.done(); if(S && S.phase === 'kick' && !S.fly) S.phase = S.dr ? 'drill' : S.phase; } }
    else if(S.phase === 'kickmeter'){ S.km.t += dt; const v = Math.sin(S.km.t * 2.6); $('needle').style.left = (50 + v * 48) + '%'; }
    if(!S){ if(draw) R.render(scene, cam); return; }
    if(S.halfFlip && (S.phase === 'call' || S.phase === 'presnap')){ S.halfFlip = false; S.phase = 'half'; const go = () => { panel(''); kickoff(1 - S.firstPoss); }; if(S.auto) go(); else { music(true); halftime(() => { music(false); go(); }, reel); } }
    if(S.otFlip && (S.phase === 'call' || S.phase === 'presnap')){ S.otFlip = false; kickoff(Math.random() < .5 ? 0 : 1); }
    // meshes
    if(S.phase !== 'replay') for(const p of S.pl){ if(!p.on) continue; const sp = Math.hypot(p.vx, p.vz);
      if(sp > .4) p.face = Math.atan2(-p.vz, p.vx);
      p.mesh.position.set(p.x, 0, p.z); p.mesh.rotation.set(0, p.face, p.down ? -(p.fall || 1.25) : 0);
      p.poseT = Math.max(0, (p.poseT || 0) - dt);
      const pose = p.down ? 'down' : S.phase === 'presnap' && (OL.includes(p.role) || DL.includes(p.role)) ? 'stance' : p.poseT > 0 ? p.pose : p.dive > 0 ? 'dive'
        : S.phase === 'dead' && S.result && S.result.kind === 'td' && p.team === S.result.team ? 'celebrate' : p === S.carrier && S.phase === 'live' ? 'carry' : 'run';
      animatePlayer(p.mesh, p.down ? 0 : sp, dt, pose);
      if(p.ic.visible) p.ic.position.set(p.x, 3, p.z); }
    const u = S.user; ring.visible = !!u && u.on && ['presnap', 'live'].includes(S.phase); if(ring.visible) ring.position.set(u.x, .05, u.z);
    const u2 = S.p2 && S.user2; ring2.visible = !!u2 && u2.on && ['presnap', 'live'].includes(S.phase); if(ring2.visible) ring2.position.set(u2.x, .06, u2.z);
  }
  if(S.phase === 'live' || S.phase === 'presnap') bug();
  if(W3 && W3.update) W3.update(dt);
  if(!S.paused && ['live', 'presnap', 'call'].includes(S.phase)) snowTick(S, W3, dt);
  { const z = ['presnap', 'live', 'dead'].includes(S.phase) ? S.pl.filter(p => p.on && p.zone) : []; xfRings.forEach((m, i) => { const p = z[i]; m.visible = !!p; if(p){ m.position.set(p.x, .04, p.z); m.material.opacity = .55 + .35 * Math.sin(performance.now() / 160); } }); }
  updateCam(dt); if(draw) R.render(scene, cam);
}

/* ---------------- Group 4/5: controller, couch 2P, touch, a11y, mini-camp, theater, playoffs ---------------- */
const ring2 = new THREE.Mesh(new THREE.RingGeometry(.7, .95, 32), new THREE.MeshBasicMaterial({ color:'#f472b6', transparent:true, opacity:.9, depthWrite:false })); ring2.rotation.x = ring.rotation.x;
function applyA11y(){ document.documentElement.style.setProperty('--y27z', localStorage.y27_text || 1);
  if(!$('y27a11y')) document.head.insertAdjacentHTML('beforeend', '<style id="y27a11y">#hud,#panel,#menu .mbox,#pause .pm,#help{zoom:var(--y27z,1)}#y27touch{position:fixed;inset:auto 0 0 0;height:0;z-index:40;touch-action:none;user-select:none}#y27touch .stk{position:fixed;left:18px;bottom:98px;width:130px;height:130px;border-radius:50%;background:rgba(255,255,255,.12);border:2px solid rgba(255,255,255,.35)}#y27touch .nub{position:absolute;left:40px;top:40px;width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,.55)}#y27touch .bt{position:fixed;border-radius:50%;border:2px solid rgba(255,255,255,.5);background:rgba(15,23,42,.6);color:#fff;font:700 15px system-ui;display:flex;align-items:center;justify-content:center}#y27touch .bt:active,#y27touch .bt.on{background:rgba(250,204,21,.7)}#y27th{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:45;display:none;gap:6px;background:rgba(2,6,23,.8);padding:8px;border-radius:12px}#y27th button{font:600 14px system-ui;padding:8px 12px;border-radius:8px;border:0;background:#1e293b;color:#fff;cursor:pointer}#y27th button.on{background:#1f5eff}.y27conf{position:fixed;inset:0;z-index:60;pointer-events:auto;overflow:hidden;display:flex;align-items:center;justify-content:center;flex-direction:column;background:radial-gradient(rgba(0,0,0,.35),rgba(0,0,0,.75));color:#fff;font:800 42px system-ui;text-align:center}.y27conf i{position:absolute;top:-30px;font-style:normal;font-size:26px;animation:y27fall linear forwards}@keyframes y27fall{to{transform:translateY(110vh) rotate(720deg)}}</style>');
  const hc = localStorage.y27_hc === '1'; ring.material.color.set(hc ? '#00e5ff' : '#facc15'); ring2.material.color.set(hc ? '#ff8c00' : '#f472b6'); ring.scale.setScalar(hc ? 1.45 : 1); ring2.scale.setScalar(hc ? 1.45 : 1); }

// keys pressed by a controller or the touch overlay go through the same path as the keyboard
function vPress(k){ if(k === 'shift'){ keys.shift = true; return; } keys[k] = true; onKey(k); }
function vRelease(k){ keys[k] = false; }
const PADMAP = { 0:' ', 1:'e', 2:'q', 3:'h', 4:'shift', 7:'t', 8:'c', 9:'p' }, THROW = { 0:'1', 1:'2', 2:'3', 3:'4', 5:'5' };
const padDir = {}, padDown = [{}, {}];
function uiBox(){ if($('pause').style.display === 'flex') return $('pause'); if($('menu').style.display !== 'none') return $('menu'); if(S && S.phase !== 'live' && $('panel').style.display === 'block' && $('panel').querySelector('button')) return $('panel'); return null; }
function uiMove(box, dx, dy){ const bs = [...box.querySelectorAll('button,a[href]')].filter(b => b.offsetParent && !b.disabled), cur = bs.includes(document.activeElement) ? document.activeElement : null;
  if(!cur){ if(bs[0]) bs[0].focus(); return; } const r = cur.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2; let best = null, bd = 1e9;
  for(const b of bs){ if(b === cur) continue; const q = b.getBoundingClientRect(), x = q.x + q.width / 2 - cx, y = q.y + q.height / 2 - cy; if(dx && Math.sign(x) !== dx || dy && Math.sign(y) !== dy) continue; if(dx && Math.abs(x) < 4 || dy && Math.abs(y) < 4) continue;
    const d = dx ? Math.abs(x) + Math.abs(y) * 3 : Math.abs(y) + Math.abs(x) * 3; if(d < bd){ bd = d; best = b; } }
  if(best){ best.focus(); best.scrollIntoView({ block:'nearest' }); } }
function padLoop(){ try{ pollPads(); }catch(e){} requestAnimationFrame(padLoop); }
function pollPads(){
  const gp = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; if(!gp.length) return;
  const couch = S && S.p2, p1 = couch ? (gp.length > 1 ? gp[0] : null) : gp[0], p2 = couch ? (gp.length > 1 ? gp[1] : gp[0]) : null;
  if(p1){ const ax = p1.axes, b = i => !!(p1.buttons[i] && p1.buttons[i].pressed), was = padDown[0];
    const dir = { w:ax[1] < -.45 || b(12), s:ax[1] > .45 || b(13), a:ax[0] < -.45 || b(14), d:ax[0] > .45 || b(15) }, box = uiBox();
    for(const k of 'wsad'){ const on = dir[k], edge = on && !padDir[k];
      if(box){ if(edge) uiMove(box, k === 'a' ? -1 : k === 'd' ? 1 : 0, k === 'w' ? -1 : k === 's' ? 1 : 0); if(padDir[k]){ keys[k] = false; } }
      else if(on !== !!padDir[k]) keys[k] = on;
      padDir[k] = on; }
    for(let i = 0; i < 16; i++){ const on = b(i); if(on === !!was[i]) continue; was[i] = on;
      const qb = S && S.phase === 'live' && !S.easy && S.user && S.user.role === 'QB' && S.carrier === S.user && !S.thrown, k = qb && THROW[i] || PADMAP[i];
      if(on){ if(box && i === 0 && box.contains(document.activeElement) && document.activeElement !== document.body){ document.activeElement.click(); continue; }
        if(box && i === 1){ const bk = box.querySelector('.mback,[data-pm="res"]'); if(bk){ bk.click(); continue; } }
        if(!box && k) vPress(k); }
      else if(k) vRelease(k); } }
  if(p2 && S){ const ax = p2.axes, b = i => !!(p2.buttons[i] && p2.buttons[i].pressed), was = padDown[1];
    S.pad2 = { x:(ax[0] || 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), y:(ax[1] || 0) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0) }; S.p2run = b(4) || b(6);
    for(let i = 0; i < 16; i++){ const on = b(i); if(on === !!was[i]) continue; was[i] = on; if(on) p2Act(i); } }
}
function padVec2(){ const v = S.pad2; if(!v || Math.hypot(v.x, v.y) < .35) return null;
  const fw = new THREE.Vector3(); cam.getWorldDirection(fw); fw.y = 0; fw.normalize(); const rt = new THREE.Vector3(-fw.z, 0, fw.x);
  const o = fw.multiplyScalar(-v.y).add(rt.multiplyScalar(v.x)).normalize(); return { x:o.x, z:o.z }; }
function p2Act(i){ const me = S.user2; if(!me || S.paused) return;
  if(i === 9) return pauseMenu(!S.paused);
  if(S.phase !== 'live') return;
  if(i === 0){ if(S.carrier === me){ if(!(me.jcd > 0)){ me.juke = .45; me.jcd = 1.3; } } else if(S.carrier && me.team !== S.carrier.team && !me.dive){ me.dive = .45; const c = S.carrier; if(dist(me, c) < 8) me.face = Math.atan2(-(c.z - me.z), c.x - me.x); } }
  if(i === 1 && S.carrier === me && !(me.jcd > 0)){ me.juke = .6; me.jcd = 1.6; say(`Spin move by ${last(me.name)}!`); }
  if(i === 2 && me.team !== S.poss){ const tgt = S.carrier || ball; const ds = S.pl.filter(p => p.on && p.team === me.team).sort((a, b) => d2(a, tgt) - d2(b, tgt)); S.user2 = ds[0]; } }

// touch controls for phones and tablets
let touchEl = null;
function touchInit(){
  if(!(matchMedia('(pointer:coarse)').matches || /[?&]touch=1/.test(location.search))) return;
  const B = [['A', ' ', 'right:24px;bottom:176px;width:74px;height:74px;font-size:20px'], ['Spin', 'e', 'right:110px;bottom:120px;width:58px;height:58px'], ['Switch', 'q', 'right:110px;bottom:200px;width:58px;height:58px'],
    ['Sprint', 'shift', 'right:24px;bottom:96px;width:74px;height:58px;border-radius:14px'], ['⏸', 'p', 'right:14px;top:70px;width:44px;height:44px'], ['🎥', 'c', 'right:64px;top:70px;width:44px;height:44px'],
    ['Hot', 'h', 'left:160px;bottom:100px;width:50px;height:44px;border-radius:12px'], ['TO', 't', 'left:216px;bottom:100px;width:50px;height:44px;border-radius:12px'], ['Aud', 'r', 'left:272px;bottom:100px;width:50px;height:44px;border-radius:12px'],
    ...[1, 2, 3, 4, 5].map(n => [String(n), String(n), `right:${190 + (5 - n) * 50}px;bottom:96px;width:44px;height:44px`])];
  document.body.insertAdjacentHTML('beforeend', `<div id="y27touch" style="display:none"><div class="stk"><div class="nub"></div></div>${B.map(([l, k, css]) => `<div class="bt" data-k="${k}" style="${css}">${l}</div>`).join('')}</div>`);
  touchEl = $('y27touch');
  touchEl.querySelectorAll('.bt').forEach(b => { const k = b.dataset.k;
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); vPress(k); });
    const up = () => { b.classList.remove('on'); vRelease(k); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); });
  const stk = touchEl.querySelector('.stk'), nub = touchEl.querySelector('.nub'), set = (x, y) => { const m = Math.hypot(x, y), k = m > 40 ? 40 / m : 1; nub.style.left = 40 + x * k + 'px'; nub.style.top = 40 + y * k + 'px';
    keys.w = y < -18; keys.s = y > 18; keys.a = x < -18; keys.d = x > 18; };
  let id = null; stk.addEventListener('pointerdown', e => { id = e.pointerId; stk.setPointerCapture(id); const r = stk.getBoundingClientRect(); set(e.clientX - r.x - 65, e.clientY - r.y - 65); });
  stk.addEventListener('pointermove', e => { if(e.pointerId !== id) return; const r = stk.getBoundingClientRect(); set(e.clientX - r.x - 65, e.clientY - r.y - 65); });
  const end = () => { id = null; set(0, 0); }; stk.addEventListener('pointerup', end); stk.addEventListener('pointercancel', end);
  setInterval(() => { touchEl.style.display = S && !S.opts.theater && $('hud').style.display !== 'none' ? 'block' : 'none'; }, 300);
}

// mini-camp drills
const DRILLS = { pass:{ n:'Passing Accuracy', e:'🎯', reps:8, off:true, d:'8 snaps on offense. Completions and passing yards score.', m:[60, 110, 160] },
  run:{ n:'Running Lanes', e:'🏃', reps:8, off:true, d:'8 snaps on offense. Only rushing yards count.', m:[25, 45, 70] },
  tackle:{ n:'Tackling', e:'💥', reps:8, off:false, d:'8 snaps on defense. Stops, sacks and takeaways score.', m:[60, 100, 140] },
  kick:{ n:'Kicking', e:'🦵', reps:6, d:'6 field goals from 25 to 50 yards.', m:[3, 4, 6] } };
const campBest = () => { try{ return JSON.parse(localStorage.y27_camp) || {}; }catch(e){ return {}; } };
function campGo(k){ const T = TT(), me = +(localStorage.y27_me || 0); $('menu').style.display = 'none'; start(T[me], T[(me + 9) % 32], 0, 15, 'pro', false, { drill:k, mode:'Mini-camp' }); }
function drillStart(){ S.dr = { k:S.opts.drill, def:DRILLS[S.opts.drill], i:0, score:0 }; panel(''); music(false); crowd(.08); drillRep(); }
function drillRep(){ const D = S.dr; if(D.i >= D.def.reps) return drillEnd();
  Object.assign(S, { clock:900, q:1, turnover:false, pen:null, two:null, ret:null, sack:false, flagUp:false, down:1, togo:10, ballZ:0, runoff:0 });
  lower('MINI-CAMP', `${D.def.n} · rep ${D.i + 1} of ${D.def.reps}`, `Score ${D.score}`, '#16a34a');
  if(D.k === 'kick'){ S.poss = S.us; S.yard = 100 - 17 - (25 + D.i * 5); return special('fg'); }
  S.poss = D.def.off ? S.us : 1 - S.us; S.yard = 30; toCall(); }
function drillAfter(o){ const D = S.dr, k = D.k; let pts = 0; S.phase = 'drill';
  if(k === 'kick') pts = o.fg ? 1 : 0;
  else { const r = o.r, O = S.poss, start = S.playStartYard, gain = r.kind === 'inc' || r.x == null ? 0 : r.kind === 'td' ? Math.round(100 - start) : Math.round(xToYard(r.x, O) - start), to = !!S.turnover;
    if(k === 'pass') pts = to ? -15 : S.thrown && r.kind !== 'inc' ? 10 + gain : 0;
    else if(k === 'run') pts = !S.thrown && !to ? Math.max(0, gain) : 0;
    else pts = to || S.sack ? 30 : r.kind === 'td' ? 0 : gain <= 0 ? 20 : gain <= 3 ? 12 : gain <= 6 ? 5 : 0; }
  D.score += pts; D.i++; say(`Rep ${D.i}: ${pts >= 0 ? '+' : ''}${pts}${k === 'kick' ? ' make' : ' points'} · total ${D.score}`);
  setTimeout(() => { if(S && S.dr === D) drillRep(); }, 1100); }
function drillEnd(){ const D = S.dr, m = D.def.m, medal = D.score >= m[2] ? 3 : D.score >= m[1] ? 2 : D.score >= m[0] ? 1 : 0, best = campBest();
  best[D.k] = Math.max(best[D.k] || 0, medal); best[D.k + 's'] = Math.max(best[D.k + 's'] || 0, D.score); localStorage.y27_camp = JSON.stringify(best);
  if(window.GXY) try{ GXY.event('youfl27', 'golds', Object.keys(DRILLS).filter(x => best[x] === 3).length); }catch(e){}
  S.phase = 'final'; if(medal) roar(.6);
  panel(`<div class="pc"><div class="pc-top"><h2>${['No medal this time', '🥉 Bronze medal', '🥈 Silver medal', '🥇 Gold medal'][medal]}</h2><small>${D.def.n} · ${D.score} ${D.k === 'kick' ? 'makes' : 'points'}</small></div>
    <p style="margin:10px 0">Bronze ${m[0]} · Silver ${m[1]} · Gold ${m[2]}</p><div class="calls"><button class="call coach" id="drAgain"><b>🔁 Try again</b></button><button class="call" id="drBack"><b>‹ Mini-camp</b></button></div></div>`);
  $('drAgain').onclick = () => { const k = D.k; exitGame(); campGo(k); }; $('drBack').onclick = () => { exitGame(); menu('camp'); }; }

// replay theater: the last 2 games' highlights, saved compactly
const theaterList = () => { try{ return JSON.parse(localStorage.y27_theater) || []; }catch(e){ return []; } };
function saveTheater(){ if(!S.hl.length || S.opts.theater || S.dr || S.tut) return; try{
  const idx = new Map(S.pl.map((p, i) => [p, i])), r1 = v => Math.round(v * 10) / 10;
  const hl = S.hl.slice(-5).map(h => ({ label:h.label, fr:h.fr.filter((f, i) => i % 2 === 0).map(f => [f.p.map(([p, x, z, fa, dn]) => [idx.get(p), r1(x), r1(z), Math.round(fa * 100) / 100, dn ? 1 : 0]), r1(f.b.x), r1(f.b.y), r1(f.b.z)]) }));
  const [h, a] = S.teams, L = theaterList(); L.unshift({ date:Date.now(), h:h.abbr, a:a.abbr, kits:S.opts.kits || null, title:`${a.city} ${S.score[1]} at ${h.city} ${S.score[0]}`, hl });
  localStorage.y27_theater = JSON.stringify(L.slice(0, 2)); }catch(e){ try{ localStorage.removeItem('y27_theater'); }catch(e2){} } }
function theaterBar(on){ let b = $('y27th'); if(!on){ if(b) b.style.display = 'none'; return; }
  if(!b){ document.body.insertAdjacentHTML('beforeend', '<div id="y27th"></div>'); b = $('y27th'); }
  const sp = [['¼×', .07], ['½×', .14], ['1×', .275]];
  b.innerHTML = `<button data-t="re">⏮ Restart</button><button data-t="pp">${S.paused ? '▶ Play' : '⏸ Pause'}</button>${sp.map(([l, v]) => `<button data-s="${v}" class="${S.repSpd === v ? 'on' : ''}">${l}</button>`).join('')}<button data-t="nx">⏭ Next</button><button data-t="x">✖ Exit</button>`; b.style.display = 'flex';
  b.querySelectorAll('button').forEach(x => x.onclick = () => { const t = x.dataset.t; if(x.dataset.s){ S.repSpd = +x.dataset.s; } else if(t === 're'){ if(S.rep) S.rep.i = 0; } else if(t === 'pp'){ S.paused = !S.paused; } else if(t === 'nx'){ if(S.rep) endReplay(); } else if(t === 'x'){ exitGame(); return menu('theater'); } theaterBar(true); }); }
function theaterPlay(){ const g = S.opts.theater;
  S.hl = g.hl.map(h => ({ label:h.label, fr:h.fr.map(f => ({ p:f[0].map(([i, x, z, fa, dn]) => [S.pl[i], x, z, fa, dn]).filter(q => q[0]), b:new THREE.Vector3(f[1], f[2], f[3]) })) }));
  S.repSpd = .275; panel(''); music(false); crowd(.1); theaterBar(true); reel(() => { exitGame(); menu('theater'); }); }

// playoff spectacle
function celebrate(final){ const d = document.createElement('div'); d.className = 'y27conf'; const c = S.teams[S.us].color || '#eab308';
  d.innerHTML = `<div style="font-size:${final ? 90 : 64}px">${final ? '🏆' : '🎉'}</div><div>${final ? 'YOUFL CHAMPIONS!' : 'ON TO THE NEXT ROUND!'}</div><div style="font:600 18px system-ui;margin-top:10px;opacity:.8">${esc(S.teams[S.us].city)} ${esc(S.teams[S.us].name)} · tap to continue</div>` +
    Array.from({ length:70 }, () => `<i style="left:${Math.random() * 100}%;animation-duration:${2.5 + Math.random() * 3}s;animation-delay:${Math.random() * 2}s;color:${Math.random() < .5 ? c : '#facc15'}">${['■', '●', '▲', '★'][Math.floor(Math.random() * 4)]}</i>`).join('');
  document.body.appendChild(d); roar(1); d.onclick = () => d.remove(); setTimeout(() => d.remove(), 9000);
  if(final && window.GXY) try{ GXY.event('youfl27', 'champ'); }catch(e){} }

window.Y27 = { kickoff:() => { if(S.phase === 'intro'){ panel(''); music(false); crowd(S.cond.indoor ? .16 : .12); kickoff(S.firstPoss); } }, _S:() => S,
  _start(us = -1, q = 3){ const T = TEAMS.map((t, i) => ({ ...t, i, rating:72 + hash(t.abbr) % 18 })); start(T[0], T[1], us, q, 'pro'); }, _run(sec, fn){ for(let t = 0; t < sec; t += 1 / 30){ step(1 / 30, false); if(fn) fn(); } } };
